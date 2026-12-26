    (function () {
      var splash = document.getElementById('splash');
      var auth = document.getElementById('auth');
      var home = document.getElementById('home');
      function showScreen(screen) {
        [splash, auth, home].forEach(function (el) { el.classList.toggle('is-active', el === screen); });
        document.body.classList.toggle('is-in-app', screen === home);
        document.documentElement.classList.toggle('is-in-app', screen === home);
      }
      var strings = window.ArchiSpotterData.strings;
      function currentLang() {
        try { var l = localStorage.getItem('archispotter_language'); return strings[l] ? l : 'es'; } catch (_) { return 'es'; }
      }
      function applyLanguage() {
        var lang = currentLang(), words = strings[lang];
        document.documentElement.lang = lang;
        if(window.ArchiSpotterMap&&window.ArchiSpotterMap.applyLanguage)window.ArchiSpotterMap.applyLanguage();
        document.querySelectorAll('#home [data-i18n]').forEach(function (el) {
          el.textContent = words[el.getAttribute('data-i18n')] || '';
        });
        document.querySelectorAll('[data-lang]').forEach(function (el) { el.setAttribute('aria-pressed', String(el.getAttribute('data-lang') === lang)); });
        var user = sessionUser();
        if (user) document.getElementById('welcome-user').textContent = words.welcome + user;
        updateCountryNames();
        renderCountryCities();
        renderMonument();
      }
      var monumentModule = window.ArchiSpotterMonuments.init(currentLang,strings);
      var openMonument = monumentModule.openMonument;
      if(window.ArchiSpotterMap)window.ArchiSpotterMap.openMonument=function(place,city,country){
        var countryButton=document.querySelector('[data-country="'+country+'"]');
        if(!countryButton)return;
        countryButton.click();
        exploreModule.openCity(city);
        window.ArchiSpotterNavigation.showTab('explore');
        openMonument(place,city);
      };
      /* Open a city page in Explorar from another section (the food guide links here). */
      window.ArchiSpotterExplore.openCityPage=function(country,city){
        var countryButton=document.querySelector('.countries-grid [data-country="'+country+'"]')||document.querySelector('[data-country="'+country+'"]');
        if(!countryButton)return;
        if(window.ArchiSpotterTravel)window.ArchiSpotterTravel.close();
        window.ArchiSpotterNavigation.showTab('explore');
        countryButton.click();
        exploreModule.openCity(city);
      };
      var renderMonument = monumentModule.renderMonument;
      var exploreModule = window.ArchiSpotterExplore.init(currentLang,strings,openMonument);
      window.ArchiSpotterExplore.currentCity=exploreModule.currentCity;
      window.ArchiSpotterMonuments.current=monumentModule.current;
      var renderCountryCities = exploreModule.renderCountryCities;
      var updateCountryNames = exploreModule.updateCountryNames;
      var showTab = window.ArchiSpotterNavigation.showTab;
      window.ArchiSpotterNavigation.init();
      document.querySelectorAll('[data-lang]').forEach(function (button) { button.addEventListener('click', function () {
        try { localStorage.setItem('archispotter_language', button.getAttribute('data-lang')); } catch (_) {}
        applyLanguage();
      }); });
      function enter(user) {
        showTab('explore');
        applyLanguage();
        showScreen(home);
      }
      var authModule = window.ArchiSpotterAuth.init(enter,showScreen,auth);
      var sessionUser = authModule.sessionUser;
      // Preview only: reversible login bypass; no storage or credentials changed.
      var previewDirectAccess = true;
      /* The splash stays 2.5 seconds the first time the app is opened, then 0.8 seconds: long enough to see the
         photo, short enough not to make every opening wait. */
      var seen = false;
      try { seen = localStorage.getItem('dimmi_splash_seen') === '1'; localStorage.setItem('dimmi_splash_seen', '1'); } catch (_) {}
      setTimeout(function () {
        var user = sessionUser();
        if (previewDirectAccess || user) enter(user);
        else showScreen(auth);
      }, seen ? 800 : 2500);
    })();
