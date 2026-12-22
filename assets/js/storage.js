/* What each phone keeps: favorites, saved monuments (trip) and the saved itinerary.
   They are stored with the fixed ids of content/ ("it/roma/coliseo", city "it/roma"), so renaming a monument or a
   city in the app never loses them. The screens keep working with "City|Monument" (Spanish names): read() and
   planText() turn ids into those, write() and savePlan() turn them back into ids.
   Older versions stored the Spanish names: they are converted once, the first time this version opens.
   A saved id the app no longer knows (a monument taken out) is kept as it is, in case it comes back. */
window.ArchiSpotterStorage=(function(){
  var keys=Object.freeze({favorites:'archispotter_preview_favorites',trip:'archispotter_preview_trip'});
  var PLAN='archispotter_preview_itinerary';
  var content=window.DimmiContent||{cities:[]};
  var keyOf={},idOf={},cityName={},cityId={},monumentId={},monumentName={};
  content.cities.forEach(function(c){
    var city=c.names.es,cc=c.country;
    cityName[c.id]=city;cityId[cc+'|'+city]=c.id;
    (c.monuments||[]).forEach(function(m){
      var id=c.id+'/'+m.id,key=city+'|'+m.names.es;
      keyOf[id]=key;idOf[key]=id;
      monumentId[c.id+'|'+m.names.es]=m.id;monumentName[c.id+'|'+m.id]=m.names.es;
    });
  });
  function strings(value){return Array.isArray(value)?value.filter(function(item){return typeof item==='string';}):[];}
  function raw(key){try{return strings(JSON.parse(localStorage.getItem(key)||'[]'));}catch(_){return [];}}
  function toId(item){return idOf[item]||item;}
  function read(key){
    return raw(key).map(function(item){return keyOf[item]||item;}).filter(function(item){return item.indexOf('|')>0;});
  }
  function write(key,items){
    if(!Array.isArray(items))return false;
    var ids=strings(items).map(toId);
    raw(key).forEach(function(item){if(!keyOf[item]&&item.indexOf('|')<0&&ids.indexOf(item)<0)ids.push(item);});  // unknown ids stay
    try{localStorage.setItem(key,JSON.stringify(ids));return true;}catch(_){return false;}
  }
  /* Itinerary. Stored: {cities:[{country, id:"it/roma", days:[["coliseo"]]}], visited:["it/roma/coliseo"], ...};
     on screen: {cities:[{country, city:"Roma", days:[["Coliseo"]]}], visited:['["it","Roma","Coliseo"]'], ...}. */
  function visitKey(country,city,name){return JSON.stringify([country,city,name]);}
  function toScreen(plan){
    if(!plan||!Array.isArray(plan.cities))return plan;
    var out=Object.assign({},plan);
    out.cities=plan.cities.map(function(c){
      if(!c||!c.id)return c;  // already in the old form
      var city=cityName[c.id]||c.city||c.id,x=Object.assign({},c,{city:city});delete x.id;
      if(Array.isArray(c.days))x.days=c.days.map(function(g){return Array.isArray(g)?g.map(function(m){return monumentName[c.id+'|'+m]||m;}):g;});
      return x;
    });
    if(Array.isArray(plan.visited))out.visited=plan.visited.map(function(v){
      var parts=String(v).split('/'),cid=parts[0]+'/'+parts[1],name=monumentName[cid+'|'+parts[2]];
      return parts.length===3&&name?visitKey(parts[0],cityName[cid],name):v;
    });
    return out;
  }
  function toStored(plan){
    if(!plan||!Array.isArray(plan.cities))return plan;
    var out=Object.assign({},plan);
    out.cities=plan.cities.map(function(c){
      var id=c&&cityId[c.country+'|'+c.city];
      if(!id)return c;
      var x=Object.assign({},c,{id:id});delete x.city;
      if(Array.isArray(c.days))x.days=c.days.map(function(g){return Array.isArray(g)?g.map(function(m){return monumentId[id+'|'+m]||m;}):g;});
      return x;
    });
    if(Array.isArray(plan.visited))out.visited=plan.visited.map(function(v){
      try{var p=JSON.parse(v),id=cityId[p[0]+'|'+p[1]],m=id&&monumentId[id+'|'+p[2]];return m?id+'/'+m:v;}catch(_){return v;}
    });
    return out;
  }
  function planText(){
    try{var text=localStorage.getItem(PLAN);return text?JSON.stringify(toScreen(JSON.parse(text))):null;}catch(_){return null;}
  }
  function savePlan(plan){localStorage.setItem(PLAN,JSON.stringify(toStored(plan)));}  // throws when the phone is full, as before
  // one-time conversion of what older versions saved
  [keys.favorites,keys.trip].forEach(function(key){
    var items=raw(key);
    if(items.some(function(item){return idOf[item];}))write(key,items);
  });
  try{
    var old=JSON.parse(localStorage.getItem(PLAN)||'null');
    if(old&&Array.isArray(old.cities)&&old.cities.some(function(c){return c&&!c.id&&c.city;}))savePlan(old);
  }catch(_){}
  return Object.freeze({keys:keys,read:read,write:write,planText:planText,savePlan:savePlan,
    idOf:function(key){return idOf[key]||null;},keyOf:function(id){return keyOf[id]||null;}});
})();
