/* Forçats - magatzem local (IndexedDB)
   Nomes navegador. Mateixa interficie que el magatzem en memoria de les proves:
   totes(), desa(f), fusiona(llista), meta(clau[, valor]). */

var Magatzem = (function () {
  'use strict';

  var NOM_BD = 'forcats';

  function peticio(req) {
    return new Promise(function (resolt, rebutja) {
      req.onsuccess = function () { resolt(req.result); };
      req.onerror = function () { rebutja(req.error); };
    });
  }

  function acabada(tx) {
    return new Promise(function (resolt, rebutja) {
      tx.oncomplete = function () { resolt(); };
      tx.onerror = function () { rebutja(tx.error); };
      tx.onabort = function () { rebutja(tx.error); };
    });
  }

  function obre() {
    return new Promise(function (resolt, rebutja) {
      var req = indexedDB.open(NOM_BD, 1);
      req.onupgradeneeded = function () {
        var bd = req.result;
        bd.createObjectStore('fitxes', { keyPath: 'id' });
        bd.createObjectStore('meta', { keyPath: 'clau' });
      };
      req.onerror = function () { rebutja(req.error); };
      req.onsuccess = function () {
        var bd = req.result;
        resolt({
          totes: function () {
            return peticio(bd.transaction('fitxes').objectStore('fitxes').getAll());
          },
          desa: function (fitxa) {
            var tx = bd.transaction('fitxes', 'readwrite');
            tx.objectStore('fitxes').put(fitxa);
            return acabada(tx);
          },
          /* Fusiona dins d'una sola transaccio: una fitxa entrant nomes en substitueix
             una de guardada si es igual o mes recent; mai s'esborra res. */
          fusiona: function (llista) {
            var tx = bd.transaction('fitxes', 'readwrite');
            var magatzem = tx.objectStore('fitxes');
            llista.forEach(function (entrant) {
              var lectura = magatzem.get(entrant.id);
              lectura.onsuccess = function () {
                var guardada = lectura.result;
                if (!guardada || entrant.updatedAt >= guardada.updatedAt) { magatzem.put(entrant); }
              };
            });
            return acabada(tx);
          },
          meta: function (clau, valor) {
            if (arguments.length > 1) {
              var tx = bd.transaction('meta', 'readwrite');
              tx.objectStore('meta').put({ clau: clau, valor: valor });
              return acabada(tx);
            }
            return peticio(bd.transaction('meta').objectStore('meta').get(clau)).then(function (r) {
              return r ? r.valor : null;
            });
          }
        });
      };
    });
  }

  return { obre: obre };
}());
