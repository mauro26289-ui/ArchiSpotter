(function(){
'use strict';
var selectedCountry='',selectedCity='',backAction=null;
/* Opened from a city page in Explorar: back returns there, and a dish can be opened on arrival. */
var returnTo=null,focusDish='';
var words={es:['Elige un país','Elige una ciudad','Volver a países','Volver a ciudades','Sabores de','Comer al paso','Pequeños placeres para disfrutar mientras recorres la ciudad.','A la mesa','Platos tradicionales para disfrutar sin prisa.','Contenido en preparación','Fotografías en preparación.'],en:['Choose a country','Choose a city','Back to countries','Back to cities','Flavours of','On the go','Small bites to enjoy as you explore the city.','At the table','Traditional dishes to enjoy at your leisure.','Content coming soon','Photos coming soon.'],it:['Scegli un paese','Scegli una città','Torna ai paesi','Torna alle città','Sapori di','Da mangiare al volo','Piccole delizie da gustare mentre esplori la città.','A tavola','Piatti tradizionali da gustare con calma.','Contenuti in preparazione','Foto in preparazione.']};
function render(host,lang,reveal){
 var catalog=window.ArchiSpotterData,data=Object.assign({},catalog.countryCitySamples),_c=((window.DimmiContent&&window.DimmiContent.countries.countries)||[]).forEach(function(c){if(c.collection)delete data[c.code];}),names=Object.assign({},catalog.countryNames),w=words[lang]||words.es,i={es:0,en:1,it:2}[lang]||0;
 names.at=names.at||['Austria','Austria','Austria'];
 if((window.ArchiSpotterFoodCatalog||{})['at|Viena'] && !(data.at||[]).some(function(c){return c[0]==='Viena';}))data.at=(data.at||[]).concat([['Viena','Vienna','Vienna']]);
 /* City-bot entries carry their own names, so a new city appears without editing this file. */
 Object.keys(window.ArchiSpotterFoodCatalog||{}).forEach(function(key){var e=window.ArchiSpotterFoodCatalog[key],code=key.split('|')[0],city=key.slice(code.length+1);if(!Array.isArray(e.names)||e.names.length!==3)return;if(Array.isArray(e.countryNames)&&e.countryNames.length===3)names[code]=names[code]||e.countryNames;if(!(data[code]||[]).some(function(c){return c[0]===city;}))data[code]=(data[code]||[]).concat([[city,e.names[1],e.names[2]]]);});
 var root=document.createElement('section');root.className='food-guide';host.replaceChildren(root);
 function add(tag,value,parent,cls){var el=document.createElement(tag);el.textContent=value;if(cls)el.className=cls;(parent||root).append(el);return el;}
 function refresh(){render(host,lang,reveal);}
 backAction=function(){if(selectedCity&&returnTo){var r=returnTo;returnTo=null;selectedCity='';selectedCountry='';r.fn();return;}if(selectedCity)selectedCity='';else if(selectedCountry)selectedCountry='';else return;refresh();if(reveal)reveal(document.getElementById('travel-preview'));};
 function button(label,fn,parent){var b=add('button',label,parent,'food-choice');b.type='button';b.onclick=fn;return b;}
 function countryName(code){return (names[code]||[code,code,code])[i]||code;}
 /* Start screen: dish of the day, the cities of the saved trip, and a photo card per country. */
 var foodCatalog=window.ArchiSpotterFoodCatalog||{};
 function dishesOf(key){var e=foodCatalog[key];if(!e)return [];var out=[];e.groups.forEach(function(g,j){g.forEach(function(d,k){var n=e.variableGroups?out.length:j*5+k;out.push({key:key,name:d,photo:(e.photos||[])[n],text:((e.descriptions||[])[n]||[])[i]||''});});});return out;}
 function cityLabel(code,city){var c=(data[code]||[]).find(function(x){return x[0]===city;});return c?c[i]:city;}
 function local(d){return d.photo&&d.photo.src&&d.photo.src.indexOf('./')===0;}
 var ICONIC={it:'Ossobuco',es:'Churros con chocolate',fr:'Croissant',gr:'Souvlaki',gb:'Fish and Chips',ar:'Asado',at:'Wiener Schnitzel',pt:'Pastéis de Nata',de:'Currywurst',cz:'Svíčková na smetaně',hu:'Gulyás',ch:'Fondue moitié-moitié'};
 var todayName='';
 function cover(list,prefer){var withPhoto=list.filter(function(d){return d.photo&&d.photo.src&&d.name!==todayName;});return withPhoto.find(function(d){return d.name===prefer;})||withPhoto.find(local)||withPhoto[0]||null;}
 function photoCard(parent,name,meta,dish,onclick,cls){var b=add('button','',parent,'food-choice food-card'+(cls?' '+cls:''));b.type='button';b.dataset.name=name;var pic=add('span','',b,'food-card-photo');if(dish&&dish.photo&&dish.photo.src){var img=add('img','',pic);window.DimmiThumbs.set(img,dish.photo.src);img.alt='';img.loading='lazy';img.decoding='async';img.onerror=function(){img.remove();};}add('span',name,b,'food-card-name');if(meta)add('span',meta,b,'food-card-meta');b.onclick=onclick;return b;}
 function plural(n,one,many){return n+' '+(n===1?one:many);}
 var W={city:[['ciudad','ciudades'],['city','cities'],['città','città']][i],dish:[['plato','platos'],['dish','dishes'],['piatto','piatti']][i]};
 function openCity(code,city,dish){selectedCountry=code;selectedCity=city;focusDish=dish||'';refresh();if(reveal)reveal(document.getElementById('travel-preview'));}
 if(!selectedCountry){
  var all=[];Object.keys(foodCatalog).forEach(function(k){dishesOf(k).forEach(function(d){if(d.photo&&d.photo.src&&d.text)all.push(d);});});
  if(all.length){
   var now=new Date(),day=Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/864e5),today=all[(day*7919)%all.length];
   todayName=today.name;var tcode=today.key.split('|')[0],tcity=today.key.slice(tcode.length+1);
   var hero=add('button','',root,'food-today');hero.type='button';hero.dataset.name=today.name;
   var hp=add('span','',hero,'food-today-photo');var himg=add('img','',hp);himg.src=today.photo.src;himg.alt='';himg.onerror=function(){himg.remove();};
   var ht=add('span','',hero,'food-today-text');add('span',['Plato del día','Dish of the day','Piatto del giorno'][i],ht,'food-today-kicker');add('span',today.name,ht,'food-today-name');add('span',today.text,ht,'food-today-desc');add('span',['Pruébalo en ','Try it in ','Assaggialo a '][i]+cityLabel(tcode,tcity)+' ›',ht,'food-today-go');
   hero.onclick=function(){openCity(tcode,tcity,today.name);};
  }
  var plan=null;try{plan=JSON.parse(window.ArchiSpotterStorage.planText()||'null');}catch(e){}
  var tripCities=(plan&&Array.isArray(plan.cities)?plan.cities:[]).filter(function(c){return c&&foodCatalog[c.country+'|'+c.city];});
  if(tripCities.length){
   var trip=add('section','',root,'food-trip');add('h5',['Para tu viaje','For your trip','Per il tuo viaggio'][i],trip);
   var row=add('div','',trip,'food-trip-row');
   tripCities.forEach(function(c){var list=dishesOf(c.country+'|'+c.city);photoCard(row,cityLabel(c.country,c.city),plural(list.length,W.dish[0],W.dish[1]),cover(list,''),function(){openCity(c.country,c.city);},'is-small');});
  }
  add('h5',['Elige un país','Choose a country','Scegli un paese'][i],root,'food-section-title');
  var list=add('div','',root,'food-choices food-cards');
  Object.keys(data).filter(function(c){return data[c].length;}).forEach(function(c){
   var keys=data[c].map(function(x){return c+'|'+x[0];}).filter(function(k){return foodCatalog[k];});
   if(!keys.length)return;
   var dishes=[].concat.apply([],keys.map(dishesOf));
   photoCard(list,countryName(c),keys.length?plural(keys.length,W.city[0],W.city[1])+' · '+plural(dishes.length,W.dish[0],W.dish[1]):w[9],cover(dishes,ICONIC[c]),function(){selectedCountry=c;selectedCity='';refresh();});
  });
  return;
 }

 if(!selectedCity){add('h4',countryName(selectedCountry)+' · '+w[1]);var grid=add('div','',root,'food-choices food-cards');(data[selectedCountry]||[]).filter(function(c){return foodCatalog[selectedCountry+'|'+c[0]];}).forEach(function(c){var dl=dishesOf(selectedCountry+'|'+c[0]);photoCard(grid,c[i],dl.length?plural(dl.length,W.dish[0],W.dish[1]):w[9],cover(dl,''),function(){selectedCity=c[0];refresh();});});return;}

 var city=(data[selectedCountry]||[]).find(function(c){return c[0]===selectedCity;});
 if(!city){selectedCity='';refresh();return;}
 add('h4',w[4]+' '+city[i]);
 var exploreCity=!returnTo&&((catalog.countryCitySamples||{})[selectedCountry]||[]).find(function(c){return c[0]===selectedCity;});
 if(exploreCity&&window.ArchiSpotterExplore&&window.ArchiSpotterExplore.openCityPage){var go=add('button','',root,'food-explore-link');go.type='button';add('span',['Conocer '+city[i],'Discover '+city[i],'Scopri '+city[i]][i],go,'food-explore-title');add('span',['Monumentos, historia y curiosidades','Monuments, history and curiosities','Monumenti, storia e curiosità'][i]+' ›',go,'food-explore-sub');var code=selectedCountry,target=exploreCity;go.onclick=function(){window.ArchiSpotterExplore.openCityPage(code,target);};}
 var entry=(window.ArchiSpotterFoodCatalog||{})[selectedCountry+'|'+selectedCity];if(!entry){add('p',w[9]);return;}
 var groups=entry.groups,descriptions=entry.descriptions,photos=entry.photos,venues=entry.venues,tags=entry.tags;
 /* Dishes: compact rows (photo, name, short text) that open to show the whole text, sources and photo credit.
    A filter bar above them: category chips and a search box. */
 var dishList=[];
 groups.forEach(function(dishes,j){dishes.forEach(function(d,k){dishList.push({name:d,group:j,index:entry.variableGroups?groups.slice(0,j).reduce(function(n,g){return n+g.length;},0)+k:j*5+k});});});
 var usedGroups=groups.map(function(g,j){return g.length?j:-1;}).filter(function(j){return j>=0;});
 var filterState={group:-1,text:''},sections=[],dishCards=[];
 var bar=add('div','',root,'food-filter');
 var noMatch;
 if(usedGroups.length>1){
  var chips=add('div','',bar,'food-chips');chips.setAttribute('role','group');chips.setAttribute('aria-label',['Filtrar platos','Filter dishes','Filtra i piatti'][i]);
  var chipList=[[-1,['Todos','All','Tutti'][i],dishList.length]].concat(usedGroups.map(function(j){return [j,w[5+j*2],groups[j].length];}));
  chipList.forEach(function(c){var b=add('button','',chips,'food-chip');b.type='button';b.dataset.group=c[0];add('span',c[1],b);add('span',String(c[2]),b,'food-chip-count');b.setAttribute('aria-pressed',String(c[0]===-1));b.onclick=function(){filterState.group=c[0];applyFilter();};});

 }
 if(dishList.length>=6){var search=add('input','',bar,'food-search');search.type='search';search.placeholder=['Buscar un plato o ingrediente','Find a dish or ingredient','Cerca un piatto o ingrediente'][i];search.setAttribute('aria-label',search.placeholder);search.oninput=function(){filterState.text=search.value;applyFilter();};}
 function fold(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');}
 function applyFilter(){
  var q=fold(filterState.text).trim(),shown=0;
  dishCards.forEach(function(c){var yes=(filterState.group<0||c.group===filterState.group)&&(!q||c.text.indexOf(q)>=0);c.el.hidden=!yes;if(yes)shown++;});
  sections.forEach(function(s){s.el.hidden=!s.cards.some(function(c){return !c.el.hidden;});});
  [].forEach.call(bar.querySelectorAll('.food-chip'),function(b){b.setAttribute('aria-pressed',String(Number(b.dataset.group)===filterState.group));});
  if(noMatch)noMatch.hidden=shown>0;
 }
 function sourcesBox(index,parent){var refs=entry.sources&&entry.sources[index];if(!Array.isArray(refs))return;var links=refs.filter(function(u){return typeof u==='string'&&/^https?:\/\//i.test(u);});if(!links.length)return;var box=add('div','',parent,'food-credit food-sources');box.append(document.createTextNode((links.length>1?['Fuentes','Sources','Fonti']:['Fuente','Source','Fonte'])[i]+': '));links.forEach(function(u,n){if(n)box.append(document.createTextNode(' · '));var a=add('a',links.length>1?String(n+1):(function(){try{return new URL(u).hostname.replace(/^www\./,'');}catch(e){return u;}})(),box);a.href=u;a.target='_blank';a.rel='noopener noreferrer';});}
 usedGroups.forEach(function(j){
  var section=add('section','',root,'food-category');add('h5',w[5+j*2],section);add('p',w[6+j*2],section,'food-category-lead');var grid=add('div','',section,'food-dishes');var entrySection={el:section,cards:[]};sections.push(entrySection);
  dishList.filter(function(x){return x.group===j;}).forEach(function(x){
   var d=x.name,index=x.index,photo=photos[index],text=(descriptions[index]||[])[i]||'';
   var card=add('article','',grid,'food-dish');
   var toggle=add('button','',card,'food-dish-toggle');toggle.type='button';toggle.setAttribute('aria-expanded','false');
   var slot=add('span','',toggle,'food-photo-slot');var img=add('img','',slot,'food-photo');img.alt=d;img.loading='lazy';img.decoding='async';
   if(photo)img.src=photo.src;else{img.hidden=true;slot.classList.add('is-empty');}
   img.onerror=function(){img.hidden=true;slot.classList.add('is-empty');};
   var body=add('span','',toggle,'food-dish-body');add('strong',d,body);add('span',text,body,'food-description');
   add('span','',toggle,'food-dish-chevron').setAttribute('aria-hidden','true');
   var extra=add('div','',card,'food-dish-extra');extra.hidden=true;
   sourcesBox(index,extra);
   if(photo){var credit=add('div','',extra,'food-credit');var source=add('a',photo.author,credit);source.href=photo.original;source.target='_blank';source.rel='noopener noreferrer';credit.append(document.createTextNode(' · '));var license=add('a',photo.license,credit);license.href=photo.licenseUrl;license.target='_blank';license.rel='noopener noreferrer';add('span',[' · recorte visual',' · display crop',' · ritaglio visivo'][i],credit);}
   toggle.onclick=function(){var open=!card.classList.contains('is-open');card.classList.toggle('is-open',open);toggle.setAttribute('aria-expanded',String(open));extra.hidden=!open;};
   var item={el:card,group:j,text:fold(d+' '+text)};dishCards.push(item);entrySection.cards.push(item);
  });
 });
 if(focusDish){var wanted=focusDish;focusDish='';var hit=dishCards.find(function(c){return c.el.querySelector('strong').textContent===wanted;});if(hit){hit.el.querySelector('.food-dish-toggle').click();/* two frames: after the panel itself has been scrolled into view */requestAnimationFrame(function(){requestAnimationFrame(function(){var sc=document.querySelector('.app-content');if(!sc||!hit.el.isConnected)return;sc.scrollTop=Math.max(0,hit.el.getBoundingClientRect().top-sc.getBoundingClientRect().top+sc.scrollTop-80);hit.el.classList.add('is-found');setTimeout(function(){hit.el.classList.remove('is-found');},2200);});});}}
 if(bar.childNodes.length){noMatch=add('p',['Ningún plato coincide con la búsqueda.','No dish matches the search.','Nessun piatto corrisponde alla ricerca.'][i],root,'food-no-match');noMatch.hidden=true;root.insertBefore(noMatch,bar.nextSibling);}else bar.remove();
 if(!venues.length)return;
 var venueSection=add('section','',root,'food-category');
 var mapPanel=add('section','',venueSection,'food-map-panel');
 add('h4',['Mapa gastronómico','Food map','Mappa gastronomica'][i],mapPanel);
 var category=add('select','',mapPanel),dish=add('select','',mapPanel);
 category.setAttribute('aria-label',['Categoría','Category','Categoria'][i]);
 dish.setAttribute('aria-label',['Plato','Dish','Piatto'][i]);
 function option(select,value,label){var o=add('option',label,select);o.value=value;}
 option(category,'all',['Todas las categorías','All categories','Tutte le categorie'][i]);
 option(category,'0',w[5]);option(category,'1',w[7]);
 option(dish,'all',['Todos los platos','All dishes','Tutti i piatti'][i]);
 groups.forEach(function(ds){ds.forEach(function(d){option(dish,d,d);});});
 var status=add('p','',mapPanel);
 var mapBox=add('div','',mapPanel,'food-map');
 var mapButton=button(['Abrir mapa','Open map','Apri mappa'][i],function(){mapButton.hidden=true;startMap();},mapPanel);
 mapBox.hidden=true;
 // Coordinates are looked up once when the guide is built (scripts/food-coordinates.mjs), never from the phone.
 var places=(window.ArchiSpotterFoodPlaces||{})[selectedCountry+'|'+selectedCity]||{};
 var foodMap,layer,records=venues.map(function(v,n){return (entry.fixed||[])[n]||places[v[1]]||null;}),pending=false;
 var observer=new MutationObserver(function(){if(root.isConnected)return;observer.disconnect();gpsRequest++;if(foodMap){foodMap.remove();foodMap=null;layer=null;}});
 observer.observe(host,{childList:true});

 var gpsLayer,gpsPosition,gpsRequest=0;
 var gpsButton=button(['Activar GPS','Enable GPS','Attiva GPS'][i],toggleGPS,mapPanel);
 var gpsStatus=add('p','',mapPanel);
 var nearby=add('div','',mapPanel,'food-nearby');
 function updateNearby(){nearby.replaceChildren();if(!gpsPosition||!foodMap)return;var list=records.map(function(pos,n){return pos&&matches(venues[n],n)?{n:n,d:foodMap.distance(gpsPosition,pos)}:null;}).filter(Boolean).sort(function(a,b){return a.d-b.d;}).slice(0,6);if(!list.length)return;add('h5',['Más cercanos','Nearest places','Locali più vicini'][i],nearby);add('p',['Distancias en línea recta','Straight-line distances','Distanze in linea d’aria'][i],nearby);list.forEach(function(item){var v=venues[item.n],b=button(v[0]+' · '+(item.d<1000?Math.round(item.d)+' m':(item.d/1000).toLocaleString(['es','en','it'][i],{maximumFractionDigits:1})+' km'),function(){foodMap.setView(records[item.n],16);layer.eachLayer(function(marker){if(marker.getLatLng().equals(L.latLng(records[item.n])))marker.openPopup();});},nearby);});}
 function toggleGPS(){if(gpsPosition||gpsButton.dataset.pending==='1'){gpsRequest++;gpsPosition=null;gpsButton.dataset.pending='0';if(gpsLayer){gpsLayer.remove();gpsLayer=null;}gpsButton.textContent=['Activar GPS','Enable GPS','Attiva GPS'][i];gpsStatus.textContent='';updateNearby();return;}if(!navigator.geolocation){gpsStatus.textContent=['GPS no disponible','GPS unavailable','GPS non disponibile'][i];return;}if(!foodMap){mapButton.hidden=true;startMap();}if(!foodMap)return;var token=++gpsRequest;gpsButton.dataset.pending='1';gpsButton.textContent=['Cancelar GPS','Cancel GPS','Annulla GPS'][i];gpsStatus.textContent=['Buscando tu ubicación…','Finding your location…','Ricerca della posizione…'][i];navigator.geolocation.getCurrentPosition(function(p){if(token!==gpsRequest||!root.isConnected)return;gpsButton.dataset.pending='0';gpsPosition=[p.coords.latitude,p.coords.longitude];gpsLayer=L.layerGroup().addTo(foodMap);L.circle(gpsPosition,{radius:Math.max(p.coords.accuracy||0,10),color:'#247eaa',weight:1,fillOpacity:.08}).addTo(gpsLayer);L.circleMarker(gpsPosition,{radius:7,color:'#fff',weight:2,fillColor:'#247eaa',fillOpacity:1}).addTo(gpsLayer);foodMap.setView(gpsPosition,15);gpsButton.textContent=['Desactivar GPS','Disable GPS','Disattiva GPS'][i];gpsStatus.textContent=['Ubicación aproximada · actualizar desactivando y activando GPS','Approximate location · toggle GPS to refresh','Posizione approssimativa · riattiva GPS per aggiornare'][i];updateNearby();},function(e){if(token!==gpsRequest||!root.isConnected)return;gpsButton.dataset.pending='0';gpsButton.textContent=['Activar GPS','Enable GPS','Attiva GPS'][i];gpsStatus.textContent=e.code===1?['Permiso de ubicación denegado','Location permission denied','Permesso di posizione negato'][i]:['No se pudo obtener tu ubicación','Unable to get your location','Impossibile ottenere la posizione'][i];},{enableHighAccuracy:true,timeout:12000,maximumAge:60000});}
 function specialties(v){return v[5].split(' · ').map(function(d){return d==='Panini'?['Bocadillos','Sandwiches','Panini'][i]:d==='Salumi'?['Embutidos','Cured meats','Salumi'][i]:d;}).join(' · ');}

 function matches(v,n){return (category.value==='all'||Number(category.value)===Math.floor(n/5))&&(dish.value==='all'||tags[n].some(function(k){return groups[Math.floor(k/5)][k%5]===dish.value;}));}
 var cards=[];
 function filter(){var count=0;venues.forEach(function(v,n){var yes=matches(v,n);if(yes)count++;if(cards[n])cards[n].hidden=!yes;});status.textContent=count+' / '+venues.length+' '+['establecimientos','places','locali'][i]+(pending?' · '+['Buscando ubicaciones…','Finding locations…','Ricerca posizioni…'][i]:'');updateNearby();if(!layer)return;layer.clearLayers();records.forEach(function(pos,n){if(!pos||!matches(venues[n],n))return;var v=venues[n],pop=document.createElement('div');add('strong',v[0],pop);add('p',v[1],pop);add('p',specialties(v),pop);var link=add('a',['Cómo llegar','Directions','Indicazioni'][i],pop);link.href='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(v[0]+', '+v[1]+', '+entry.address)+'&travelmode=walking';L.circleMarker(pos,{radius:9,color:'#fff',weight:2,fillColor:n<5?'#A84E30':'#626C43',fillOpacity:1}).bindPopup(pop).addTo(layer);});}
 category.onchange=dish.onchange=filter;
 async function startMap(){if(!window.L){status.textContent=['Mapa no disponible','Map unavailable','Mappa non disponibile'][i];mapButton.hidden=false;return;}mapBox.hidden=false;foodMap=L.map(mapBox).setView(entry.center,13);L.tileLayer('https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=cb1_5bma_1_409aadd1560bee01adc6c8f7',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors &copy; CARTO'}).addTo(foodMap);layer=L.layerGroup().addTo(foodMap);filter();requestAnimationFrame(function(){if(foodMap&&root.isConnected)foodMap.invalidateSize();});if(!root.isConnected||!foodMap)return;pending=false;filter();add('p',records.filter(Boolean).length+' / '+venues.length+' · '+['Ubicaciones por dirección; comprueba el acceso exacto en Google Maps.','Address-based locations; check the exact entrance in Google Maps.','Posizioni per indirizzo; verifica ingresso su Google Maps.'][i],mapPanel);}
 
 add('h4',['Dónde comer','Where to eat','Dove mangiare'][i],venueSection);
 add('p',['Valoraciones consultadas el 26/11/2026; pueden variar según la plataforma. Consulta la carta y disponibilidad antes de ir.','Ratings checked 26 Nov 2026; may vary by platform. Check the menu and availability before visiting.','Valutazioni consultate il 26/11/2026; possono variare secondo la piattaforma. Verifica menu e disponibilità.'][i],venueSection);
 [0,1].forEach(function(g){add('h5',w[5+g*2],venueSection);venues.slice(g*5,g*5+5).forEach(function(v){var card=add('article','',venueSection,'food-venue');cards.push(card);add('strong',v[0],card);add('p',v[1]+', '+entry.city,card);add('p','★ '+v[2].toFixed(1)+' / 5 · '+v[3].toLocaleString(['es','en','it'][i])+' '+['reseñas','reviews','recensioni'][i]+(v[4]?' · '+v[4]:''),card);add('p',specialties(v),card);var link=add('a',['Cómo llegar','Directions','Indicazioni'][i],card);link.href='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(v[0]+', '+v[1]+', '+entry.address)+'&travelmode=walking';link.rel='noopener noreferrer';});});filter();
}
window.ArchiSpotterFood={render:render,select:function(country,city,options){selectedCountry=country||'';selectedCity=city||'';returnTo=options&&options.back||null;focusDish=options&&options.dish||'';},returnLabel:function(lang){return returnTo&&selectedCity?returnTo.label[{es:0,en:1,it:2}[lang]||0]:'';},level:function(){return (selectedCountry?1:0)+(selectedCity?1:0);},reset:function(){selectedCountry='';selectedCity='';returnTo=null;focusDish='';},canBack:function(){var panel=document.getElementById('travel-preview'),root=panel&&panel.querySelector('.food-guide');return !!(root&&!panel.hidden&&root.getClientRects().length&&(selectedCity||selectedCountry));},back:function(){if(backAction)backAction();}};
})();