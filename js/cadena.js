/* Forçats - cadena de passos i calendari de sons
   Logica pura, sense DOM: funciona al navegador (global Cadena) i a Node. */

var Cadena = (function () {
  'use strict';

  var PASSOS_FIXOS = [
    { id: 'stop', nom: 'Stop', durada: 120, text: 'Aigua, agitant. Mínim 3 canvis d\'aigua.' },
    { id: 'fixat', nom: 'Fixat', durada: 300, text: 'Fixador, agitant.' },
    { id: 'rentat', nom: 'Rentat final', durada: 300, text: 'Aigua corrent.' },
    { id: 'humectant', nom: 'Humectant', durada: 50, text: 'Humectant.' },
    { id: 'assecat', nom: 'Assecat', durada: 1200, text: 'Mínim 20 minuts.' }
  ];

  function passos(fitxa) {
    var llista = [{ id: 'revelat', nom: 'Revelat', durada: fitxa.temps, text: 'Revelador, agitant.' }];
    var i;
    for (i = 0; i < PASSOS_FIXOS.length; i++) {
      llista.push({
        id: PASSOS_FIXOS[i].id,
        nom: PASSOS_FIXOS[i].nom,
        durada: PASSOS_FIXOS[i].durada,
        text: PASSOS_FIXOS[i].text
      });
    }
    return llista;
  }

  /* so('revelat', s, durada): s = segon transcorregut (enter).
     Retorna 'tic', 'previ', 'fi' o null. */
  function so(idPas, s, durada) {
    if (s >= durada) { return 'fi'; }
    if (idPas !== 'revelat') { return null; }
    if (s < 60) { return 'tic'; }
    var m = s % 60;
    if (m < 10) { return 'tic'; }
    if (m === 55 && s + 5 < durada) { return 'previ'; }
    return null;
  }

  return { passos: passos, so: so };
}());

if (typeof module !== 'undefined') { module.exports = Cadena; }
