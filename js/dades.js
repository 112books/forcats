/* Forçats - model de fitxa i fusio
   Logica pura, sense DOM: funciona al navegador (global Dades) i a Node. */

var Dades = (function () {
  'use strict';

  var REVELADORS = [
    { nom: 'Rodinal', dilucions: ['1+25', '1+50', '1+100'] },
    { nom: 'HC-110', dilucions: ['A', 'B'] },
    { nom: '510pyro', dilucions: ['1+100'] }
  ];

  function nouId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function novaFitxa(parcial) {
    var p = parcial || {};
    /* L'ISO nominal es el de la caixa de la pel·licula. Fins al 2026-12-27 el
       camp es deia isoDisparar: es llegeix tambe per no perdre les fitxes velles. */
    var iso = p.isoNominal;
    if (iso === undefined || iso === null || iso === '') { iso = p.isoDisparar; }
    if (iso === undefined || iso === '') { iso = null; }
    /* Per defecte es revala a l'ISO nominal (sense forcar). */
    var isoRevelar = p.isoRevelar;
    if ((isoRevelar === undefined || isoRevelar === null || isoRevelar === '') &&
        typeof iso === 'number') {
      isoRevelar = iso;
    }
    if (isoRevelar === undefined || isoRevelar === '') { isoRevelar = null; }
    return {
      id: p.id || nouId(),
      format: p.format || '35',
      marca: p.marca || '',
      model: p.model || '',
      revelador: p.revelador || '',
      dilucio: p.dilucio || '',
      isoNominal: iso === undefined ? null : iso,
      isoRevelar: isoRevelar,
      temps: p.temps || 0,
      temperatura: p.temperatura === undefined ? null : p.temperatura,
      agitacio: p.agitacio || '',
      notes: p.notes || '',
      estat: p.estat || 'pendent',
      comentaris: Array.isArray(p.comentaris) ? p.comentaris : [],
      updatedAt: typeof p.updatedAt === 'number' ? p.updatedAt : Date.now(),
      deletedAt: p.deletedAt === undefined ? null : p.deletedAt
    };
  }

  function valida(fitxa) {
    var errors = [];
    if (!fitxa.marca) { errors.push('Falta la marca de la pel·lícula.'); }
    if (!fitxa.revelador) { errors.push('Falta el revelador.'); }
    if (!(fitxa.temps > 0)) { errors.push('El temps de revelat ha de ser més gran que zero.'); }
    return errors;
  }

  function copiaComentari(c) {
    return { id: c.id, data: c.data, text: c.text, deletedAt: c.deletedAt === undefined ? null : c.deletedAt };
  }

  function copia(fitxa) {
    var o = {};
    var k;
    for (k in fitxa) { if (fitxa.hasOwnProperty(k)) { o[k] = fitxa[k]; } }
    o.comentaris = (fitxa.comentaris || []).map(copiaComentari);
    return o;
  }

  /* Unio de dues llistes de comentaris per id. Un comentari esborrat en
     qualsevol banda queda esborrat. Ordenats pel moment en que es van escriure. */
  function uneixComentaris(a, b) {
    var per = {};
    var ordre = [];
    [a || [], b || []].forEach(function (llista) {
      llista.forEach(function (c) {
        if (!per.hasOwnProperty(c.id)) {
          per[c.id] = copiaComentari(c);
          ordre.push(c.id);
        } else if (c.deletedAt && (!per[c.id].deletedAt || c.deletedAt > per[c.id].deletedAt)) {
          per[c.id].deletedAt = c.deletedAt;
        }
      });
    });
    return ordre.map(function (id) { return per[id]; })
      .sort(function (x, y) { return x.data - y.data; });
  }

  /* Per a cada id guanya la fitxa amb updatedAt mes gran; en empat, la de b. */
  function fusiona(a, b) {
    var per = {};
    var ordre = [];
    var i, x;
    function afegeix(llista) {
      for (i = 0; i < llista.length; i++) {
        x = llista[i];
        if (!per.hasOwnProperty(x.id)) {
          per[x.id] = x;
          ordre.push(x.id);
        } else {
          var unio = uneixComentaris(per[x.id].comentaris, x.comentaris);
          if (x.updatedAt >= per[x.id].updatedAt) { per[x.id] = x; }
          per[x.id] = copia(per[x.id]);
          per[x.id].comentaris = unio;
        }
      }
    }
    afegeix(a);
    afegeix(b);
    return ordre.map(function (id) { return copia(per[id]); });
  }

  /* ---------- Passos forcats ---------- */

  /* log2(ISO a revelar / ISO nominal), arrodonit a tercs de pas. L'ISO nominal
     es el de la pel·licula (la caixa): un revelat a 1600 d'una pel·licula de
     400 es forcat +2, tambe si s'ha disparat a un altre ISO.
     Positiu = forcat (push), negatiu = estirat (pull), null si falten dades. */
  function passosForcats(isoNominal, isoRevelar) {
    if (!(isoNominal > 0) || !(isoRevelar > 0)) { return null; }
    var tercs = Math.round(Math.log(isoRevelar / isoNominal) / Math.LN2 * 3);
    return tercs === 0 ? 0 : tercs / 3;
  }

  /* 1 -> "1", 5/3 -> "1⅔", 1/3 -> "⅓" */
  function fraccio(x) {
    var tercs = Math.round(x * 3);
    var enter = Math.floor(tercs / 3);
    var resta = tercs % 3;
    var simbol = resta === 1 ? '⅓' : (resta === 2 ? '⅔' : '');
    if (!simbol) { return String(enter); }
    return (enter ? String(enter) : '') + simbol;
  }

  function textPassos(n) {
    if (n === 0) { return '0'; }
    return (n > 0 ? '+' : '−') + fraccio(Math.abs(n));
  }

  function etiquetaForcat(n) {
    if (n === null || n === undefined) { return ''; }
    if (n === 0) { return 'Sense forçar'; }
    var unitat = Math.abs(n) <= 1 ? 'pas' : 'passos';
    return (n > 0 ? 'Forçat ' : 'Estirat ') + textPassos(n) + ' ' + unitat;
  }

  /* ---------- Comentaris (resultats obtinguts) ---------- */

  function nouComentari(text, ara) {
    return { id: nouId(), data: ara === undefined ? Date.now() : ara, text: text, deletedAt: null };
  }

  /* Retorna una fitxa nova amb el comentari afegit. Un text en blanc no afegeix res. */
  function afegeixComentari(fitxa, text, ara) {
    var t = (text || '').trim();
    if (!t) { return fitxa; }
    var moment = ara === undefined ? Date.now() : ara;
    var g = copia(fitxa);
    g.comentaris.push(nouComentari(t, moment));
    g.updatedAt = moment;
    return g;
  }

  function esborraComentari(fitxa, id, ara) {
    var moment = ara === undefined ? Date.now() : ara;
    var g = copia(fitxa);
    g.comentaris.forEach(function (c) { if (c.id === id) { c.deletedAt = moment; } });
    g.updatedAt = moment;
    return g;
  }

  function comentarisVius(fitxa) {
    return (fitxa.comentaris || []).filter(function (c) { return !c.deletedAt; })
      .sort(function (x, y) { return y.data - x.data; });
  }

  /* Reveladors i dilucions per suggerir: els de serie mes tots els que l'usuari
     ja ha fet servir en fitxes no esborrades. Els noms es comparen sense mirar
     majuscules; es conserva la forma del primer que es va veure. */
  function reveladors(fitxes) {
    var llista = REVELADORS.map(function (r) { return { nom: r.nom, dilucions: r.dilucions.slice() }; });
    function troba(nom) {
      var i;
      for (i = 0; i < llista.length; i++) {
        if (llista[i].nom.toLowerCase() === nom.toLowerCase()) { return llista[i]; }
      }
      return null;
    }
    fitxes.forEach(function (f) {
      var nom = (f.revelador || '').trim();
      if (f.deletedAt || !nom) { return; }
      var r = troba(nom);
      if (!r) { r = { nom: nom, dilucions: [] }; llista.push(r); }
      var d = (f.dilucio || '').trim();
      if (d && r.dilucions.map(function (x) { return x.toLowerCase(); }).indexOf(d.toLowerCase()) === -1) {
        r.dilucions.push(d);
      }
    });
    return llista;
  }

  return { REVELADORS: REVELADORS, novaFitxa: novaFitxa, valida: valida, fusiona: fusiona, reveladors: reveladors,
    afegeixComentari: afegeixComentari, esborraComentari: esborraComentari, comentarisVius: comentarisVius,
    passosForcats: passosForcats, textPassos: textPassos, etiquetaForcat: etiquetaForcat };
}());

if (typeof module !== 'undefined') { module.exports = Dades; }
