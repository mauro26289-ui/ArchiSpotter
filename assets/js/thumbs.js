/* Card-size photos. Cards show a photo about 110-180 px wide; the app's photos are 1200-1400 px wide. Each local
   photo has a copy 480 px wide in assets/thumbs/ with the same path (scripts/make-thumbs.py). Cards ask for the
   copy and keep the full photo in data-full: if the copy is missing the full photo is loaded instead, and the photo
   viewer and the country page take the full photo from data-full. */
window.DimmiThumbs = (function () {
  var local = /^((?:\.\/|\/)?assets\/)((?:images\/(?:countries|cities|monuments|food|splendor|highlights)|photos\/pexels)\/[^?#]+)\.(?:webp|jpe?g|png)(\?[^#]*)?$/i;
  function url(src) { var m = local.exec(src || ''); return m ? m[1] + 'thumbs/' + m[2] + '.webp' + (m[3] || '') : src; }
  function set(img, src) {
    var small = url(src);
    if (small !== src) {
      img.setAttribute('data-full', src);
      /* Registered before any onerror of the caller, so a missing copy falls back to the full photo instead of
         removing the image. */
      img.addEventListener('error', function fallback(e) {
        img.removeEventListener('error', fallback);
        if (img.getAttribute('src') === small) { e.stopImmediatePropagation(); img.src = src; }
      });
    } else img.removeAttribute('data-full');
    img.src = small;
    return img;
  }
  function full(img) { return (img && (img.getAttribute('data-full') || img.currentSrc || img.src)) || ''; }
  return { url: url, set: set, full: full };
})();
