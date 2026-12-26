/* Cover photo of a city: the photo saved in the app (its "cover" in content/, with its credit),
   else its Unsplash list photo, else the first photo of one of its monuments. */
window.ArchiSpotterCityCover = function (city, width) {
  var saved = (window.ArchiSpotterCityCovers || {})[city[0]];
  if (saved) return { url: saved.url, artist: saved.artist, license: saved.license, source: saved.source };
  if (city[3]) return { url: 'https://images.unsplash.com/' + city[3] + '?auto=format&fit=crop&w=' + (width || 1100) + '&q=80' };
  var photos = window.ArchiSpotterPhotos;
  var first = photos && (city[4] || []).map(function (place) { return photos.getImages(place)[0]; }).filter(Boolean)[0];
  return { url: first || '' };
};

/* Country card photos saved in the app ("cover" of the country in content/countries.json): they replace the photo written in
   index.html, on the card and on the country page that copies it. */
(function () {
  var covers = window.ArchiSpotterCountryCovers || {};
  Object.keys(covers).forEach(function (code) {
    var img = document.querySelector('.countries-grid [data-country="' + code + '"] img');
    if (img && covers[code].url) window.DimmiThumbs.set(img, covers[code].url);
  });
})();
