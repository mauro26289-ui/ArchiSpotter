/* Registers the service worker (sw.js) so the app opens without internet. It is checked for a new
   version each time the app opens. */
(function () {
  if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('./sw.js', {updateViaCache: 'none'}).then(function (registration) {
      registration.update().catch(function () {});
    }).catch(function () {});
  });
})();
