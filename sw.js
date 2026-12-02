var C='ceas-v13';
self.addEventListener('install',function(e){e.waitUntil(caches.open(C).then(function(c){return c.addAll(['./','./index.html','./manifest.json','./icon.svg','./icon-192.png','./modes.js','./modes.css','./ro.js','./themes.js','./themes.css','./pauze.js','./muzica.js','./craciun.js','./gesturi.js','./gesturi-app.js'])}));self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==C}).map(function(k){return caches.delete(k)}))}));self.clients.claim()});
self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET')return;
  var u=new URL(e.request.url);
  /* doar fișierele aplicației și fonturile; NU radio, vreme etc. */
  var mine=u.origin===self.location.origin,font=/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)||/^(cdn\.jsdelivr\.net\/npm\/@mediapipe|storage\.googleapis\.com\/mediapipe-models)\//.test(u.hostname+u.pathname);
  if(!mine&&!font)return;
  if(e.request.headers.get('range'))return;
  e.respondWith(fetch(e.request).then(function(r){if(r.ok){var cp=r.clone();caches.open(C).then(function(c){c.put(e.request,cp)})}return r}).catch(function(){return caches.match(e.request)}));
});
