/* Forçats - service worker: l'app s'obre i funciona sense connexio.
   Estrategia: cache primer i actualitzacio en segon pla (stale-while-revalidate)
   per als fitxers de l'app. Les peticions a altres origens (api.github.com)
   no s'intercepten mai: la sincronitzacio va sempre directa a la xarxa. */

var VERSIO = 'forcats-v10';
var FITXERS = [
  './',
  'index.html',
  'estil.css',
  'manifest.json',
  'js/textos.js',
  'js/cadena.js',
  'js/cronometre.js',
  'js/sons.js',
  'js/vigilancia.js',
  'js/dades.js',
  'js/github.js',
  'js/sync.js',
  'js/magatzem.js',
  'js/enllac.js',
  'js/qr.js',
  'js/app.js',
  'favicon.ico',
  'icones/logo.svg',
  'icones/favicon-32.png',
  'icones/favicon-48.png',
  'icones/icona-180.png',
  'icones/icona-192.png',
  'icones/icona-512.png',
  'icones/icona-maskable-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSIO).then(function (c) { return c.addAll(FITXERS); })
    .then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (noms) {
    return Promise.all(noms.filter(function (n) { return n !== VERSIO; })
      .map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  var url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) { return; }
  e.respondWith(caches.open(VERSIO).then(function (cau) {
    return cau.match(req, { ignoreSearch: true }).then(function (guardat) {
      var xarxa = fetch(req).then(function (res) {
        if (res && res.ok) { cau.put(req, res.clone()); }
        return res;
      }, function () { return guardat; });
      return guardat || xarxa;
    });
  }));
});
