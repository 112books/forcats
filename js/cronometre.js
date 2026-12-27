/* Forçats - cronometre de la cadena de passos
   Logica pura, sense DOM ni temporitzadors: tot es calcula a partir de l'hora
   (fiPas - ara), mai amb un comptador, perque no es desviï i es recuperi sol
   si el navegador passa a segon pla. Funciona al navegador i a Node. */

var Cronometre = (function () {
  'use strict';

  var C = (typeof module !== 'undefined') ? require('./cadena.js') : Cadena;

  function copia(e) {
    return { passos: e.passos, index: e.index, iniciPas: e.iniciPas, fiPas: e.fiPas,
      pausatA: e.pausatA, acabat: e.acabat };
  }

  function nou(passos, ara) {
    return { passos: passos, index: 0, iniciPas: ara, fiPas: ara + passos[0].durada * 1000,
      pausatA: null, acabat: false };
  }

  /* Estat visible a l'instant `ara`. `so` es el so del segon actual (un de sol),
     o null si esta en pausa. */
  function calcula(estat, ara) {
    var pas = estat.passos[estat.index];
    var t = estat.pausatA !== null ? estat.pausatA : ara;
    var segons = Math.min(pas.durada, Math.max(0, Math.floor((t - estat.iniciPas) / 1000)));
    return {
      pas: pas,
      index: estat.index,
      segons: segons,
      restant: Math.max(0, Math.ceil((estat.fiPas - t) / 1000)),
      so: estat.pausatA !== null ? null : C.so(pas.id, segons, pas.durada),
      pausat: estat.pausatA !== null
    };
  }

  /* Passa als passos seguents mentre l'hora ja hagi superat el final del pas actual. */
  function avanca(estat, ara) {
    var e = copia(estat);
    if (e.pausatA !== null) { return e; }
    while (!e.acabat && ara >= e.fiPas) {
      if (e.index + 1 < e.passos.length) {
        e.index += 1;
        e.iniciPas = e.fiPas;
        e.fiPas = e.iniciPas + e.passos[e.index].durada * 1000;
      } else {
        e.acabat = true;
      }
    }
    return e;
  }

  /* L'usuari salta al pas seguent ara mateix. */
  function salta(estat, ara) {
    var e = copia(estat);
    if (e.index + 1 < e.passos.length) {
      e.index += 1;
      e.iniciPas = ara;
      e.fiPas = ara + e.passos[e.index].durada * 1000;
    } else {
      e.acabat = true;
    }
    e.pausatA = null;
    return e;
  }

  function pausa(estat, ara) {
    var e = copia(estat);
    if (e.pausatA === null) { e.pausatA = ara; }
    return e;
  }

  function represa(estat, ara) {
    var e = copia(estat);
    if (e.pausatA !== null) {
      var perdut = ara - e.pausatA;
      e.iniciPas += perdut;
      e.fiPas += perdut;
      e.pausatA = null;
    }
    return e;
  }

  return { nou: nou, calcula: calcula, avanca: avanca, salta: salta, pausa: pausa, represa: represa };
}());

if (typeof module !== 'undefined') { module.exports = Cronometre; }
