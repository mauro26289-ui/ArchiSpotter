/* Resolve monument-specific thumbnails from Wikipedia's public page-image API. */
window.ArchiSpotterPhotos=(function(){
var titles=(window.ArchiSpotterContentTables||{}).photoTitles||{};
function getImages(place){var pair=window.ArchiSpotterPhotoPairs&&window.ArchiSpotterPhotoPairs[place[0]];return Array.isArray(pair)&&pair.length?pair.map(function(photo){return photo.url;}).filter(Boolean):[];}
var cache=Object.create(null);
var pending=Object.create(null);
var activeRequests=new WeakMap();
function apply(img,place,width){
 var title=titles[place[0]];if(!img)return;
 var selected=getImages(place);
 if(selected.length){activeRequests.set(img,{curated:true});img.src=selected[0];return;}
 var request={title:title};activeRequests.set(img,request);
 if(!title)return;
 var original=img.getAttribute('src')||'';
 var size=Math.max(width||500,500);
 var key=title+'|'+size;
 if(cache[key]){img.src=cache[key];return;}
 if(!pending[key]){
  var url='https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&format=json&redirects=1&origin=*&pithumbsize='+size+'&titles='+encodeURIComponent(title);
  pending[key]=fetch(url).then(function(r){if(!r.ok)throw Error('photo');return r.json();}).then(function(json){
   var pages=json.query&&json.query.pages;var page=pages&&Object.values(pages)[0];
   if(!page||!page.thumbnail||!page.thumbnail.source)throw Error('no thumbnail');
   cache[key]=page.thumbnail.source;
   return cache[key];
  }).finally(function(){delete pending[key];});
 }
 pending[key].then(function(source){
  if(img.isConnected&&activeRequests.get(img)===request)img.src=source;
 }).catch(function(){
  if(img.isConnected&&activeRequests.get(img)===request&&!img.getAttribute('src')&&original)img.src=original;
 });
}
return {apply:apply,getImages:getImages};
})();
