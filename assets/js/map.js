/* Monument map: CARTO Voyager tiles (public browser key, restrict it by domain in CARTO) and Leaflet,
   served from assets/vendor/leaflet so the map works offline with the areas already seen. */
window.ArchiSpotterMap = (function () {
  var map, tiles, markers, tripLayer, locationMarker, locationCircle, failures = 0;
  var monumentCoordinates = {}, allMarkers = [], theme = null, wonders;
  /* Places of a collection (the seven wonders) get a gold pin of their own, outside the numbered groups, so they show at any zoom. */
  var collections = ((window.DimmiContent && window.DimmiContent.countries.countries) || []).filter(function (c) { return c.collection; }).map(function (c) { return c.code; });
  function layerOf(marker) { return marker.dimmiWonder ? wonders : markers; }
  function shown() { return markers.getLayers().length + (wonders ? wonders.getLayers().length : 0); }
  (function(extra){Object.keys(extra||{}).forEach(function(k){if(!monumentCoordinates[k])monumentCoordinates[k]=extra[k];});})(window.ArchiSpotterMonumentCoordinates);
  var attribution = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';
  function addTiles() {
    // CARTO Voyager raster URL supplied by the project owner.
    // Browser map tile keys are visible in network requests; restrict by domain in CARTO.
    if (tiles) return;
    failures = 0;
    tiles = L.tileLayer('https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key=cb1_5bma_1_409aadd1560bee01adc6c8f7', {
      maxZoom:19, noWrap:true, attribution:attribution
    });
    tiles.on('tileerror', function () {
      // Map squares never seen before cannot load without internet; CARTO down is the other case.
      if (++failures !== 5) return;
      var status = document.getElementById('map-status');
      if (!status) return;
      var lang = document.documentElement.lang;
      status.textContent = navigator.onLine === false
        ? ({es:'Sin conexión: solo se ven las zonas del mapa que ya abriste.',en:'Offline: only map areas you already opened are shown.',it:'Offline: si vedono solo le zone della mappa già aperte.'})[lang]
        : ({es:'El mapa no responde ahora. Prueba más tarde.',en:'The map is not responding right now. Try again later.',it:'La mappa non risponde ora. Riprova più tardi.'})[lang];
    });
    tiles.addTo(map);
  }
  function init() {
    if (map || !window.L) { if (!window.L) document.getElementById('map-status').textContent = ({es:'No se pudo cargar el mapa. Comprueba la conexión.',en:'Unable to load the map. Check your connection.',it:'Impossibile caricare la mappa. Verifica la connessione.'})[document.documentElement.lang]; return; }
    map = L.map('archi-map', {worldCopyJump:true, maxBounds:[[-85,-180],[85,180]], maxBoundsViscosity:1, zoomControl:true}).setView([46.5,9],4);
    addTiles();
    /* Monuments close together are grouped in a circle with their number, which opens as the map zooms in
       (Leaflet.markercluster); plain markers if the plugin did not load. */
    markers = (L.markerClusterGroup ? L.markerClusterGroup({showCoverageOnHover:false,removeOutsideVisibleBounds:false,maxClusterRadius:42,spiderfyOnMaxZoom:true,
      iconCreateFunction:function(cluster){var n=cluster.getChildCount();return L.divIcon({html:'<span>'+n+'</span>',className:'archi-cluster'+(n>=20?' is-big':''),iconSize:n>=20?[46,46]:[38,38]});}}) : L.layerGroup()).addTo(map);
    wonders=L.layerGroup().addTo(map);
    var catalog=window.ArchiSpotterData.countryCitySamples,count=0;
    /* A modern wonder is also in its own city: one gold pin for both. */
    var inCollection={};collections.forEach(function(code){(catalog[code]||[]).forEach(function(city){city[4].forEach(function(place){inCollection[place[0]]=1;});});});
    Object.keys(catalog).forEach(function(country){catalog[country].forEach(function(city){
      city[4].forEach(function(place){
        var pos=monumentCoordinates[place[0]];if(!pos)return;
        if(collections.indexOf(country)<0&&inCollection[place[0]])return;
        count++;
        var wonder=collections.indexOf(country)>=0;
        var marker=wonder?L.marker(pos,{icon:L.divIcon({className:'wonder-pin',html:'<span>★</span>',iconSize:[30,30],iconAnchor:[15,15],popupAnchor:[0,-14]}),title:place[{es:0,en:1,it:2}[document.documentElement.lang]||0],zIndexOffset:500}):L.marker(pos);
        marker.dimmiPlace=place[0];marker.dimmiWonder=wonder;marker.addTo(layerOf(marker));allMarkers.push(marker);
        marker.on('click',function(){
          var lang=document.documentElement.lang,idx={es:0,en:1,it:2}[lang]||0;
          var popup=document.createElement('div');popup.className='archi-map-popup';
          var photo=document.createElement('img');photo.src='https://images.unsplash.com/'+place[3]+'?auto=format&fit=crop&w=360&q=75';photo.alt='';photo.loading='lazy';popup.appendChild(photo);if(window.ArchiSpotterPhotos)window.ArchiSpotterPhotos.apply(photo,place,360);
          var title=document.createElement('strong');title.textContent=place[idx];popup.appendChild(title);
          var cityLabel=document.createElement('span');cityLabel.textContent=city[idx];popup.appendChild(cityLabel);
          var button=document.createElement('button');button.type='button';button.textContent={es:'Ver ficha',en:'View details',it:'Apri scheda'}[lang]||'Ver ficha';
          button.addEventListener('click',function(){if(window.ArchiSpotterMap.openMonument)window.ArchiSpotterMap.openMonument(place,city,country);});
          popup.appendChild(button);
          var directions=document.createElement('button');directions.type='button';directions.className='archi-directions';
          directions.textContent={es:'Cómo llegar',en:'Directions',it:'Indicazioni'}[lang]||'Cómo llegar';
          directions.addEventListener('click',function(){
            var destination=pos[0]+','+pos[1];
            window.location.assign('https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(destination)+'&travelmode=walking');
          });
          popup.appendChild(directions);marker.bindPopup(popup,{maxWidth:220,minWidth:180}).openPopup();
        });
      });
    });});
    drawThemes();
    var status=document.getElementById('map-status');if(status){var total=Object.keys(catalog).reduce(function(sum,key){return sum+catalog[key].reduce(function(n,city){return n+city[4].length;},0);},0);status.textContent=({es:count+' de '+total+' monumentos ubicados',en:count+' of '+total+' monuments mapped',it:count+' di '+total+' monumenti sulla mappa'})[document.documentElement.lang];}
  }
  /* Themes (UNESCO, Romanos…): a row of chips over the map; one of them leaves only its monuments on the map. */
  function li(){return {es:0,en:1,it:2}[document.documentElement.lang]||0;}
  function themesOf(name){return window.DimmiThemes?window.DimmiThemes.of(name):[];}
  function drawThemes(){
    var row=document.getElementById('map-themes');if(!row||!window.DimmiThemes)return;
    var i=li();row.replaceChildren();
    [{id:null}].concat(window.DimmiThemes.list.filter(function(t){return window.DimmiThemes.count(t.id);})).forEach(function(t){
      var b=document.createElement('button');b.type='button';b.className='map-theme';
      b.textContent=t.id?window.DimmiThemes.name(t.id,i):['Todos','All','Tutti'][i];
      if(t.id)b.setAttribute('data-theme',t.id);
      b.setAttribute('aria-pressed',String(theme===t.id));
      b.addEventListener('click',function(){showTheme(t.id);});
      row.appendChild(b);
    });
  }
  function themeStatus(){
    var status=document.getElementById('map-status');if(!status||!theme)return;
    var n=shown(),name=window.DimmiThemes.name(theme,li());
    status.textContent=[n+' monumentos · '+name,n+' monuments · '+name,n+' monumenti · '+name][li()];
  }
  function showTheme(id){
    show();if(!map)return;
    if(tripMode){tripMode=false;if(tripLayer){map.removeLayer(tripLayer);tripLayer=null;}}
    theme=id&&window.DimmiThemes&&window.DimmiThemes.get(id)?id:null;
    map.closePopup();markers.clearLayers();wonders.clearLayers();
    var bounds=[];
    allMarkers.forEach(function(m){if(!theme||themesOf(m.dimmiPlace).indexOf(theme)>=0){layerOf(m).addLayer(m);bounds.push(m.getLatLng());}});
    drawThemes();
    var active=document.querySelector('#map-themes [aria-pressed="true"]');
    if(active&&active.scrollIntoView)active.scrollIntoView({block:'nearest',inline:'center'});
    if(theme){if(bounds.length)map.fitBounds(bounds,{padding:[30,30],maxZoom:15});themeStatus();}
    else{map.setView([46.5,9],4);applyLanguage();}
  }
  function locate() {
    var status=document.getElementById('map-location-status');
    var lang=document.documentElement.lang;
    if(!navigator.geolocation){status.textContent={es:'Este dispositivo no permite obtener tu ubicación.',en:'Location is unavailable on this device.',it:'Posizione non disponibile su questo dispositivo.'}[lang]||'Ubicación no disponible';return;}
    status.textContent={es:'Buscando tu ubicación…',en:'Finding your location…',it:'Ricerca della posizione…'}[lang]||'Buscando tu ubicación…';
    navigator.geolocation.getCurrentPosition(function(position){
      if(!map)return;
      var p=[position.coords.latitude,position.coords.longitude];
      if(locationMarker)map.removeLayer(locationMarker);
      if(locationCircle)map.removeLayer(locationCircle);
      locationCircle=L.circle(p,{radius:Math.max(position.coords.accuracy||0,10),color:'#247eaa',weight:1,fillOpacity:.08}).addTo(map);
      locationMarker=L.circleMarker(p,{radius:7,color:'#fff',weight:2,fillColor:'#247eaa',fillOpacity:1}).addTo(map);
      map.setView(p,Math.max(map.getZoom(),14));
      status.textContent={es:'Ubicación aproximada mostrada.',en:'Approximate location shown.',it:'Posizione approssimativa visualizzata.'}[lang]||'Ubicación aproximada mostrada.';
    },function(error){
      status.textContent=error.code===1?({es:'Permiso de ubicación denegado.',en:'Location permission denied.',it:'Permesso di localizzazione negato.'}[lang]||'Permiso denegado'):({es:'No se pudo obtener tu ubicación. Inténtalo de nuevo.',en:'Unable to get your location. Try again.',it:'Impossibile ottenere la posizione. Riprova.'}[lang]||'Ubicación no disponible');
    },{enableHighAccuracy:true,timeout:12000,maximumAge:60000});
  }
  // Local, accent-insensitive search across the mapped catalogue; no external geocoding.
  var searchInput=document.getElementById('map-search'),searchResults=document.getElementById('map-search-results');
  function normalize(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();}
  function searchEntries(){var entries=[],catalog=window.ArchiSpotterData.countryCitySamples;
    Object.keys(catalog).forEach(function(country){catalog[country].forEach(function(city){city[4].forEach(function(place){
      var pos=monumentCoordinates[place[0]];if(pos)entries.push({place:place,city:city,country:country,pos:pos});
    });});});return entries;
  }
  function clearSearch(){if(searchResults){searchResults.replaceChildren();searchResults.hidden=true;}}
  function chooseSearch(item){
    clearSearch();if(searchInput)searchInput.value=item.place[({es:0,en:1,it:2}[document.documentElement.lang]||0)];
    show();if(!map)return;if(theme&&themesOf(item.place[0]).indexOf(theme)<0)showTheme(null);map.setView(item.pos,16);
    wonders.eachLayer(function(marker){if(marker.getLatLng().distanceTo(L.latLng(item.pos))<3)marker.fire('click');});
    markers.eachLayer(function(marker){if(marker.getLatLng().distanceTo(L.latLng(item.pos))<3){
      /* A marker inside a group is shown first (the map zooms or spreads the group), then opened. */
      if(markers.zoomToShowLayer)markers.zoomToShowLayer(marker,function(){marker.fire('click');});else marker.fire('click');}});
  }
  function updateSearch(){
    clearSearch();if(!searchInput||!searchResults)return;
    var query=normalize(searchInput.value);if(!query)return;
    var idx=({es:0,en:1,it:2}[document.documentElement.lang]||0);
    if(window.DimmiThemes)window.DimmiThemes.list.forEach(function(t){
      var n=window.DimmiThemes.count(t.id);if(!n)return;
      var hit=[].concat(t.names.es,t.names.en,t.names.it,t.words).some(function(w){w=normalize(w);return w===query||(query.length>=4&&w.indexOf(query)===0);});
      if(!hit)return;
      var b=document.createElement('button');b.type='button';b.setAttribute('role','option');b.className='map-search-theme';
      b.textContent='◆ '+window.DimmiThemes.name(t.id,idx)+' · '+[n+' lugares',n+' places',n+' luoghi'][idx];
      b.addEventListener('click',function(){clearSearch();searchInput.value='';showTheme(t.id);});
      searchResults.appendChild(b);
    });
    var matches=searchEntries().filter(function(item){return item.place.some(function(name){return normalize(name).includes(query);})||item.city.some(function(name){return normalize(name).includes(query);});}).slice(0,12);
    if(!matches.length&&!searchResults.children.length){var none=document.createElement('p');none.textContent=({es:'Sin resultados',en:'No results',it:'Nessun risultato'})[document.documentElement.lang];searchResults.appendChild(none);}
    matches.forEach(function(item){var button=document.createElement('button');button.type='button';button.setAttribute('role','option');button.textContent=item.place[idx]+' · '+item.city[idx];button.addEventListener('click',function(){chooseSearch(item);});searchResults.appendChild(button);});
    searchResults.hidden=false;
  }
  if(searchInput){searchInput.addEventListener('input',updateSearch);searchInput.addEventListener('keydown',function(event){if(event.key==='Escape')clearSearch();if(event.key==='Enter'){var first=searchResults&&searchResults.querySelector('button');if(first){event.preventDefault();first.click();}}});}
  document.querySelectorAll('[data-lang]').forEach(function(button){button.addEventListener('click',function(){if(searchInput&&searchInput.value)updateSearch();});});
  var locationButton=document.getElementById('map-locate');
  if(locationButton)locationButton.addEventListener('click',function(){show();locate();});
  var tripMode=false;
  function showTrip(){
    tripMode=true;
    show();if(!map)return;
    if(theme){theme=null;markers.clearLayers();wonders.clearLayers();allMarkers.forEach(function(m){layerOf(m).addLayer(m);});drawThemes();}
    if(tripLayer)map.removeLayer(tripLayer);
    tripLayer=L.layerGroup().addTo(map);
    var ids=window.ArchiSpotterStorage.read(window.ArchiSpotterStorage.keys.trip);
    var found=[],catalog=window.ArchiSpotterData.countryCitySamples;
    Object.keys(catalog).forEach(function(country){catalog[country].forEach(function(city){
      city[4].forEach(function(place){var id=city[0]+'|'+place[0],pos=monumentCoordinates[place[0]];
        if(ids.indexOf(id)>=0&&pos)found.push({id:id,pos:pos,name:place[({es:0,en:1,it:2}[document.documentElement.lang]||0)]});
      });
    });});
    found.sort(function(a,b){return ids.indexOf(a.id)-ids.indexOf(b.id);});
    var bounds=[];found.forEach(function(item,i){
      var dot=L.circleMarker(item.pos,{radius:11,color:'#ffffff',weight:2,fillColor:'#226e61',fillOpacity:1}).addTo(tripLayer);
      dot.bindTooltip(String(i+1),{permanent:true,direction:'center',className:'archi-trip-number'});
      dot.bindPopup(item.name);bounds.push(item.pos);
    });

    if(bounds.length)map.fitBounds(bounds,{padding:[35,35],maxZoom:15});
    var status=document.getElementById('map-status');
    var missing=ids.length-found.length;
    if(status)status.textContent=({es:found.length+' de '+ids.length+' paradas ubicadas'+(missing?' · '+missing+' sin coordenadas todavía':''),en:found.length+' of '+ids.length+' stops mapped'+(missing?' · '+missing+' missing coordinates':''),it:found.length+' di '+ids.length+' tappe sulla mappa'+(missing?' · '+missing+' senza coordinate':'')})[document.documentElement.lang]||found.length+' paradas ubicadas';
  }
  function applyLanguage(){
    var i=({es:0,en:1,it:2}[document.documentElement.lang]||0);
    function set(selector,values,attr){var el=document.querySelector(selector);if(el){if(attr)el.setAttribute(attr,values[i]);else el.textContent=values[i];}}
    set('[data-tab="map"] .nav-label',['Mapa','Map','Mappa']);
    set('#view-map .map-eyebrow',['Mapa','Map','Mappa']);
    set('#view-map .map-title',['Mapa arquitectónico','Architecture map','Mappa architettonica']);
    set('#view-map .map-note',['Explora los monumentos en el mapa interactivo.','Explore monuments on the interactive map.','Esplora i monumenti sulla mappa interattiva.']);
    set('#map-search',['Buscar monumento o ciudad…','Search monument or city…','Cerca monumento o città…'],'placeholder');
    set('#map-search',['Buscar monumento o ciudad','Search monument or city','Cerca monumento o città'],'aria-label');
    set('#map-locate',['◎ Mi ubicación','◎ My location','◎ La mia posizione']);
    set('#archi-map',['Mapa de monumentos de Dimmi','Dimmi monument map','Mappa dei monumenti di Dimmi'],'aria-label');
    drawThemes();
    if(map&&theme&&!tripMode){map.closePopup();themeStatus();}
    else if(map){map.closePopup();if(!tripMode){var count=shown();var catalog=window.ArchiSpotterData.countryCitySamples,total=Object.keys(catalog).reduce(function(sum,k){return sum+catalog[k].reduce(function(n,c){return n+c[4].length;},0);},0);set('#map-status',[count+' de '+total+' monumentos ubicados',count+' of '+total+' monuments mapped',count+' di '+total+' monumenti sulla mappa']);}else showTrip();}
    set('#map-location-status',locationMarker?['Ubicación aproximada mostrada.','Approximate location shown.','Posizione approssimativa visualizzata.']:['','','']);
    if(searchInput&&searchInput.value&&!searchResults.hidden)updateSearch();
  }
  var mapResizeTimer=null;
  function show() {
    init();
    if(!map)return;
    addTiles();
    if(mapResizeTimer!==null)clearTimeout(mapResizeTimer);
    mapResizeTimer=setTimeout(function(){
      mapResizeTimer=null;
      var view=document.getElementById('view-map');
      if(view&&!view.hidden&&map)map.invalidateSize();
    },60);
  }
  document.addEventListener('archispotter:tab',function(e){if(e.detail==='map')show();});
  document.addEventListener('archispotter:saved-change',function(){if(tripMode&&map)showTrip();});
  return {applyLanguage:applyLanguage,show:show,showTrip:showTrip,showTheme:showTheme,theme:function(){return theme;},coordinates:monumentCoordinates,openMonument:null};
})();
