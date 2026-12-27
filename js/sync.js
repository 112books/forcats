/* Forçats - sincronitzacio amb el repo privat de GitHub
   Flux: llegeix (condicional) -> fusiona -> desa local -> puja si cal.
   El desat local NOMES fusiona (mai esborra): un desat de l'usuari fet mentre
   la xarxa respon no es perd.
   Funciona al navegador (global Sync) i a Node. Rep el magatzem i el fetch
   per parametre perque es pugui provar sense navegador. */

var Sync = (function () {
  'use strict';

  var D = (typeof module !== 'undefined') ? require('./dades.js') : Dades;
  var G = (typeof module !== 'undefined') ? require('./github.js') : Github;
  var MAX_INTENTS = 3;

  /* Forma canonica: fitxes ordenades per id i claus ordenades, per comparar. */
  function canonic(llista) {
    var ordenada = llista.slice().sort(function (a, b) { return a.id < b.id ? -1 : (a.id > b.id ? 1 : 0); });
    return JSON.stringify(ordenada.map(function (f) {
      var o = {};
      Object.keys(f).sort().forEach(function (k) { o[k] = f[k]; });
      return o;
    }));
  }

  function executa(magatzem, cfg, fetchFn) {
    if (!cfg || !cfg.propietari || !cfg.repo || !cfg.token) {
      return Promise.resolve({ ok: false, motiu: 'sense-config' });
    }

    function intent(n) {
      var locals, remot, sha;
      return magatzem.totes().then(function (l) {
        locals = l;
        return magatzem.meta('etag');
      }).then(function (etag) {
        return G.llegeix(cfg, fetchFn, etag);
      }).then(function (r) {
        if (r.canviat) { return r; }
        return magatzem.meta('remotFitxes').then(function (guardat) {
          if (guardat) { return { canviat: false, fitxes: guardat, sha: null, etag: r.etag }; }
          return G.llegeix(cfg, fetchFn, null);
        });
      }).then(function (r) {
        if (r.canviat) {
          remot = r.fitxes;
          sha = r.sha;
          return magatzem.meta('etag', r.etag).then(function () {
            return magatzem.meta('sha', r.sha);
          }).then(function () {
            return magatzem.meta('remotFitxes', r.fitxes);
          });
        }
        remot = r.fitxes;
        return magatzem.meta('sha').then(function (s) { sha = s; });
      }).then(function () {
        var fusio = D.fusiona(locals, remot);
        return magatzem.fusiona(fusio).then(function () {
          if (canonic(fusio) === canonic(remot)) { return { ok: true }; }
          return G.escriu(cfg, fetchFn, fusio, sha).then(function (w) {
            return magatzem.meta('sha', w.sha).then(function () {
              return magatzem.meta('etag', null);
            }).then(function () {
              return magatzem.meta('remotFitxes', fusio);
            }).then(function () { return { ok: true }; });
          }, function (e) {
            if (e && e.motiu === 'conflicte') {
              if (n + 1 >= MAX_INTENTS) { return { ok: false, motiu: 'conflicte' }; }
              return intent(n + 1);
            }
            return Promise.reject(e);
          });
        });
      });
    }

    return intent(0).then(null, function (e) {
      return { ok: false, motiu: (e && e.motiu) ? e.motiu : 'error' };
    });
  }

  /* Les sincronitzacions s'executen d'una en una: cada crida espera que acabi
     l'anterior (una a l'obertura, una despres de cada desat...). */
  var cua = Promise.resolve();
  function sincronitza(magatzem, cfg, fetchFn) {
    var resultat = cua.then(function () { return executa(magatzem, cfg, fetchFn); });
    cua = resultat.then(null, function () { /* no bloqueja les seguents */ });
    return resultat;
  }

  return { sincronitza: sincronitza };
}());

if (typeof module !== 'undefined') { module.exports = Sync; }
