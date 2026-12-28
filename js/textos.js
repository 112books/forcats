/* Forçats - textos de la interfície en diversos idiomes
   El català és la llengua font: les claus del diccionari són el text català tal
   com surt a la interfície, i el diccionari anglès en dóna la traducció. Així,
   si un text no té traducció es queda en català i no es trenca res.
   Els textos amb {clau} reben valors: Textos.t('Importats {n} revelats.', {n: 3}). */

var Textos = (function () {
  'use strict';

  var CLAU = 'forcats-idioma';
  var IDIOMES = ['ca', 'en'];
  var FONT = 'ca';

  var EN = {
    /* capçalera i esquelet */
    'Connexió': 'Connection',
    'Idioma': 'Language',
    ' — Receptari de fórmules per revelar els nostres rodets de pel·lícula': ' — Recipe book for developing our film rolls',
    'Forçats: quadern de revelats de negatiu amb cronòmetre i sons per a la cambra fosca.': 'Forçats: a black-and-white negative development log with timer and sound for the darkroom.',
    'Canvia a anglès': 'Switch to English',
    'Canvia a català': 'Switch to Catalan',

    /* llista */
    'Cerca': 'Search',
    'Cerca pel·lícula, revelador o ISO': 'Search film, developer or ISO',
    'Nou revelat': 'New development',
    'Connecta GitHub': 'Connect GitHub',
    'Les receptes només són en aquest aparell: si esborres les dades del navegador, es perden. Connecta GitHub per tenir-ne còpia, o fes una còpia amb «Exporta JSON» a Connexió.': 'The recipes only live on this device: if you clear the browser data, they are gone. Connect GitHub to keep a copy, or use «Export JSON» in Connection.',
    'Cap revelat coincideix amb la cerca.': 'No development matches the search.',
    'Encara no hi ha cap revelat. Crea el primer.': 'No developments yet. Create the first one.',
    'provat': 'tested',
    'pendent': 'pending',
    '{n} comentari': '{n} note',
    '{n} comentaris': '{n} notes',

    /* fitxa */
    'Format': 'Format',
    'Placa': 'Sheet film',
    'Marca': 'Brand',
    'Model': 'Model',
    'Revelador': 'Developer',
    "Tria'n un o escriu-ne un de nou": 'Pick one or type a new one',
    'Dilució': 'Dilution',
    'p. ex. 1+50': 'e.g. 1+50',
    'ISO nominal': 'Box ISO',
    'ISO a revelar': 'ISO to develop',
    'Revelat · min': 'Develop · min',
    'Revelat · s': 'Develop · s',
    'Temperatura °C': 'Temperature °C',
    'Estat': 'Status',
    'Pendent': 'Pending',
    'Provat': 'Tested',
    'Agitació': 'Agitation',
    'p. ex. 30 s inicials + 10 s cada minut': 'e.g. 30 s initial + 10 s every minute',
    'Notes': 'Notes',
    'Desa': 'Save',
    'Torna': 'Back',
    'Esborra': 'Delete',
    'Revelar': 'Develop',
    'Segur? Torna a tocar': 'Sure? Tap again',

    /* passos forçats */
    'Sense forçar': 'Box speed',
    'Forçat {n} pas': 'Pushed {n} stop',
    'Forçat {n} passos': 'Pushed {n} stops',
    'Estirat {n} pas': 'Pulled {n} stop',
    'Estirat {n} passos': 'Pulled {n} stops',

    /* comentaris */
    'Resultats i comentaris': 'Results and notes',
    'Resultat: densitat, contrast, gra, què canviaries…': 'Result: density, contrast, grain, what you would change…',
    'Afegeix comentari': 'Add note',

    /* mode revelat */
    'Pausa': 'Pause',
    'Reprèn': 'Resume',
    'Següent pas': 'Next step',
    'Sortir': 'Exit',
    'Revelat acabat': 'Development finished',
    'Pas {i}/{n} · {nom}': 'Step {i}/{n} · {nom}',

    /* passos de la cadena */
    'Revelat': 'Develop',
    'Revelador, agitant.': 'Developer, agitating.',
    'Stop': 'Stop',
    "Aigua, agitant. Mínim 3 canvis d'aigua.": 'Water, agitating. At least 3 changes of water.',
    'Fixat': 'Fix',
    'Fixador, agitant.': 'Fixer, agitating.',
    'Rentat final': 'Final wash',
    'Aigua corrent.': 'Running water.',
    'Humectant': 'Wetting agent',
    'Assecat': 'Drying',
    'Mínim 20 minuts.': 'At least 20 minutes.',

    /* validació */
    'Falta la marca de la pel·lícula.': 'The film brand is missing.',
    'Falta el revelador.': 'The developer is missing.',
    'El temps de revelat ha de ser més gran que zero.': 'The development time must be greater than zero.',

    /* connexió */
    'Opcional. Amb un repo privat de GitHub les receptes es comparteixen entre aparells. Sense connexió, Forçats funciona només en aquest aparell.': 'Optional. With a private GitHub repo the recipes are shared between devices. Without a connection, Forçats works on this device only.',
    'Propietari de GitHub': 'GitHub owner',
    'Repo privat': 'Private repo',
    'Token (només aquest repo, contingut: lectura i escriptura)': 'Token (this repo only, contents: read and write)',
    'Desa i sincronitza': 'Save and sync',
    'Treu la connexió': 'Remove connection',
    'Exporta JSON': 'Export JSON',
    'Importa JSON': 'Import JSON',
    'Mostra el QR per a un altre aparell': 'Show the QR for another device',
    "Aquest QR conté el teu token d'accés: no el comparteixis ni en facis captures. Escaneja'l amb la càmera de l'altre aparell.": 'This QR contains your access token: do not share it or screenshot it. Scan it with the camera on the other device.',
    'Cal propietari, repo i token.': 'Owner, repo and token are required.',
    'El fitxer no és una llista de revelats vàlida.': 'The file is not a valid list of developments.',
    'Importats {n} revelats.': 'Imported {n} developments.',
    'Còpia en un fitxer': 'Copy to a file',
    'Connectar amb GitHub?': 'Connect to GitHub?',
    'Connecta aquest aparell': 'Connect this device',
    'No, cancel·la': 'No, cancel',
    "Aquest enllaç vol connectar aquest aparell amb el repo privat {repo} i substituirà la connexió actual, si n'hi ha. Accepta només si l'has generat tu des d'un altre dels teus aparells.": 'This link wants to connect this device to the private repo {repo} and will replace the current connection, if there is one. Accept only if you generated it yourself from another of your devices.',

    /* sincronització */
    'Sincronitzant…': 'Syncing…',
    'Sincronitzat.': 'Synced.',
    'Sense connexió: es fa servir la còpia local.': 'Offline: using the local copy.',
    'GitHub no accepta el token. Revisa la connexió.': 'GitHub rejected the token. Check the connection.',
    'No trobo el repo, o el token no hi té accés. Revisa propietari, repo i permisos del token.': 'Repository not found, or the token has no access. Check owner, repo and token permissions.',
    'El fitxer forcats.json del repo no és vàlid: no el toco.': 'The forcats.json file in the repo is not valid: leaving it untouched.',
    'Conflicte en pujar els canvis. Torna-ho a provar.': 'Conflict while uploading changes. Try again.',
    'Error inesperat en sincronitzar.': 'Unexpected error while syncing.'
  };

  var diccionaris = { ca: null, en: EN };
  var triat = null;

  function normalitza(codi) {
    var c = String(codi || '').toLowerCase();
    var i;
    for (i = 0; i < IDIOMES.length; i++) {
      if (c.indexOf(IDIOMES[i]) === 0) { return IDIOMES[i]; }
    }
    return null;
  }

  function navegadorIdioma() {
    try { return normalitza(navigator.language || navigator.userLanguage); } catch (e) { return null; }
  }

  function desa(codi) {
    try { window.localStorage.setItem(CLAU, codi); } catch (e) { /* res a fer */ }
  }

  function idioma() {
    var guardat;
    if (triat) { return triat; }
    try { guardat = normalitza(window.localStorage.getItem(CLAU)); } catch (e) { guardat = null; }
    triat = guardat || navegadorIdioma() || FONT;
    return triat;
  }

  function posa(codi) {
    var n = normalitza(codi);
    if (!n) { return idioma(); }
    triat = n;
    desa(n);
    return n;
  }

  function t(text, valors) {
    var dic = diccionaris[idioma()];
    var s = text;
    var k;
    if (dic && typeof text === 'string' && dic.hasOwnProperty(text)) { s = dic[text]; }
    if (valors) {
      for (k in valors) {
        if (valors.hasOwnProperty(k)) { s = s.replace('{' + k + '}', valors[k]); }
      }
    }
    return s;
  }

  return {
    idiomes: IDIOMES,
    font: FONT,
    idioma: idioma,
    posa: posa,
    t: t
  };
}());

if (typeof module !== 'undefined') { module.exports = Textos; }
