/* Forçats - enllaç de configuració (per al QR)
   Porta propietari, repo i token dins del FRAGMENT de la URL (#cfg=...), que el
   navegador no envia mai a cap servidor. Logica pura: funciona al navegador i a Node. */

var Enllac = (function () {
  'use strict';

  function aBase64Url(text) {
    return btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function deBase64Url(b64) {
    var s = b64.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) { s += '='; }
    return atob(s);
  }

  var NOM = /^[A-Za-z0-9._-]+$/;
  var TOKEN = /^[A-Za-z0-9_]+$/;

  /* base: adreça de l'app sense fragment. Torna la URL completa. */
  function crea(base, cfg) {
    var json = JSON.stringify({ p: cfg.propietari, r: cfg.repo, t: cfg.token });
    return base.split('#')[0] + '#cfg=' + aBase64Url(json);
  }

  /* hash: location.hash. Torna {propietari, repo, token} o null si no es valid. */
  function llegeix(hash) {
    if (typeof hash !== 'string' || hash.indexOf('#cfg=') !== 0) { return null; }
    var dades;
    try { dades = JSON.parse(deBase64Url(hash.slice(5))); } catch (e) { return null; }
    if (!dades || typeof dades !== 'object') { return null; }
    if (typeof dades.p !== 'string' || typeof dades.r !== 'string' || typeof dades.t !== 'string') { return null; }
    if (!NOM.test(dades.p) || !NOM.test(dades.r) || !TOKEN.test(dades.t)) { return null; }
    return { propietari: dades.p, repo: dades.r, token: dades.t };
  }

  return { crea: crea, llegeix: llegeix };
}());

if (typeof module !== 'undefined') { module.exports = Enllac; }
