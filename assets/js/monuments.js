/* Monument details: isolated state, persistence and presentation. */
window.ArchiSpotterMonuments = (function () {
  function init(currentLang, strings) {
      var selectedMonument=null, selectedMonumentCity=null;
      var photoSwipeTimer=null;
      var metas=(window.ArchiSpotterContentTables||{}).meta||{};
      // Shared with other screens (the routes show each stop's short description).
      window.ArchiSpotterMonumentMeta=window.ArchiSpotterMonumentMeta||{};Object.keys(metas).forEach(function(k){if(!window.ArchiSpotterMonumentMeta[k])window.ArchiSpotterMonumentMeta[k]=metas[k];});
      // Existing ElevenLabs recordings from the original ArchiSpotter repository.
      // Do not synthesize or charge credits for these previously generated MP3s.
      var existingAudioIds=(window.ArchiSpotterContentTables||{}).audioIds||{};
      var audioBase='./audio/';
      var newAudioIds=(window.ArchiSpotterContentTables||{}).newAudioIds||{};
      // One address per audio guide, shared with "Usar sin conexión" (offline.js), which can download them.
      window.ArchiSpotterAudioUrl=function(id,language){return (newAudioIds[id]?'./audio/':audioBase)+id+'-'+language+'.mp3';};
      var audioAvailability={};
      var narrationAudio=new Audio();
      narrationAudio.preload='none';
      var activeAudioKey='';
      var audioButton=null;
      var audioLabels={
        es:{play:'Escuchar audioguía',pause:'Pausar audioguía',resume:'Continuar audioguía',error:'No se pudo cargar el audio. Comprueba tu conexión.'},
        en:{play:'Play audio guide',pause:'Pause audio guide',resume:'Resume audio guide',error:'Could not load the audio. Check your connection.'},
        it:{play:'Ascolta audioguida',pause:'Pausa audioguida',resume:'Riprendi audioguida',error:'Impossibile caricare l’audio. Controlla la connessione.'}
      };

      var progressPanel=null, progressRange=null, progressTime=null, progressDuration=null, progressStarted=false;
      function formatAudioTime(value){
        var n=Number.isFinite(value)?Math.max(0,Math.floor(value)):0;
        return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
      }
      function syncAudioProgress(){
        if(!progressPanel)return;
        var duration=narrationAudio.duration, valid=Number.isFinite(duration)&&duration>0;
        progressPanel.hidden=!progressStarted||!activeAudioKey;
        progressRange.disabled=!valid;
        progressRange.max=valid?duration:1;
        progressRange.value=valid?Math.min(duration,narrationAudio.currentTime):0;
        progressRange.style.setProperty('--audio-progress',(valid?100*narrationAudio.currentTime/duration:0)+'%');
        progressTime.textContent=formatAudioTime(narrationAudio.currentTime);
        progressDuration.textContent=valid?formatAudioTime(duration):'–:––';
      }
      function ensureAudioProgress(){
        if(!progressPanel){
          progressPanel=document.createElement('div');progressPanel.className='audio-progress-panel';progressPanel.hidden=true;
          progressRange=document.createElement('input');progressRange.type='range';progressRange.min=0;progressRange.step='any';progressRange.className='audio-progress-range';
          var times=document.createElement('div');times.className='audio-progress-times';
          progressTime=document.createElement('span');progressDuration=document.createElement('span');times.append(progressTime,progressDuration);
          progressPanel.append(progressRange,times);
          /* Under the row of buttons, outside it, so the row's layout never squeezes the player. */
          (audioButton.closest('.monument-actions')||audioButton).after(progressPanel);
          progressRange.addEventListener('input',function(){if(Number.isFinite(narrationAudio.duration)&&activeAudioKey){narrationAudio.currentTime=Number(progressRange.value);syncAudioProgress();}});
        }
        progressRange.setAttribute('aria-label',({es:'Posición de reproducción',en:'Playback position',it:'Posizione di riproduzione'})[currentLang()]);
        syncAudioProgress();
      }
      ['timeupdate','loadedmetadata','durationchange','seeking','seeked','emptied','ended','pause'].forEach(function(event){narrationAudio.addEventListener(event,syncAudioProgress);});
      narrationAudio.addEventListener('play',function(){progressStarted=true;syncAudioProgress();});
      function stopNarration(){
        progressStarted=false;
        narrationAudio.pause();
        narrationAudio.removeAttribute('src');
        narrationAudio.load();
        activeAudioKey='';
        syncAudioProgress();
        if(audioButton)audioButton.textContent=audioLabels[currentLang()].play;
      }
      function updateAudioButton(){
        if(!audioButton)return;
        var labels=audioLabels[currentLang()];
        audioButton.textContent=narrationAudio.paused?(narrationAudio.currentTime>0?labels.resume:labels.play):labels.pause;
      }
      narrationAudio.addEventListener('ended',function(){narrationAudio.currentTime=0;updateAudioButton();});
      narrationAudio.addEventListener('pause',updateAudioButton);
      narrationAudio.addEventListener('play',updateAudioButton);
      narrationAudio.addEventListener('error',function(){
        if(!audioButton||!activeAudioKey)return;
        audioButton.textContent=audioLabels[currentLang()].error;
        narrationAudio.pause();
      });
      function renderNarrationControl(place,language){
        audioButton=document.querySelector('#monument-detail .audio-action');
        if(!audioButton)return;
        ensureAudioProgress();
        var id=existingAudioIds[place[0]];
        audioButton.hidden=false;
        audioButton.disabled=!id || (audioAvailability[id] && !audioAvailability[id][language]);
        if(audioButton.disabled){stopNarration();return;}
        var key=id+'-'+language;
        if(activeAudioKey!==key){
          stopNarration();
          activeAudioKey=key;
          var url=window.ArchiSpotterAudioUrl(id,language);
          narrationAudio.src=url;
          narrationAudio.playbackRate=1.15;
          audioButton.dataset.source='network';
          // a city downloaded with its audio guides plays them from the phone, also without internet
          var offline=window.ArchiSpotterOffline;
          if(offline&&offline.audioSource)offline.audioSource(url).then(function(local){
            if(!local||activeAudioKey!==key||!narrationAudio.paused||narrationAudio.currentTime>0)return;
            narrationAudio.src=local;narrationAudio.playbackRate=1.15;
            if(audioButton)audioButton.dataset.source='offline';
          });
        }
        updateAudioButton();
        audioButton.onclick=function(){
          if(!narrationAudio.paused){narrationAudio.pause();return;}
          narrationAudio.play().catch(function(){audioButton.textContent=audioLabels[currentLang()].error;});
        };
      }

      var officialSites=(window.ArchiSpotterContentTables||{}).official||{};
      function monumentKey(place,city) { return city[0]+'|'+place[0]; }
      function storedMonumentSet(key) {return window.ArchiSpotterStorage.read(key);}
      function updateMonumentActions() {
        if(!selectedMonument)return;
        var key=monumentKey(selectedMonument,selectedMonumentCity);
        document.getElementById('monument-favorite').setAttribute('aria-pressed',String(storedMonumentSet('archispotter_preview_favorites').includes(key)));
        document.getElementById('monument-trip').setAttribute('aria-pressed',String(storedMonumentSet('archispotter_preview_trip').includes(key)));
      }
      function toggleMonument(key) {
        if(!selectedMonument)return;
        var id=monumentKey(selectedMonument,selectedMonumentCity);
        var items=storedMonumentSet(key);
        items=items.includes(id)?items.filter(function(x){return x!==id;}):items.concat(id);
        var added=!storedMonumentSet(key).includes(id);
        if(!window.ArchiSpotterStorage.write(key,items))return;
        updateMonumentActions();
        var fav=key==='archispotter_preview_favorites',lg=({es:0,en:1,it:2})[document.documentElement.lang]||0;
        var name=selectedMonument[lg]||selectedMonument[0];
        window.DimmiDialog.notice(name+' '+(fav?(added?['guardado en Favoritos','saved to Favorites','salvato nei Preferiti']:['quitado de Favoritos','removed from Favorites','tolto dai Preferiti']):(added?['agregado a Mi viaje','added to My trip','aggiunto a Il mio viaggio']:['quitado de Mi viaje','removed from My trip','tolto da Il mio viaggio']))[lg]);
        document.dispatchEvent(new CustomEvent('archispotter:saved-change'));
      }
      document.getElementById('monument-favorite').addEventListener('click',function(){toggleMonument('archispotter_preview_favorites');});
      document.getElementById('monument-trip').addEventListener('click',function(){toggleMonument('archispotter_preview_trip');});
      document.addEventListener('archispotter:saved-change',updateMonumentActions);  // also changes made elsewhere (a sync)
      var detailsFailed=false;
      function openMonument(place,city) {
        selectedMonument=place; selectedMonumentCity=city; detailsFailed=false;
        document.getElementById('monument-back').setAttribute('data-direct-country',String(document.getElementById('city-detail').hidden));
        renderMonument();
        document.getElementById('city-detail').hidden=true;
        document.getElementById('country-detail').hidden=true;
        document.getElementById('monument-detail').hidden=false;
        document.querySelector('.app-content').scrollTop=0;
      }
      function renderMonument() {
        if(photoSwipeTimer!==null){clearTimeout(photoSwipeTimer);photoSwipeTimer=null;}
        if(!selectedMonument)return;
        var idx={es:0,en:1,it:2}[currentLang()]||0;
        var place=selectedMonument,city=selectedMonumentCity;
        if(window.ArchiSpotterPhotos)window.ArchiSpotterPhotos.apply(document.getElementById('monument-photo'),place,1100);
        else document.getElementById('monument-photo').src='https://images.unsplash.com/'+place[3]+'?auto=format&fit=crop&w=1100&q=80';
        var gallery=document.getElementById('monument-photo-choices');
        /* The dots sit on the photo: a tap on one changes the photo and does not open the viewer or start a swipe. */
        if(!gallery._own){gallery._own=true;['click','keydown','pointerdown','pointerup','touchstart','touchmove','touchend'].forEach(function(t){gallery.addEventListener(t,function(e){e.stopPropagation();});});}
        gallery.replaceChildren();
        var credit=document.getElementById('monument-photo-credit');
        function updatePhotoCredit(index){
          if(!credit)return;
          credit.replaceChildren();
          var pair=window.ArchiSpotterPhotoPairs&&window.ArchiSpotterPhotoPairs[place[0]];
          var photo=pair&&pair[index];
          if(!photo){credit.hidden=true;return;}
          credit.hidden=false;
          var artist=(photo.artist||'Wikimedia Commons').replace(/\s+/g,' ').trim();
          var PW={es:['Foto','Licencia'],en:['Photo','License'],it:['Foto','Licenza']}[document.documentElement.lang]||['Foto','Licencia'];
          if(!photo.source){credit.appendChild(document.createTextNode(PW[0]+': '+artist));return;}  // our own photo
          credit.appendChild(document.createTextNode(PW[0]+': '+artist+' · '));
          var link=document.createElement('a');
          link.href=photo.source;
          var site=photo.pexelsId?'Pexels':photo.unsplashId?'Unsplash':'Wikimedia Commons';
          link.textContent=photo.license&&photo.license.indexOf(site)===0?photo.license:site+(photo.license?' · '+photo.license:'');
          link.target='_blank';link.rel='noopener noreferrer';
          credit.appendChild(link);
          if(photo.licenseUrl){
            var license=document.createElement('a');
            license.href=photo.licenseUrl;
            license.target='_blank';license.rel='noopener noreferrer';
            license.textContent=' · '+PW[1];
            credit.appendChild(license);
          }
        }
        updatePhotoCredit(0);
        var images=window.ArchiSpotterPhotos&&window.ArchiSpotterPhotos.getImages(place);
        if(images&&images.length>1){
          gallery.hidden=false;
          images.forEach(function(url,i){
            var button=document.createElement('button');
            button.type='button';
            button.className='monument-photo-choice';
            button.textContent=String(i+1);
            button.setAttribute('aria-label',({es:'Ver fotografía ',en:'View photo ',it:'Vedi foto '})[currentLang()]+(i+1));
            button.setAttribute('aria-pressed',String(i===0));
            button.addEventListener('click',function(){
              var img=document.getElementById('monument-photo');
              img.src=url;
              updatePhotoCredit(i);
              gallery.querySelectorAll('button').forEach(function(b,j){b.setAttribute('aria-pressed',String(i===j));});
            });
            gallery.appendChild(button);
          });
        }else gallery.hidden=true;
        var swipeTarget=document.getElementById('monument-photo-trigger');
        if(swipeTarget){
          // Gesture contract: the incoming and outgoing photos track the finger.
          // The selected photo remains the canonical image used by the zoom viewer.
          var swipeStart=null,swipeNeighbor=null,swipeDirection=0,swipeMoved=false;
          swipeTarget.onclick=function(e){if(Date.now()<(swipeTarget._suppressViewerUntil||0)){e.preventDefault();e.stopImmediatePropagation();}};
          var mainPhoto=document.getElementById('monument-photo');
          function selectedPhotoIndex(){
            var buttons=gallery.querySelectorAll('button');
            for(var k=0;k<buttons.length;k++)if(buttons[k].getAttribute('aria-pressed')==='true')return k;
            return 0;
          }
          function resetPhotoGesture(){
            mainPhoto.style.transition='';mainPhoto.style.transform='';
            mainPhoto.style.position='';mainPhoto.style.zIndex='';
            if(swipeNeighbor){swipeNeighbor.remove();swipeNeighbor=null;}
            swipeStart=null;swipeDirection=0;swipeMoved=false;
          }
          swipeTarget.ontouchstart=function(e){
            if(photoSwipeTimer!==null){clearTimeout(photoSwipeTimer);photoSwipeTimer=null;}
            resetPhotoGesture();
            if(!images||images.length<2||e.touches.length!==1)return;
            var t=e.touches[0];
            // The left edge is reserved for interactive back navigation.
            if(t.clientX<34)return;
            swipeStart={x:t.clientX,y:t.clientY,active:false,dx:0};
          };
          swipeTarget.ontouchmove=function(e){
            if(!swipeStart||e.touches.length!==1)return;
            var t=e.touches[0],dx=t.clientX-swipeStart.x,dy=t.clientY-swipeStart.y;
            if(!swipeStart.active){
              if(Math.abs(dx)<9||Math.abs(dx)<Math.abs(dy)*1.25)return;
              swipeStart.active=true;
            }
            swipeMoved=true;
            var width=swipeTarget.clientWidth||1;
            swipeStart.dx=Math.max(-width,Math.min(width,dx));
            var direction=dx<0?1:-1;
            var index=selectedPhotoIndex(),next=(index+direction+images.length)%images.length;
            if(!swipeNeighbor||swipeDirection!==direction){
              if(swipeNeighbor)swipeNeighbor.remove();
              swipeNeighbor=mainPhoto.cloneNode(false);
              swipeNeighbor.removeAttribute('id');
              swipeNeighbor.src=images[next];
              swipeNeighbor.style.position='absolute';
              swipeNeighbor.style.inset='0';
              swipeNeighbor.style.width='100%';
              swipeNeighbor.style.height='100%';
              swipeNeighbor.style.objectFit='cover';
              swipeNeighbor.style.zIndex='2';
              swipeNeighbor.style.pointerEvents='none';
              swipeNeighbor.style.transition='none';
              swipeTarget.appendChild(swipeNeighbor);
              swipeDirection=direction;
            }
            if(getComputedStyle(swipeTarget).position==='static')swipeTarget.style.position='relative';
            swipeTarget.style.overflow='hidden';
            mainPhoto.style.transition='none';mainPhoto.style.position='relative';mainPhoto.style.zIndex='1';
            mainPhoto.style.transform='translate3d('+swipeStart.dx+'px,0,0)';
            swipeNeighbor.style.transform='translate3d('+(swipeStart.dx+(direction>0?width:-width))+'px,0,0)';
          };
          swipeTarget.ontouchend=function(e){
            if(!swipeStart)return;
            var state=swipeStart;
            if(!state.active){resetPhotoGesture();return;}
            swipeTarget._suppressViewerUntil=Date.now()+450;
            var width=swipeTarget.clientWidth||1;
            var complete=Math.abs(state.dx)>Math.min(85,width*.22);
            var direction=state.dx<0?1:-1;
            var target=complete?(direction>0?-width:width):0;
            mainPhoto.style.transition='transform 190ms ease-out';
            mainPhoto.style.transform='translate3d('+target+'px,0,0)';
            if(swipeNeighbor){
              swipeNeighbor.style.transition='transform 190ms ease-out';
              swipeNeighbor.style.transform='translate3d('+(complete?0:(direction>0?width:-width))+'px,0,0)';
            }
            swipeStart=null;
            photoSwipeTimer=window.setTimeout(function(){
              photoSwipeTimer=null;
              if(selectedMonument!==place)return;
              if(complete&&images&&images.length>1){
                var buttons=gallery.querySelectorAll('button');
                var next=(selectedPhotoIndex()+direction+buttons.length)%buttons.length;
                if(buttons[next])buttons[next].click();
              }
              resetPhotoGesture();
            },200);
          };
          swipeTarget.ontouchcancel=resetPhotoGesture;
        }

        document.getElementById('monument-name').textContent=place[idx];
        document.getElementById('monument-photo').alt=place[idx];
        document.getElementById('monument-photo-trigger').setAttribute('aria-label',strings[currentLang()].zoomPhoto+' '+place[idx]);
        document.getElementById('monument-location').textContent=(function(){
          /* a modern wonder opened from its collection says where it really is: "Roma · Italia" */
          var home=null,dc=window.DimmiContent;
          if(dc&&dc.cities)dc.cities.forEach(function(c){(c.monuments||[]).forEach(function(m){if(m.ref&&m.names.es===place[0]&&c.names.es===city[0])home=m.ref.split('/').slice(0,2).join('/');});});
          if(home){var hc=dc.cities.filter(function(c){return c.id===home;})[0],co=(dc.countries.countries||[]).filter(function(c){return c.code===home.split('/')[0];})[0],k=['es','en','it'][idx]||'es';
            if(hc&&co)return hc.names[k]+' · '+co.names[k];}
          return city[idx]+' · '+document.getElementById('country-detail-name').textContent;
        })();
        var entry=window.ArchiSpotterEditorial&&window.ArchiSpotterEditorial[place[0]];
        // the texts come with the city's details file: "Loading…" until it is there, a note when offline
        var A=window.DimmiContentAdapter,ready=!A||!A.load||A.isLoaded(city[0]);
        var language=currentLang();
        document.getElementById('monument-meta').textContent=(metas[place[0]]||(window.ArchiSpotterMonumentMeta||{})[place[0]])?(metas[place[0]]||window.ArchiSpotterMonumentMeta[place[0]])[0][idx]:strings[language].metaPending;
        document.getElementById('monument-story-text').textContent=entry?entry.history[language]:ready?strings[language].storyPending:(detailsFailed?{es:'Sin conexión: esta ciudad todavía no está guardada en el teléfono. Ábrela con internet o descárgala desde su página para usarla sin conexión.',en:'Offline: this city is not saved on your phone yet. Open it with internet, or download it from its page to use it offline.',it:'Sei offline: questa città non è ancora salvata sul telefono. Aprila con internet o scaricala dalla sua pagina per usarla offline.'}:{es:'Cargando la historia…',en:'Loading the story…',it:'Caricamento della storia…'})[language];
        renderNarrationControl(place,language);
        // themes of the monument (UNESCO, Romanos…): each chip shows all the monuments of that theme on the map
        var tagBox=document.getElementById('monument-tags');
        if(tagBox){tagBox.replaceChildren();var tags=window.DimmiThemes?window.DimmiThemes.of(place[0]):[];tagBox.hidden=!tags.length;
          tags.forEach(function(t){var chip=document.createElement('button');chip.type='button';chip.className='monument-tag';chip.setAttribute('data-theme',t);
            chip.textContent=window.DimmiThemes.name(t,idx);
            chip.setAttribute('aria-label',window.DimmiThemes.name(t,idx)+' · '+({es:'ver en el mapa',en:'see on the map',it:'vedi sulla mappa'})[language]);
            chip.addEventListener('click',function(){if(window.ArchiSpotterNavigation)window.ArchiSpotterNavigation.showTab('map');if(window.ArchiSpotterMap&&window.ArchiSpotterMap.showTheme)window.ArchiSpotterMap.showTheme(t);});
            tagBox.appendChild(chip);});}
        document.getElementById('monument-story-heading').textContent=entry?({es:'Historia',en:'History',it:'Storia'})[language]:strings[language].monumentStoryTitle;
        var extra=document.getElementById('monument-editorial');extra.hidden=!entry;
        if(entry){
          document.getElementById('monument-curiosity-title').textContent=({es:'Curiosidad',en:'Curiosity',it:'Curiosità'})[language];
          document.getElementById('monument-architecture-title').textContent=({es:'3 detalles arquitectónicos',en:'3 architectural details',it:'3 dettagli architettonici'})[language];
          document.getElementById('monument-curiosity-text').textContent=entry.curiosity[language];
          var list=document.getElementById('monument-architecture-list');list.replaceChildren();
          entry.architecture[language].forEach(function(detail){var li=document.createElement('li');li.textContent=detail;list.appendChild(li);});
        }
        var official=document.getElementById('monument-official-site');
        if(official){var url=officialSites[place[0]]||(window.ArchiSpotterOfficialSites||{})[place[0]];official.hidden=!url;if(url)official.href=url;
          document.getElementById('monument-official-label').textContent=({es:'Sitio oficial / información institucional',en:'Official site / institutional information',it:'Sito ufficiale / informazioni istituzionali'})[language];}
        if(window.ArchiSpotterSplendor)window.ArchiSpotterSplendor.update(place[0]);
        if(window.ArchiSpotterPracticalView)window.ArchiSpotterPracticalView.update(place[0]);
        if(window.DimmiHighlights)window.DimmiHighlights.update(place[0]);
        updateMonumentActions();
        if(!ready&&!detailsFailed)A.load(city[0]).then(function(ok){
          if(!ok)detailsFailed=true;
          if(selectedMonument===place&&selectedMonumentCity===city)renderMonument();
        });
      }
      document.getElementById('monument-back').addEventListener('click',function(){
        stopNarration();
        document.getElementById('monument-detail').hidden=true;
        if(document.getElementById('monument-back').getAttribute('data-direct-country')==='true'){
          document.getElementById('city-detail').hidden=true;
          document.getElementById('country-detail').hidden=false;
        }else{
          document.getElementById('country-detail').hidden=true;
          document.getElementById('city-detail').hidden=false;
        }
        document.querySelector('.app-content').scrollTop=0;
      });
    return {openMonument:openMonument,renderMonument:renderMonument,current:function(){return selectedMonument?{place:selectedMonument,city:selectedMonumentCity}:null;}};
  }
  return {init:init};
})();
