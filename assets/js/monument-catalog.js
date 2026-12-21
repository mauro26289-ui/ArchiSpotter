/* Merge city-bot entries (window.ArchiSpotterMonumentCatalog) into the hand-written data, so a new
   city needs one catalog line instead of edits to cities, editorial, photos, map, metadata and guides.
   Hand-written content always wins: a monument or guide that already exists is never replaced.
   Entry: {country, countryNames:[es,en,it], city:[es,en,it], center:[lat,lon], guide:{es:[text,[facts]],en,it}|null,
           countryPhoto:{url, source, artist, license, licenseUrl}|null (cover of a country the app did not have),
           monuments:[{names:[es,en,it], meta:[es,en,it], coordinates:[lat,lon], official:url,
                       editorial:{history:{es,en,it}, curiosity:{...}, architecture:{es:[3],...}, sources:[]},
                       photos:[{url, source, artist, license, licenseUrl}]}]} */
(function(){
  var catalog=window.ArchiSpotterMonumentCatalog||{};
  var data=window.ArchiSpotterData=window.ArchiSpotterData||{};
  data.countryCitySamples=data.countryCitySamples||{};
  data.countryNames=data.countryNames||{};
  window.ArchiSpotterEditorial=window.ArchiSpotterEditorial||{};
  window.ArchiSpotterPhotoPairs=window.ArchiSpotterPhotoPairs||{};
  window.ArchiSpotterCityGuides=window.ArchiSpotterCityGuides||{};
  var coordinates=window.ArchiSpotterMonumentCoordinates=window.ArchiSpotterMonumentCoordinates||{};
  var metas=window.ArchiSpotterMonumentMeta=window.ArchiSpotterMonumentMeta||{};
  var official=window.ArchiSpotterOfficialSites=window.ArchiSpotterOfficialSites||{};
  function key(text){return String(text||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
  function three(list){return Array.isArray(list)&&list.length===3&&list.every(function(t){return typeof t==='string'&&t.trim();});}
  var credits={};
  function showCountryCredit(code){
    var cover=document.querySelector('#country-detail .country-cover');
    if(!cover)return;
    var line=document.getElementById('country-photo-credit');
    if(!line){line=document.createElement('p');line.id='country-photo-credit';line.className='country-photo-credit';
      cover.insertAdjacentElement('afterend',line);}
    var photo=credits[code]||(window.ArchiSpotterCountryCovers||{})[code];
    line.replaceChildren();line.hidden=!photo;
    if(!photo)return;
    line.appendChild(document.createTextNode('Foto: '+String(photo.artist||'').replace(/\s+/g,' ').trim()+' · '));
    var link=document.createElement('a');link.href=photo.source;link.target='_blank';link.rel='noopener noreferrer';
    link.textContent='Wikimedia Commons · '+photo.license;line.appendChild(link);
  }
  function addCountryCard(code,names,photo,cover){
    var grid=document.querySelector('.countries-grid');
    if(!grid||grid.querySelector('[data-country="'+code+'"]'))return;
    if(cover&&cover.url){photo=cover.url;credits[code]=cover;}
    var button=document.createElement('button');button.className='country-card';button.type='button';
    button.setAttribute('data-country',code);button.setAttribute('aria-label',names[0]);
    var img=document.createElement('img');img.src=photo||'';img.alt='';img.loading='lazy';img.decoding='async';
    var label=document.createElement('span');label.setAttribute('data-country-label',code);label.textContent=names[0];
    button.appendChild(img);button.appendChild(label);grid.appendChild(button);
  }
  Object.keys(catalog).forEach(function(catalogKey){
    var entry=catalog[catalogKey],code=catalogKey.split('|')[0];
    if(!entry||!three(entry.city)||!Array.isArray(entry.monuments))return;
    if(!data.countryNames[code]){if(!three(entry.countryNames))return;data.countryNames[code]=entry.countryNames;}
    var cities=data.countryCitySamples[code]=data.countryCitySamples[code]||[];
    var city=cities.filter(function(c){return key(c[0])===key(entry.city[0]);})[0];
    if(!city){city=[entry.city[0],entry.city[1],entry.city[2],'',[]];cities.push(city);}
    var known={};city[4].forEach(function(p){known[key(p[0])]=true;});
    entry.monuments.forEach(function(m){
      if(!m||!three(m.names)||known[key(m.names[0])]||window.ArchiSpotterEditorial[m.names[0]])return;
      known[key(m.names[0])]=true;
      var name=m.names[0];
      city[4].push([m.names[0],m.names[1],m.names[2],'']);
      if(m.editorial)window.ArchiSpotterEditorial[name]=m.editorial;
      if(Array.isArray(m.photos)&&m.photos.length)window.ArchiSpotterPhotoPairs[name]=m.photos;
      if(Array.isArray(m.coordinates)&&m.coordinates.length===2)coordinates[name]=m.coordinates;
      if(three(m.meta))metas[name]=[m.meta];
      if(m.official)official[name]=m.official;
    });
    if(entry.guide&&!window.ArchiSpotterCityGuides[city[0]])window.ArchiSpotterCityGuides[city[0]]=entry.guide;
    var first=city[4].map(function(p){return window.ArchiSpotterPhotoPairs[p[0]];}).filter(function(p){return p&&p.length;})[0];
    addCountryCard(code,data.countryNames[code],first&&first[0].url,entry.countryPhoto);
  });
  // Bot covers come from Wikimedia Commons and need their credit on the country page.
  var grid=document.querySelector('.countries-grid');
  if(grid)grid.addEventListener('click',function(e){
    var card=e.target.closest&&e.target.closest('[data-country]');
    if(card)showCountryCredit(card.getAttribute('data-country'));
  });
})();
