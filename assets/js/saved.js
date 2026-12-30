/* Saved monuments: render Favorites and My Trip from the same catalogue and storage keys. */
window.ArchiSpotterSaved=(function(){
  var catalog=window.ArchiSpotterData.countryCitySamples;
  var storage=window.ArchiSpotterStorage;
  var keys=storage.keys;
  function lang(){return {es:0,en:1,it:2}[document.documentElement.lang]||0;}
  function labels(){return ({es:{empty:'Todavía no guardaste monumentos.',tripEmpty:'Todavía no tienes un viaje. Planifícalo eligiendo ciudades y fechas, o agrega monumentos desde su ficha.',tripStart:'Planear mi viaje',favStart:'Explorar monumentos',open:'Ver ficha',remove:'Quitar',count:'monumentos guardados',one:'monumento guardado'},en:{empty:'No monuments saved yet.',tripEmpty:'You have no trip yet. Plan one by choosing cities and dates, or add monuments from their page.',tripStart:'Plan my trip',favStart:'Explore monuments',open:'View details',remove:'Remove',count:'saved monuments',one:'saved monument'},it:{empty:'Non hai ancora salvato monumenti.',tripEmpty:'Non hai ancora un viaggio. Pianificalo scegliendo città e date, oppure aggiungi monumenti dalla loro scheda.',tripStart:'Pianifica il viaggio',favStart:'Esplora i monumenti',open:'Apri scheda',remove:'Rimuovi',count:'monumenti salvati',one:'monumento salvato'}})[document.documentElement.lang]||({empty:'Todavía no guardaste monumentos.',tripEmpty:'Todavía no tienes un viaje. Planifícalo eligiendo ciudades y fechas, o agrega monumentos desde su ficha.',tripStart:'Planear mi viaje',favStart:'Explorar monumentos',open:'Ver ficha',remove:'Quitar',count:'monumentos guardados',one:'monumento guardado'});}
  function read(key){return storage.read(key);}
  function lookup(){var result={};Object.keys(catalog).forEach(function(country){catalog[country].forEach(function(city){city[4].forEach(function(place){result[city[0]+'|'+place[0]]={country:country,city:city,place:place};});});});return result;}
  var editingSaved=false;
  function renderItinerary(root,dict,idx){
    var plan;try{plan=JSON.parse(window.ArchiSpotterStorage.planText()||'null');}catch(e){return;}if(!plan||!Array.isArray(plan.cities))return;
    var l=document.documentElement.lang,t=({es:['Mi itinerario','Día','Eliminar itinerario','¿Eliminar el itinerario guardado?','Fechas flexibles'],en:['My itinerary','Day','Delete itinerary','Delete saved itinerary?','Flexible dates'],it:['Il mio itinerario','Giorno','Elimina itinerario','Eliminare l’itinerario salvato?','Date flessibili']})[l]||['Mi itinerario','Día','Eliminar itinerario','¿Eliminar el itinerario guardado?','Fechas flexibles'];
    var section=document.createElement('section');section.className='planner-calendar-city';var h=document.createElement('h3');h.textContent=t[0];section.append(h);var dates=document.createElement('p');dates.textContent=plan.dates&&plan.dates.mode==='fixed'?plan.dates.start+' – '+plan.dates.end:t[4]+(plan.dates&&Number(plan.dates.month)>=1&&Number(plan.dates.month)<=12?' · '+new Intl.DateTimeFormat(l,{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2026,Number(plan.dates.month)-1,1))):'');section.append(dates);
    var visited=new Set(Array.isArray(plan.visited)?plan.visited:[]),progressWords=({es:['Visitas completadas','Visitado','Marcar como visitado','No se pudo guardar el progreso.'],en:['Visits completed','Visited','Mark as visited','Could not save progress.'],it:['Visite completate','Visitato','Segna come visitato','Impossibile salvare i progressi.']})[l];
    function visitKey(c,name){return JSON.stringify([c.country,c.city,name]);}
    var all=[];plan.cities.forEach(function(c){if(Array.isArray(c.days))c.days.forEach(function(g){if(Array.isArray(g))g.forEach(function(n){all.push(visitKey(c,n));});});});
    var meters=[];function meter(parent,ids){var wrap=document.createElement('div'),label=document.createElement('p'),bar=document.createElement('progress');label.className='saved-count';bar.max=Math.max(1,ids.length);bar.style.width='100%';bar.style.accentColor='var(--fg-626c43)';wrap.append(label,bar);parent.append(wrap);meters.push(function(){var count=ids.filter(function(id){return visited.has(id);}).length;label.textContent=count+'/'+ids.length+' · '+progressWords[0];bar.value=count;bar.setAttribute('aria-label',label.textContent);});}
    var editWords=({es:['Editar itinerario','Listo','Subir visita','Bajar visita','Día anterior','Día siguiente'],en:['Edit itinerary','Done','Move up','Move down','Previous day','Next day'],it:['Modifica itinerario','Fatto','Sposta su','Sposta giù','Giorno precedente','Giorno successivo']})[l];
    var edit=document.createElement('button');edit.type='button';edit.className='planner-country-toggle';edit.textContent=editWords[editingSaved?1:0];edit.onclick=function(){editingSaved=!editingSaved;render('trip');};section.append(edit);
    function changeOrder(c,d,j,action){var days=c.days,g=days[d];if(action===0&&j>0)g.splice(j-1,0,g.splice(j,1)[0]);else if(action===1&&j<g.length-1)g.splice(j+1,0,g.splice(j,1)[0]);else if(action===2&&d>0)days[d-1].push(g.splice(j,1)[0]);else if(action===3){if(d===days.length-1)days.push([]);days[d+1].push(g.splice(j,1)[0]);}else return;c.days=days.filter(function(x){return x.length;});try{window.ArchiSpotterStorage.savePlan(plan);}catch(e){window.DimmiDialog.notice(progressWords[3]);}render('trip');}
    meter(section,all);
    var day=0,usedVenues={};plan.cities.forEach(function(c){if(!Array.isArray(c.days))return;var city=(catalog[c.country]||[]).find(function(x){return x[0]===c.city;});var title=document.createElement('h4');title.textContent=city?city[idx]:c.city;section.append(title);
    /* City map: one colour per day, numbered in visit order (see itinerary-view.js). */
    var V=window.ArchiSpotterItineraryView,first=day;if(V&&!editingSaved){var mapDays=[];c.days.forEach(function(group){if(!Array.isArray(group)||!group.length)return;var places=group.map(function(name){var it=dict[c.city+'|'+name];return it?it.place:null;}).filter(Boolean);mapDays.push({places:places,index:first+mapDays.length,number:first+mapDays.length+1});});V.cityMap(section,mapDays,l);}
    c.days.forEach(function(group,d){if(!Array.isArray(group)||!group.length)return;var heading=document.createElement('strong');heading.textContent=t[1]+' '+(++day);if(V){heading.className='itin-day-label';heading.style.setProperty('--day',V.color(day-1));}section.append(heading);meter(section,group.map(function(name){return visitKey(c,name);}));var ul=document.createElement('ul');var cityKey=c.country+'|'+c.city,dayPlaces=group.map(function(name){var it=dict[c.city+'|'+name];return it?it.place:null;}),sch=V&&V.schedule&&!editingSaved&&dayPlaces.every(Boolean)?V.schedule(cityKey,dayPlaces):null;group.forEach(function(name,j){var item=dict[c.city+'|'+name],li=document.createElement('li'),label=document.createElement('label'),check=document.createElement('input'),caption=document.createElement('span'),id=visitKey(c,name);check.type='checkbox';check.checked=visited.has(id);check.style.accentColor='var(--fg-626c43)';label.style.display='flex';label.style.alignItems='center';label.style.gap='10px';label.style.minHeight='44px';caption.textContent=item?item.place[idx]:name;function sync(){caption.style.textDecoration=check.checked?'line-through':'none';check.setAttribute('aria-label',progressWords[2]+' · '+caption.textContent);}sync();check.onchange=function(){var previous=visited.has(id);if(check.checked)visited.add(id);else visited.delete(id);try{plan.visited=Array.from(visited);window.ArchiSpotterStorage.savePlan(plan);}catch(e){if(previous)visited.add(id);else visited.delete(id);check.checked=previous;window.DimmiDialog.notice(progressWords[3]);}sync();meters.forEach(function(update){update();});};label.append(check,caption);li.append(label);if(sch){var st=sch.stops[j];if(sch.lunch&&sch.lunch.before===j)ul.append(V.lunchRow(cityKey,sch.lunch,l,usedVenues,'li'));if(st.walk)ul.append(V.walkRow(st,l,'li'));var when=document.createElement('small');when.className='itin-when';when.textContent=V.hhmm(st.start)+' · ≈ '+st.minutes+' min';li.append(when);}if(item){var open=document.createElement('button');open.type='button';open.className='planner-country-toggle';open.textContent=labels().open+' ›';open.setAttribute('aria-label',labels().open+' · '+caption.textContent);open.onclick=function(){if(V)V.openMonument(item.place,item.city,item.country,l,'trip');else if(window.ArchiSpotterMap&&window.ArchiSpotterMap.openMonument)window.ArchiSpotterMap.openMonument(item.place,item.city,item.country);};li.append(open);}if(editingSaved){var controls=document.createElement('div');controls.className='planner-modes';['↑','↓','←','→'].forEach(function(symbol,a){var button=document.createElement('button');button.type='button';button.textContent=symbol;button.title=editWords[a+2];button.setAttribute('aria-label',editWords[a+2]+' · '+caption.textContent);button.disabled=(a===0&&j===0)||(a===1&&j===group.length-1)||(a===2&&d===0)||(a===3&&d===c.days.length-1&&group.length===1);button.onclick=function(){changeOrder(c,d,j,a);};controls.append(button);});li.append(controls);}ul.append(li);});if(sch&&sch.lunch&&sch.lunch.before===group.length)ul.append(V.lunchRow(cityKey,sch.lunch,l,usedVenues,'li'));section.append(ul);if(sch){var ld=V.longDay(sch.end,l);if(ld)section.append(ld);}
      /* Modo paseo for the day (walk.js): arriving at a stop marks it as visited. */
      if(window.DimmiWalk&&!editingSaved&&dayPlaces.every(Boolean)){var coordsW=(window.ArchiSpotterMap||{}).coordinates||{};if(dayPlaces.every(function(p){return coordsW[p[0]];})){var walkBtn=document.createElement('button');walkBtn.type='button';walkBtn.className='saved-walk';walkBtn.textContent=({es:'▶︎ Empezar paseo del día',en:'▶︎ Start the day’s walk',it:'▶︎ Inizia la passeggiata del giorno'})[l]||'▶︎ Empezar paseo del día';var dayNo=day,cityRow=(catalog[c.country]||[]).find(function(x){return x[0]===c.city;});
        walkBtn.onclick=function(){window.DimmiWalk.start({title:(cityRow?cityRow[idx]:c.city)+' · '+t[1]+' '+dayNo,stops:dayPlaces.map(function(p,k){var c2=coordsW[p[0]];return {names:p.slice(0,3),at:[Number(c2[0]),Number(c2[1])],place:p,city:cityRow,country:c.country};}),onArrive:function(st,k){var idv=visitKey(c,group[k]);if(visited.has(idv))return;visited.add(idv);try{plan.visited=Array.from(visited);window.ArchiSpotterStorage.savePlan(plan);}catch(e){}},onFinish:function(){}});};
        section.append(walkBtn);}}
      var coords=(window.ArchiSpotterMap||{}).coordinates||{},points=group.map(function(name){return coords[name];}),words=({es:['Abrir recorrido del día','Abrir tramo','Hay visitas sin coordenadas disponibles.'],en:['Open daily route','Open section','Some visits have no coordinates.'],it:['Apri percorso del giorno','Apri tratto','Alcune visite non hanno coordinate.']})[l];
      if(points.some(function(p){return !p;})){var warning=document.createElement('p');warning.textContent=words[2];section.append(warning);return;}
      var segments=[];if(points.length<=5)segments.push(points);else for(var i=0;i<points.length-1;i+=4)segments.push(points.slice(i,i+5));
      segments.forEach(function(segment,i){var actions=document.createElement('div');actions.className='trip-map-actions';var b=document.createElement('button');b.type='button';b.textContent=segments.length===1?words[0]:words[1]+' '+(i+1)+'/'+segments.length;b.onclick=function(){var p=segment.map(function(x){return x.join(',');}),url=V&&V.mapsDir?V.mapsDir(segment.map(function(x){return [Number(x[0]),Number(x[1])];})):'https://www.google.com/maps/dir/?api=1&travelmode=walking';if(p.length===1)url+='&destination='+encodeURIComponent(p[0]);else{url+='&origin='+encodeURIComponent(p[0])+'&destination='+encodeURIComponent(p[p.length-1]);if(p.length>2)url+='&waypoints='+encodeURIComponent(p.slice(1,-1).join('|'));}window.location.assign(url);};actions.append(b);section.append(actions);});
    });});
    meters.forEach(function(update){update();});
    var remove=document.createElement('button');remove.type='button';remove.className='planner-country-toggle';remove.textContent=t[2];remove.onclick=function(){window.DimmiDialog.confirm(t[3],{ok:t[2],danger:true}).then(function(yes){if(!yes)return;try{storage.removePlan();editingSaved=false;}catch(e){return;}render('trip');});};section.append(remove);root.append(section);
  }
  function render(type){
    var root=document.getElementById('saved-'+type);if(!root)return;
    root.replaceChildren();if(window.ArchiSpotterItineraryView)window.ArchiSpotterItineraryView.clear();var dict=lookup(),items=read(keys[type]),words=labels(),idx=lang(),valid=items.filter(function(id){return !!dict[id];});
    if(type==='trip')renderItinerary(root,dict,idx);
    if(!valid.length){if(type==='trip'&&root.children.length)return;var empty=document.createElement('p');empty.className='saved-empty';empty.textContent=type==='trip'?words.tripEmpty:words.empty;var art=document.createElement('span');art.className='saved-empty-art';art.setAttribute('aria-hidden','true');art.innerHTML='<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+(type==='trip'?'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2"/>':'<path d="M20.8 8.6c0 4.2-8.8 10.1-8.8 10.1S3.2 12.8 3.2 8.6a4.6 4.6 0 0 1 8.8-1.8 4.6 4.6 0 0 1 8.8 1.8Z"/>')+'</svg>';empty.prepend(art);root.appendChild(empty);
      if(type==='trip'){var start=document.createElement('button');start.type='button';start.className='btn btn-primary saved-empty-action';start.textContent=words.tripStart;start.onclick=function(){var plan=document.querySelector('[data-travel="plan"]');window.ArchiSpotterNavigation.showTab('explore');if(plan)plan.click();};empty.appendChild(start);}
      else{var go=document.createElement('button');go.type='button';go.className='btn btn-primary saved-empty-action';go.textContent=words.favStart;go.onclick=function(){window.ArchiSpotterNavigation.showTab('explore');};empty.appendChild(go);}
      return;}
    var count=document.createElement('p');count.className='saved-count';count.textContent=valid.length+' '+(valid.length===1&&words.one?words.one:words.count);root.appendChild(count);
    if(type==='trip'){
      var routeNote=document.createElement('p');routeNote.className='saved-count';
      routeNote.textContent=({es:'Abre las paradas en Google Maps y ajusta allí el orden. En iPhone se envían hasta 5 paradas por tramo.',en:'Open stops in Google Maps and adjust their order there. On iPhone, each section contains up to 5 stops.',it:'Apri le tappe in Google Maps e riordinale lì. Su iPhone, ogni tratto contiene fino a 5 tappe.'})[document.documentElement.lang];
      root.appendChild(routeNote);
      var coordinates=window.ArchiSpotterMap.coordinates;
      var mapped=valid.map(function(id){var entry=dict[id];return {id:id,pos:coordinates[entry.place[0]]};});
      var unavailable=mapped.filter(function(entry){return !entry.pos;});
      if(unavailable.length){var warning=document.createElement('p');warning.className='saved-count';warning.textContent=unavailable.length+' sin coordenadas disponibles';root.appendChild(warning);}
      var located=mapped.filter(function(entry){return !!entry.pos;});
      if(located.length){
        var groups=[];
        if(located.length<=5)groups.push(located);
        else {for(var at=0;at<located.length-1;at+=4)groups.push(located.slice(at,at+5));}
        groups.forEach(function(group,index){
          var actions=document.createElement('div');actions.className='trip-map-actions';
          var button=document.createElement('button');button.type='button';
          button.textContent=({es:'Abrir recorrido en Google Maps',en:'Open route in Google Maps',it:'Apri percorso in Google Maps'})[document.documentElement.lang]+(groups.length>1?' · '+(index+1)+'/'+groups.length:'');
          button.addEventListener('click',function(){
            var points=group.map(function(entry){return entry.pos.join(',');});
            var V2=window.ArchiSpotterItineraryView,url=V2&&V2.mapsDir?V2.mapsDir(group.map(function(entry){return [Number(entry.pos[0]),Number(entry.pos[1])];})):'https://www.google.com/maps/dir/?api=1&travelmode=walking';
            if(points.length===1)url+='&destination='+encodeURIComponent(points[0]);
            else {url+='&origin='+encodeURIComponent(points[0])+'&destination='+encodeURIComponent(points[points.length-1]);if(points.length>2)url+='&waypoints='+encodeURIComponent(points.slice(1,-1).join('|'));}
            window.location.assign(url);
          });actions.appendChild(button);root.appendChild(actions);
        });
      }
    }
    valid.forEach(function(id,index){
      var item=dict[id],card=document.createElement('article');card.className='saved-card';
      var photo=document.createElement('img');var pair=window.ArchiSpotterPhotos&&window.ArchiSpotterPhotos.getImages(item.place);window.DimmiThumbs.set(photo,pair&&pair.length?pair[0]:'https://images.unsplash.com/'+item.place[3]+'?auto=format&fit=crop&w=360&q=75');photo.alt='';photo.loading='lazy';photo.onerror=function(){photo.style.visibility='hidden';};card.appendChild(photo);
      if(type==='trip'){
        var order=document.createElement('div');order.className='trip-order';
        var number=document.createElement('span');number.className='trip-order-number';number.textContent=String(index+1);order.appendChild(number);
        function move(direction){
          var current=read(keys.trip),at=current.indexOf(id),target=at+direction;
          if(at<0||target<0||target>=current.length)return;
          var other=current[target];current[target]=id;current[at]=other;
          if(!storage.write(keys.trip,current))return;
          document.dispatchEvent(new CustomEvent('archispotter:saved-change'));
        }
        var up=document.createElement('button');up.type='button';up.textContent='↑';up.disabled=index===0;up.setAttribute('aria-label',({es:'Subir parada',en:'Move stop up',it:'Sposta tappa su'})[document.documentElement.lang]||'Subir parada');up.addEventListener('click',function(){move(-1);});order.appendChild(up);
        var down=document.createElement('button');down.type='button';down.textContent='↓';down.disabled=index===valid.length-1;down.setAttribute('aria-label',({es:'Bajar parada',en:'Move stop down',it:'Sposta tappa giù'})[document.documentElement.lang]||'Bajar parada');down.addEventListener('click',function(){move(1);});order.appendChild(down);
        card.appendChild(order);
      }
      var body=document.createElement('div');body.className='saved-card-body';var title=document.createElement('strong');title.textContent=item.place[idx];body.appendChild(title);
      var city=document.createElement('span');city.textContent=item.city[idx];body.appendChild(city);
      var actions=document.createElement('div');actions.className='saved-card-actions';
      var open=document.createElement('button');open.type='button';open.textContent=words.open;open.addEventListener('click',function(){if(window.ArchiSpotterMap&&window.ArchiSpotterMap.openMonument)window.ArchiSpotterMap.openMonument(item.place,item.city,item.country);});actions.appendChild(open);
      var remove=document.createElement('button');remove.type='button';remove.className='saved-remove';remove.textContent=words.remove;remove.addEventListener('click',function(){if(!storage.write(keys[type],read(keys[type]).filter(function(x){return x!==id;})))return;render(type);document.dispatchEvent(new CustomEvent('archispotter:saved-change'));});actions.appendChild(remove);
      body.appendChild(actions);card.appendChild(body);root.appendChild(card);
    });
  }
  function renderAll(){render('trip');render('favorites');}
  document.addEventListener('archispotter:tab',function(e){if(e.detail==='trip'||e.detail==='favorites')render(e.detail);});
  document.addEventListener('archispotter:saved-change',renderAll);
  document.addEventListener('dimmi:data',function(e){if(e.detail.remote&&e.detail.kind!=='passport'&&e.detail.kind!=='interests')document.dispatchEvent(new CustomEvent('archispotter:saved-change'));});  // changes from a sync
  document.querySelectorAll('[data-lang]').forEach(function(button){button.addEventListener('click',renderAll);});
  renderAll();return {render:renderAll};
})();
