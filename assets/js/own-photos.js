/* Put Dimmi's own photos (window.ArchiSpotterOwnPhotos, see studio/own_photos.py) into the monument
   galleries, after the hand-written and city-bot photos are loaded. Each one goes to position `at`
   (0 = main photo); they are credited "Foto: Dimmi" with no outside link. */
(function(){
  var own=window.ArchiSpotterOwnPhotos||{};
  var pairs=window.ArchiSpotterPhotoPairs=window.ArchiSpotterPhotoPairs||{};
  Object.keys(own).forEach(function(name){
    if(!Array.isArray(own[name]))return;
    var list=Array.isArray(pairs[name])?pairs[name].slice():[];
    var seen={};list.forEach(function(p){if(p&&p.url)seen[p.url]=true;});
    own[name].filter(function(p){return p&&typeof p.url==='string'&&p.url&&!seen[p.url];})
      .map(function(p,i){return {p:p,i:i,at:Math.max(0,parseInt(p.at,10)||0)};})
      .sort(function(a,b){return a.at-b.at||a.i-b.i;})
      .forEach(function(o){
        seen[o.p.url]=true;
        list.splice(Math.min(o.at,list.length),0,{url:o.p.url,source:'',artist:o.p.artist||'Dimmi',license:'',licenseUrl:'',own:true});
      });
    if(list.length)pairs[name]=list;
  });
})();
