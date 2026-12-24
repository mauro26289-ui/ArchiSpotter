/* Navigation module: initialized explicitly by app.js after DOM and data load. */
window.ArchiSpotterNavigation = (function () {
  var currentTab='explore', settingsReturn=null;
  function closeSettings(){if(currentTab!=='settings')return;var saved=settingsReturn||{tab:'explore',top:0};showTab(saved.tab,true);}
  function showTab(tab,restore) {
    var sc=document.querySelector('.app-content');
    if(tab==='settings'&&currentTab!=='settings')settingsReturn={tab:currentTab,top:sc.scrollTop};
    var top=restore&&settingsReturn?settingsReturn.top:0;
    if(tab!=='settings')settingsReturn=null;
    currentTab=tab;
    document.querySelectorAll('[data-tab]').forEach(function (button) { button.setAttribute('aria-selected', String(button.getAttribute('data-tab') === (tab==='travel'?'explore':tab))); });
    document.querySelectorAll('.app-view').forEach(function (view) { view.hidden = view.id !== 'view-' + tab; });
    sc.scrollTop = top;
    if(restore)requestAnimationFrame(function(){if(currentTab===tab)sc.scrollTop=top;});
    document.dispatchEvent(new CustomEvent('archispotter:tab',{detail:tab}));
  }
  // Interactive iOS-like edge swipe with a noninteractive preview of the previous screen.
  var gesture=null;
  var settleTimer=null,settlingGesture=null;
  function cancelSettle(){if(settleTimer!==null){clearTimeout(settleTimer);settleTimer=null;}if(settlingGesture){resetPreview(settlingGesture);settlingGesture=null;}}
  function visible(id){var el=document.getElementById(id);return el&&!el.hidden;}
  function resetPreview(g){
    if(!g)return;
    if(g.preview){
      // If the screen changed meanwhile (the browser's own back, as Safari's edge swipe does), the revealed
      // screen is now the real one: keep it shown.
      g.preview.hidden=!(g.panel&&g.panel.hidden);
      g.preview.removeAttribute('style');
      g.preview.removeAttribute('aria-hidden');
    }
    if(g.panel){
      g.panel.style.transform='';
      g.panel.style.transition='';
      g.panel.style.position='';
      g.panel.style.zIndex='';
      g.panel.style.background='';
      g.panel.style.boxShadow='';
      g.panel.style.willChange='';
      g.panel.style.minHeight='';
    }
  }
  function onTouchStart(e){
    cancelSettle();
    if(gesture){resetPreview(gesture);gesture=null;}
    if(e.touches.length!==1||!document.body.classList.contains('is-in-app'))return;
    if(e.touches[0].clientX>32)return;
    if(e.target.closest('#photo-viewer, #splendor-view, input, textarea, select, [contenteditable="true"]'))return;
    var special=currentTab==='settings'?document.getElementById('view-settings'):currentTab==='travel'&&window.ArchiSpotterTravel&&window.ArchiSpotterTravel.canBack()?document.querySelector('#travel-preview .food-guide, #travel-preview .routes-guide'):null;
    if(special){gesture={x:e.touches[0].clientX,y:e.touches[0].clientY,dx:0,started:false,panel:special,scroll:document.querySelector('.app-content'),action:currentTab==='settings'?(visible('settings-page')?function(){document.getElementById('settings-page-back').click();}:closeSettings):window.ArchiSpotterTravel.back};return;}
    if(currentTab==='travel'){gesture={x:e.touches[0].clientX,y:e.touches[0].clientY,dx:0,started:false,panel:document.getElementById('view-travel'),scroll:document.querySelector('.app-content'),action:function(){document.getElementById('travel-preview-close').click();}};return;}
    if(!visible('view-explore'))return;
    var panel=visible('monument-detail')?document.getElementById('monument-detail'):
      visible('city-detail')?document.getElementById('city-detail'):
      visible('country-detail')?document.getElementById('country-detail'):null;
    if(!panel)return;
    var previous=document.getElementById(panel.id==='monument-detail'?
      (document.getElementById('monument-back').getAttribute('data-direct-country')==='true'?'country-detail':'city-detail'):
      panel.id==='city-detail'?'country-detail':'country-overview');
    gesture={x:e.touches[0].clientX,y:e.touches[0].clientY,dx:0,started:false,
      panel:panel,previous:previous,scroll:document.querySelector('.app-content')};
  }
  function onTouchMove(e){
    var g=gesture;
    if(!g||e.touches.length!==1)return;
    var dx=e.touches[0].clientX-g.x,dy=e.touches[0].clientY-g.y;
    if(!g.started){
      if(dx<10||Math.abs(dx)<Math.abs(dy)*1.25)return;
      g.started=true;
      // Reveal the real previous view instead of cloning the DOM.
      // Cloning duplicated images, IDs and layout, producing the broken layered view.
      if(g.action){g.panel.style.willChange='transform';}else{
      var preview=g.previous;
      preview.hidden=false;
      preview.setAttribute('aria-hidden','true');
      preview.style.setProperty('display','block','important');
      preview.style.position='absolute';
      preview.style.left='0';
      preview.style.top=g.scroll.scrollTop+'px';
      preview.style.width='100%';
      preview.style.height=g.scroll.clientHeight+'px';
      preview.style.overflow='hidden';
      preview.style.pointerEvents='none';
      preview.style.zIndex='0';
      preview.style.opacity='.88';
      preview.style.transform='translate3d(-20px,0,0)';
      g.preview=preview;
      g.panel.style.position='relative';
      g.panel.style.zIndex='1';
      g.panel.style.background='var(--paper)';
      g.panel.style.boxShadow='-10px 0 24px rgba(0,0,0,.24)';
      g.panel.style.willChange='transform';
      g.panel.style.minHeight='100%';
      }
    }
    g.dx=Math.max(0,Math.min(dx,g.scroll.clientWidth));
    g.panel.style.transform='translate3d('+g.dx+'px,0,0)';
    if(g.preview)g.preview.style.transform='translate3d('+(-20+20*g.dx/Math.max(1,g.scroll.clientWidth))+'px,0,0)';
    if(g.preview)g.preview.style.opacity=String(.88+.12*g.dx/Math.max(1,g.scroll.clientWidth));
  }
  function onTouchEnd(e){
    var g=gesture;gesture=null;
    if(!g)return;
    if(!g.started){resetPreview(g);return;}
    var commit=g.dx>Math.min(115,g.scroll.clientWidth*.32);
    g.panel.style.transition='transform 180ms ease-out';
    g.panel.style.transform='translate3d('+(commit?g.scroll.clientWidth:0)+'px,0,0)';
    var finish=function(){
      resetPreview(g);
      if(commit&&g.action){g.action();return;}
      if(commit){
        var back=g.panel.id==='monument-detail'?'monument-back':
          g.panel.id==='city-detail'?'city-back':'country-back';
        document.getElementById(back).click();
      }
    };
    settlingGesture=g;
    settleTimer=setTimeout(function(){settleTimer=null;settlingGesture=null;finish();},190);
  }
  function onTouchCancel(){cancelSettle();if(gesture){resetPreview(gesture);gesture=null;}}

  /* System back (Android back button or gesture, browser back) and scroll memory.
     The app tells the browser each time it goes one screen deeper (history.pushState) and goes back
     one screen when the system asks (popstate), so the Android back button follows the app instead
     of closing it. Going back also returns to where the previous screen was scrolled. */
  function shown(id){var el=document.getElementById(id);return !!(el&&!el.hidden);}
  function screen(){
    var key,depth;
    if(currentTab==='explore'){
      if(shown('monument-detail')){key='monument:'+(document.getElementById('monument-name').textContent||'');depth=document.getElementById('monument-back').getAttribute('data-direct-country')==='true'?2:3;}
      else if(shown('city-detail')){key='city:'+(document.getElementById('city-detail-name').textContent||'');depth=2;}
      else if(shown('country-detail')){key='country:'+document.getElementById('country-detail').getAttribute('data-selected');depth=1;}
      else{key='home';depth=0;}
    }else if(currentTab==='travel'){
      var level=window.ArchiSpotterTravel&&window.ArchiSpotterTravel.level?window.ArchiSpotterTravel.level():0;
      key='travel:'+(window.ArchiSpotterTravel&&window.ArchiSpotterTravel.active?window.ArchiSpotterTravel.active():'')+':'+level;depth=1+level;
    }else{key=currentTab;depth=1;if(currentTab==='settings'&&shown('settings-page')){key+=':page';depth=2;}}
    if(shown('splendor-view')){key+='+splendor';depth++;}
    if(window.ArchiSpotterSplendor&&window.ArchiSpotterSplendor.isFull&&window.ArchiSpotterSplendor.isFull()){key+='+full';depth++;}
    if(shown('photo-viewer')){key+='+photo';depth++;}
    return {key:key,depth:depth};
  }
  function back(){
    if(shown('photo-viewer')){document.getElementById('photo-viewer-close').click();return true;}
    if(shown('splendor-view')){if(window.ArchiSpotterSplendor.isFull())window.ArchiSpotterSplendor.exitFull();else window.ArchiSpotterSplendor.close();return true;}
    if(currentTab==='settings'&&shown('settings-page')){document.getElementById('settings-page-back').click();return true;}
    if(currentTab==='settings'){closeSettings();return true;}
    if(currentTab==='travel'){
      if(window.ArchiSpotterTravel&&window.ArchiSpotterTravel.canBack())window.ArchiSpotterTravel.back();
      else document.getElementById('travel-preview-close').click();
      return true;
    }
    if(currentTab!=='explore'){showTab('explore');return true;}
    var button=shown('monument-detail')?'monument-back':shown('city-detail')?'city-back':shown('country-detail')?'country-back':null;
    if(!button)return false;
    document.getElementById(button).click();return true;
  }
  /* Safety net: Explorar always shows one of its screens. */
  function repair(){
    if(currentTab!=='explore')return;
    if(['country-overview','country-detail','city-detail','monument-detail'].some(shown))return;
    document.getElementById('country-overview').hidden=false;
  }
  var historyDepth=0,ignoredPops=0,goPending=null,lastKey='home',lastDepth=0,scrollBefore=0,scrolls={},syncTimer=null;
  function scroller(){return document.querySelector('.app-content');}
  function travelBackLabel(){
    var b=document.getElementById('travel-preview-close');if(!b)return;
    var level=window.ArchiSpotterTravel&&window.ArchiSpotterTravel.level&&currentTab==='travel'?window.ArchiSpotterTravel.level():0;
    var routes=window.ArchiSpotterTravel&&window.ArchiSpotterTravel.active()==='history';
    var words={es:['Volver al inicio','Volver a países','Volver a ciudades','Volver a las rutas'],en:['Back to home','Back to countries','Back to cities','Back to routes'],it:['Torna alla home','Torna ai paesi','Torna alle città','Torna agli itinerari']}[document.documentElement.lang]||null;
    var lang=document.documentElement.lang,ret=!routes&&window.ArchiSpotterFood&&window.ArchiSpotterFood.returnLabel?window.ArchiSpotterFood.returnLabel(lang):'';
    if(ret){b.textContent='← '+ret;return;}
    if(words)b.textContent='← '+words[routes&&level?3:level];
  }
  function sync(){
    syncTimer=null;
    if(!document.body.classList.contains('is-in-app'))return;
    repair();
    /* history.go() is asynchronous: until its popstate arrives no other entry is added or removed, or quick
       taps could send the browser back past the first screen (out of the app). */
    if(goPending)return;
    var s=screen(),sc=scroller();
    if(s.depth>historyDepth){while(historyDepth<s.depth){historyDepth++;history.pushState({archispotter:historyDepth},'');}}
    else if(s.depth<historyDepth){go(s.depth-historyDepth);historyDepth=s.depth;}
    if(s.key!==lastKey){
      if(s.depth>lastDepth)scrolls[lastKey]=scrollBefore;
      else if(s.depth<lastDepth&&scrolls[s.key]!=null){
        var top=scrolls[s.key];
        sc.scrollTop=top;requestAnimationFrame(function(){sc.scrollTop=top;});
      }
      if(s.depth<=lastDepth)Object.keys(scrolls).forEach(function(k){if(k===lastKey)delete scrolls[k];});
      lastKey=s.key;lastDepth=s.depth;
    }
    travelBackLabel();
  }
  function go(delta){
    ignoredPops++;
    goPending=setTimeout(function(){goPending=null;ignoredPops=0;later();},600);  // in case the popstate never comes
    history.go(delta);
  }
  function later(){if(syncTimer===null)syncTimer=setTimeout(sync,0);}
  function remember(){var sc=scroller();if(sc&&syncTimer===null)scrollBefore=sc.scrollTop;}
  function onPop(e){
    /* Safari's edge swipe goes back on its own while the page follows the same touches: the browser's
       back wins and the page's gesture is dropped, so the two never go back twice or hide every screen. */
    var g=gesture||settlingGesture;
    if(g){gesture=null;settlingGesture=null;if(settleTimer!==null){clearTimeout(settleTimer);settleTimer=null;}resetPreview(g);}
    if(ignoredPops){ignoredPops--;if(!ignoredPops&&goPending){clearTimeout(goPending);goPending=null;later();}return;}
    var depth=(e.state&&e.state.archispotter)||0;
    if(depth>historyDepth){go(historyDepth-depth);return;}  // browser forward: stay
    historyDepth=depth;
    remember();
    back();
    later();
  }
  var initialized=false;
  function init() {
    if(initialized)return;
    initialized=true;
    document.addEventListener('touchstart',onTouchStart,{passive:true});
    document.addEventListener('touchmove',onTouchMove,{passive:true});
    document.addEventListener('touchend',onTouchEnd,{passive:true});
    document.addEventListener('touchcancel',onTouchCancel,{passive:true});
    document.addEventListener('visibilitychange',function(){if(document.hidden)onTouchCancel();});
    document.getElementById('settings-close').addEventListener('click',closeSettings);
    // A tab keeps where it was; tapping the tab you are already on goes back to its start.
    document.querySelectorAll('[data-tab]').forEach(function (button) { button.addEventListener('click', function () {
      var tab=button.getAttribute('data-tab'),travel=currentTab==='travel';
      if(travel&&window.ArchiSpotterTravel)window.ArchiSpotterTravel.close();
      if(tab==='explore'&&(currentTab==='explore'||travel)){['country-detail','city-detail','monument-detail'].forEach(function(id){document.getElementById(id).hidden=true;});document.getElementById('country-overview').hidden=false;}
      showTab(tab);
    }); });
    history.replaceState({archispotter:0},'');
    ['click','keydown','touchstart'].forEach(function(type){document.addEventListener(type,remember,true);document.addEventListener(type,later);});
    document.addEventListener('archispotter:tab',later);
    window.addEventListener('popstate',onPop);
  }
  return { showTab: showTab, init: init, back: back, sync: sync };
})();
