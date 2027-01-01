/* Country and city exploration. Initialized once by the application controller. */
window.ArchiSpotterExplore = (function () {
  function init(currentLang, strings, openMonument) {
      var countryCitySamples = window.ArchiSpotterData.countryCitySamples;
      function picture(id, width, className, place) {
        var img = document.createElement('img');
        var pair=place&&window.ArchiSpotterPhotos&&window.ArchiSpotterPhotos.getImages(place);
        window.DimmiThumbs.set(img, pair&&pair.length?pair[0]:'https://images.unsplash.com/' + id + '?auto=format&fit=crop&w=' + width + '&q=80');
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        if (className) img.className = className;
        /* A photo that cannot load (an outside photo without internet) leaves the card's colour, not a broken-image icon. */
        img.onerror = function () { img.style.visibility = 'hidden'; };
        return img;
      }
      function renderCountryCities() {
        var selected = document.getElementById('country-detail').getAttribute('data-selected');
        var root = document.getElementById('country-cities');
        root.replaceChildren();
        if (!selected || !countryCitySamples[selected]) return;
        var idx = {es:0,en:1,it:2}[currentLang()] || 0;
        countryCitySamples[selected].forEach(function(city) {
          var section = document.createElement('section'); section.className='city-section';
          var heading = document.createElement('div'); heading.className='city-heading';
          var open = document.createElement('button'); open.type='button'; open.className='city-open';
          var title = document.createElement('h3'); title.textContent=city[idx]; open.appendChild(title);
          var hint = document.createElement('span'); hint.textContent=({es:'Saber más',en:'Learn more',it:'Scopri di più'})[currentLang()] + ' ›'; open.appendChild(hint);
          open.addEventListener('click',function(){ openCity(city); });
          heading.appendChild(open); section.appendChild(heading);
          var row = document.createElement('div'); row.className='landmarks-row';
          city[4].forEach(function(place) {
            var card=document.createElement('article'); card.className='landmark-card';
            card.appendChild(picture(place[3],500,'',place));
            var name=document.createElement('h4'); name.textContent=place[idx]; card.appendChild(name);
            card.setAttribute('role','button');card.tabIndex=0;card.style.cursor='pointer';
            card.addEventListener('click',function(){openMonument(place,city);});
            card.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();openMonument(place,city);}});
            row.appendChild(card);
          });
          section.appendChild(row); root.appendChild(section);
        });
      }
      var currentCity=null;
      /* The city guide comes with the city's details file (DimmiContentAdapter.load): shown as soon as it is there. */
      var guideFailed={};
      function renderGuide(city,idx){
        var A=window.DimmiContentAdapter,ready=!A||!A.load||A.isLoaded(city[0]);
        var guide=window.ArchiSpotterCityGuides&&window.ArchiSpotterCityGuides[city[0]];
        var lang=currentLang();
        var labels={es:['Una ciudad para descubrir','Escuchar audioguía','Detener audio','Curiosidades'],en:['A city to discover','Listen to audio guide','Stop audio','Did you know?'],it:['Una città da scoprire','Ascolta audioguida','Ferma audio','Curiosità']}[lang];
        document.getElementById('city-guide-heading').textContent=labels[0];
        document.getElementById('city-guide-description').textContent=guide?guide[lang][0]:ready?'':(guideFailed[city[0]]?{es:'Sin conexión: esta ciudad todavía no está guardada en el teléfono. Ábrela con internet o descárgala para usarla sin conexión.',en:'Offline: this city is not saved on your phone yet. Open it with internet, or download it to use it offline.',it:'Sei offline: questa città non è ancora salvata sul telefono. Aprila con internet o scaricala per usarla offline.'}:{es:'Cargando…',en:'Loading…',it:'Caricamento…'})[lang];
        /* A long story starts folded to a few lines, with "Leer más" to open it. */
        var text=document.getElementById('city-guide-description'),more=document.getElementById('city-guide-more');
        var long=!!guide&&guide[lang][0].length>360,words={es:['Leer más','Leer menos'],en:['Read more','Read less'],it:['Leggi tutto','Mostra meno']}[lang];
        text.classList.toggle('is-folded',long);more.hidden=!long;more.textContent=words[0];more.setAttribute('aria-expanded','false');
        more.onclick=function(){var open=text.classList.toggle('is-folded')===false;more.textContent=words[open?1:0];more.setAttribute('aria-expanded',String(open));};
        document.getElementById('city-curiosities-heading').hidden=!guide;
        document.getElementById('city-curiosities-heading').textContent=labels[3];
        var facts=document.getElementById('city-curiosities');facts.replaceChildren();
        if(guide)guide[lang][1].forEach(function(f){var li=document.createElement('li');li.textContent=f;facts.appendChild(li);});
        var audio=document.getElementById('city-guide-audio');audio.textContent=labels[1];
        audio.onclick=function(){
          if(!('speechSynthesis' in window))return;
          if(speechSynthesis.speaking){speechSynthesis.cancel();audio.textContent=labels[1];return;}
          var utterance=new SpeechSynthesisUtterance(city[idx]+'. '+(guide?guide[lang][0]:'')+' '+(guide?guide[lang][1].join('. '):''));
          utterance.lang={es:'es-ES',en:'en-GB',it:'it-IT'}[lang];utterance.rate=1.15;
          utterance.onend=function(){audio.textContent=labels[1];};
          speechSynthesis.speak(utterance);audio.textContent=labels[2];
        };
        if(window.DimmiSecrets)window.DimmiSecrets.render(city,idx);
        if(!ready&&!guideFailed[city[0]])A.load(city[0]).then(function(ok){
          if(!ok)guideFailed[city[0]]=true;
          if(currentCity===city&&!document.getElementById('city-detail').hidden)renderGuide(city,{es:0,en:1,it:2}[currentLang()]||0);
        });
      }
      /* The city's monuments, first thing under the cover, in the same cards as the country page. */
      function renderCityMonuments(city,idx){
        var section=document.getElementById('city-monuments'),row=document.getElementById('city-monuments-row');
        row.replaceChildren();section.hidden=!(city[4]&&city[4].length);
        document.getElementById('city-monuments-title').textContent=['Monumentos','Monuments','Monumenti'][idx];
        (city[4]||[]).forEach(function(place){
          var card=document.createElement('article');card.className='landmark-card';
          card.appendChild(picture(place[3],500,'',place));
          var name=document.createElement('h4');name.textContent=place[idx];card.appendChild(name);
          card.setAttribute('role','button');card.tabIndex=0;
          card.addEventListener('click',function(){openMonument(place,city);});
          card.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();openMonument(place,city);}});
          row.appendChild(card);
        });
      }
      function openCity(city) {
        currentCity=city;guideFailed={};
        var idx={es:0,en:1,it:2}[currentLang()]||0;
        var photo=document.getElementById('city-detail-photo');
        var cover=window.ArchiSpotterCityCover(city,1100);
        photo.src=cover.url;
        var credit=document.getElementById('city-detail-credit');
        credit.hidden=!cover.artist;credit.textContent=cover.artist?({en:'Photo'}[document.documentElement.lang]||'Foto')+': '+cover.artist+' · '+cover.license:'';
        if(cover.source)credit.href=cover.source;else credit.removeAttribute('href');
        document.getElementById('city-detail-name').textContent=city[idx];
        renderCityMonuments(city,idx);
        renderGuide(city,idx);
        if(window.ArchiSpotterOffline)window.ArchiSpotterOffline.showCity(city[0]);
        /* Local flavours: the food guide's dishes (with photos) when the city has a guide, each opening
           that dish in Gastronomía; otherwise the short list of the city guide. */
        var countryCode=document.getElementById('country-detail').getAttribute('data-selected')||'';
        var guideEntry=(window.ArchiSpotterFoodCatalog||{})[countryCode+'|'+city[0]];
        var food=window.ArchiSpotterCityFood&&window.ArchiSpotterCityFood[city[0]];
        var foodSection=document.getElementById('city-food'),foodList=document.getElementById('city-food-list');
        foodList.replaceChildren();foodSection.hidden=!food&&!guideEntry;
        var li=({es:0,en:1,it:2})[currentLang()]||0;
        document.getElementById('city-food-title').textContent=['Sabores locales','Local flavors','Sapori locali'][li];
        function openGuide(dish){
          if(!window.ArchiSpotterFood||!window.ArchiSpotterTravel)return;
          window.ArchiSpotterFood.select(countryCode,city[0],{dish:dish||'',back:{label:['Volver a '+city[0],'Back to '+city[1],'Torna a '+city[2]],fn:function(){
            window.ArchiSpotterTravel.close();window.ArchiSpotterNavigation.showTab('explore');
          }}});
          window.ArchiSpotterTravel.open('food');
        }
        if(guideEntry){
          var dishes=[];guideEntry.groups.forEach(function(g,j){g.forEach(function(d,k){dishes.push({name:d,index:guideEntry.variableGroups?dishes.length:j*5+k});});});
          dishes.slice(0,4).forEach(function(d){
            var row=document.createElement('button');row.type='button';row.className='city-food-dish';
            var thumb=document.createElement('span');thumb.className='city-food-thumb';var photo=(guideEntry.photos||[])[d.index];
            /* No photo (or it fails): the dish's initial instead of an empty grey square. */
            var initial=function(){thumb.textContent=d.name.charAt(0);thumb.classList.add('is-empty');};
            if(photo&&photo.src){var img=document.createElement('img');window.DimmiThumbs.set(img,photo.src);img.alt='';img.loading='lazy';img.onerror=function(){img.remove();initial();};thumb.appendChild(img);}else initial();
            var text=document.createElement('span');text.className='city-food-text';var name=document.createElement('strong');name.textContent=d.name;var desc=document.createElement('span');desc.textContent=((guideEntry.descriptions||[])[d.index]||[])[li]||'';text.appendChild(name);text.appendChild(desc);
            row.appendChild(thumb);row.appendChild(text);row.addEventListener('click',function(){openGuide(d.name);});foodList.appendChild(row);
          });
          var more=document.createElement('button');more.type='button';more.className='city-food-more';
          more.textContent=(guideEntry.venues&&guideEntry.venues.length?['Ver la guía gastronómica: platos, mapa y dónde comer','See the food guide: dishes, map and where to eat','Vedi la guida gastronomica: piatti, mappa e dove mangiare']:['Ver la guía gastronómica ('+dishes.length+' platos)','See the food guide ('+dishes.length+' dishes)','Vedi la guida gastronomica ('+dishes.length+' piatti)'])[li]+' ›';
          more.addEventListener('click',function(){openGuide('');});foodList.appendChild(more);
        }else if(food){
          food.forEach(function(dish){var item=document.createElement('article');item.className='city-food-item';var name=document.createElement('h3');name.textContent=dish[0];var description=document.createElement('p');description.textContent=dish[({es:2,en:1,it:3}[currentLang()]||2)];item.appendChild(name);item.appendChild(description);foodList.appendChild(item);});
        }
        document.getElementById('country-detail').hidden=true;
        document.getElementById('city-detail').hidden=false;
        document.querySelector('.app-content').scrollTop=0;
      }
      document.getElementById('city-back').addEventListener('click',function(){
        if('speechSynthesis' in window)speechSynthesis.cancel();
        document.getElementById('city-detail').hidden=true;
        document.getElementById('country-detail').hidden=false;
        document.querySelector('.app-content').scrollTop=0;
      });
      var countryNames = window.ArchiSpotterData.countryNames;
      function updateCountryNames() {
        document.querySelectorAll('.countries-region, .countries-collections').forEach(function (h) { h.textContent = JSON.parse(h.getAttribute('data-names'))[{es:0,en:1,it:2}[currentLang()] || 0]; });
        var idx = {es:0,en:1,it:2}[currentLang()] || 0;
        document.querySelectorAll('[data-country-label]').forEach(function (el) {
          el.textContent = countryNames[el.getAttribute('data-country-label')][idx];
        });
        document.querySelectorAll('[data-country]').forEach(function (el) {
          el.setAttribute('aria-label', countryNames[el.getAttribute('data-country')][idx]);
        });
        var selected = document.getElementById('country-detail').getAttribute('data-selected');
        if (selected && countryNames[selected]) document.getElementById('country-detail-name').textContent = countryNames[selected][idx];
        var intros = window.ArchiSpotterData.countryIntros || {}, intro = document.querySelector('#country-detail .country-intro');
        if (intro) intro.textContent = selected && intros[selected] ? intros[selected][idx] : (window.ArchiSpotterData.strings[currentLang()] || {}).countryIntro || '';
      }
      document.querySelectorAll('[data-country]').forEach(function (button) {
        button.addEventListener('click', function () {
          document.getElementById('country-detail').setAttribute('data-selected',button.getAttribute('data-country'));
          var coverPhoto = window.DimmiThumbs.full(button.querySelector('img'));
          document.getElementById('country-detail-photo').src = coverPhoto;
          document.getElementById('country-overview').hidden = true;
          document.getElementById('country-detail').hidden = false;
          updateCountryNames();
          renderCountryCities();
          document.querySelector('.app-content').scrollTop = 0;
        });
      });
      document.getElementById('country-back').addEventListener('click', function () {
        document.getElementById('country-detail').hidden = true;
        document.getElementById('country-overview').hidden = false;
        document.querySelector('.app-content').scrollTop = 0;
      });
    return { renderCountryCities:renderCountryCities, updateCountryNames:updateCountryNames, openCity:openCity, currentCity:function(){return currentCity;} };
  }
  return {init:init};
})();
