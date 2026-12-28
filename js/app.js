/* Forçats - interficie: llista, fitxa i connexio */
(function () {
  'use strict';

  var CLAU_CFG = 'forcats-connexio';
  var contingut = document.getElementById('contingut');
  var barraEstat = document.getElementById('estat-sync');
  var magatzem = null;
  var fitxes = [];
  var cercaText = '';
  var cfg = null;
  var vista = 'llista';
  var rev = null; /* sessio de revelat en curs */
  var ultimaSync = 0;
  var MARGE_SYNC = 30000; /* ms entre sincronitzacions en tornar del segon pla */

  /* ---------- Utilitats ---------- */

  function el(etiqueta, atributs, fills) {
    var n = document.createElement(etiqueta);
    var k, i;
    var a = atributs || {};
    for (k in a) {
      if (a.hasOwnProperty(k)) {
        if (k === 'text') { n.textContent = Textos.t(a[k]); }
        else if (k === 'class') { n.className = a[k]; }
        else if (k === 'placeholder' || k === 'aria-label') { n.setAttribute(k, Textos.t(a[k])); }
        else { n.setAttribute(k, a[k]); }
      }
    }
    if (fills) {
      for (i = 0; i < fills.length; i++) { n.appendChild(fills[i]); }
    }
    return n;
  }

  function buida(node) {
    while (node.firstChild) { node.removeChild(node.firstChild); }
  }

  function mmss(segons) {
    var m = Math.floor(segons / 60);
    var s = segons % 60;
    return m + ':' + (s < 10 ? '0' + s : s);
  }

  function enter(valor) {
    var n = parseInt(valor, 10);
    return isNaN(n) ? null : n;
  }

  function carregaCfg() {
    try {
      var brut = window.localStorage.getItem(CLAU_CFG);
      return brut ? JSON.parse(brut) : null;
    } catch (e) { return null; }
  }

  function desaCfg(c) {
    try {
      if (c) { window.localStorage.setItem(CLAU_CFG, JSON.stringify(c)); }
      else { window.localStorage.removeItem(CLAU_CFG); }
    } catch (e) { /* res a fer */ }
    cfg = c;
  }

  function fetchNavegador(url, opcions) { return window.fetch(url, opcions); }

  /* El text de la capçalera i la meta no passen per el(), s'apliquen aquí. */
  function aplicaIdioma() {
    var subtitol = document.querySelector('#capcalera .subtitol');
    if (subtitol) { subtitol.textContent = Textos.t(' — Receptari de fórmules per revelar els nostres rodets de pel·lícula'); }
    var meta = document.querySelector('meta[name="description"]');
    if (meta) { meta.setAttribute('content', Textos.t('Forçats: quadern de revelats de negatiu amb cronòmetre i sons per a la cambra fosca.')); }
    document.documentElement.setAttribute('lang', Textos.idioma());
    var connexio = document.getElementById('connexio');
    if (connexio) { connexio.textContent = Textos.t('Connexió'); }
  }

  function estat(text) { barraEstat.textContent = text; }

  /* ---------- Dades ---------- */

  function vives() {
    var q = cercaText.toLowerCase();
    return fitxes.filter(function (f) {
      if (f.deletedAt) { return false; }
      if (!q) { return true; }
      var text = [f.marca, f.model, f.revelador, f.dilucio, isoNominal(f), f.isoRevelar]
        .join(' ').toLowerCase();
      return text.indexOf(q) !== -1;
    }).sort(function (a, b) { return b.updatedAt - a.updatedAt; });
  }

  function refresca() {
    return magatzem.totes().then(function (l) { fitxes = l; });
  }

  var MISSATGES = {
    'sense-connexio': 'Sense connexió: es fa servir la còpia local.',
    'no-autoritzat': 'GitHub no accepta el token. Revisa la connexió.',
    'repo-inaccessible': 'No trobo el repo, o el token no hi té accés. Revisa propietari, repo i permisos del token.',
    'dades-corruptes': 'El fitxer forcats.json del repo no és vàlid: no el toco.',
    'conflicte': 'Conflicte en pujar els canvis. Torna-ho a provar.',
    'error': 'Error inesperat en sincronitzar.'
  };

  function sincronitza() {
    if (!cfg) { estat(''); return Promise.resolve(); }
    ultimaSync = Date.now();
    estat(Textos.t('Sincronitzant…'));
    return Sync.sincronitza(magatzem, cfg, fetchNavegador).then(function (r) {
      estat(Textos.t(r.ok ? 'Sincronitzat.' : (MISSATGES[r.motiu] || MISSATGES.error)));
      return refresca();
    });
  }

  /* ---------- Llista ---------- */

  function repintaSiLlista() { if (vista === 'llista') { pintaLlista(); } }

  function dataHora(ms) {
    var d = new Date(ms);
    function dos(n) { return (n < 10 ? '0' : '') + n; }
    return dos(d.getDate()) + '/' + dos(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + dos(d.getHours()) + ':' + dos(d.getMinutes());
  }

  /* L'ISO nominal de la pel·licula. Les fitxes desades abans del 2026-12-27 el
     tenien desat com a isoDisparar. */
  function isoNominal(f) {
    if (f.isoNominal !== undefined && f.isoNominal !== null && f.isoNominal !== '') { return f.isoNominal; }
    if (f.isoDisparar !== undefined && f.isoDisparar !== null && f.isoDisparar !== '') { return f.isoDisparar; }
    return null;
  }

  function detall(f) {
    var parts = [f.revelador + (f.dilucio ? ' ' + f.dilucio : '')];
    var inom = isoNominal(f);
    if (inom) {
      var p = Dades.passosForcats(inom, f.isoRevelar);
      parts.push('ISO ' + inom + '→' + f.isoRevelar + (p ? ' (' + Dades.textPassos(p) + ')' : ''));
    }
    parts.push(mmss(f.temps));
    if (f.temperatura !== null && f.temperatura !== undefined) { parts.push(f.temperatura + '°C'); }
    var nc = Dades.comentarisVius(f).length;
    if (nc) { parts.push(Textos.t(nc === 1 ? '{n} comentari' : '{n} comentaris', { n: nc })); }
    return parts.join(' · ');
  }

  /* Passos forçats amb el text de l'idioma actiu (el calcula Dades, que és pur). */
  function textForcat(n) {
    if (n === null || n === undefined) { return ''; }
    if (n === 0) { return Textos.t('Sense forçar'); }
    var clau = (n > 0 ? 'Forçat {n} ' : 'Estirat {n} ') + (Math.abs(n) <= 1 ? 'pas' : 'passos');
    return Textos.t(clau, { n: Dades.textPassos(n) });
  }

  function pintaLlista() {
    aturaRevelat();
    vista = 'llista';
    buida(contingut);
    var cerca = el('input', { id: 'cerca', type: 'search', placeholder: 'Cerca pel·lícula, revelador o ISO',
      'aria-label': 'Cerca', autocomplete: 'off' });
    cerca.value = cercaText;
    var nou = el('button', { id: 'nou', type: 'button', class: 'boto primari', text: 'Nou revelat' });
    var zona = el('div', { id: 'llista' });
    cerca.addEventListener('input', function () {
      cercaText = cerca.value;
      pintaTargetes(zona);
    });
    nou.addEventListener('click', function () { pintaFitxa(null); });
    contingut.appendChild(el('div', { class: 'panell' }, [cerca]));
    contingut.appendChild(nou);
    if (!cfg && vives().length) {
      /* Sense GitHub, les receptes viuen nomes en aquest navegador: avisem i oferim el cami. */
      var aviso = el('button', { id: 'avis-local-connexio', type: 'button', class: 'boto', text: 'Connecta GitHub' });
      aviso.addEventListener('click', pintaConnexio);
      contingut.appendChild(el('div', { class: 'panell', id: 'avis-local' }, [
        el('p', { class: 'avis', text: 'Les receptes només són en aquest aparell: si esborres les dades del navegador, es perden. Connecta GitHub per tenir-ne còpia, o fes una còpia amb «Exporta JSON» a Connexió.' }),
        aviso
      ]));
    }
    contingut.appendChild(zona);
    pintaTargetes(zona);
  }

  function pintaTargetes(zona) {
    buida(zona);
    var llista = vives();
    if (!llista.length) {
      zona.appendChild(el('p', { class: 'buit',
        text: cercaText ? 'Cap revelat coincideix amb la cerca.' : 'Encara no hi ha cap revelat. Crea el primer.' }));
      return;
    }
    llista.forEach(function (f) {
      var passos = Dades.passosForcats(isoNominal(f), f.isoRevelar);
      var etiquetes = [el('span', { class: 'etiqueta ' + f.estat, text: f.estat === 'provat' ? 'provat' : 'pendent' })];
      if (passos) { etiquetes.push(el('span', { class: 'etiqueta forcat', text: textForcat(passos) })); }
      var targeta = el('button', { type: 'button', class: 'panell targeta', 'data-id': f.id }, [
        el('div', { class: 'titol', text: f.marca + (f.model ? ' ' + f.model : '') }),
        el('div', { class: 'detall', text: detall(f) }),
        el('div', {}, etiquetes)
      ]);
      targeta.addEventListener('click', function () { pintaFitxa(f); });
      zona.appendChild(targeta);
    });
  }

  /* ---------- Fitxa ---------- */

  function camp(etiqueta, id, control) {
    return el('div', {}, [el('label', { 'for': id, text: etiqueta }), control]);
  }

  function opcions(select, llista, valor) {
    llista.forEach(function (o) {
      var op = el('option', { value: o[0], text: o[1] });
      if (o[0] === valor) { op.selected = true; }
      select.appendChild(op);
    });
  }

  function datalist(id, valors) {
    var d = el('datalist', { id: id });
    valors.forEach(function (v) { d.appendChild(el('option', { value: v })); });
    return d;
  }

  function pintaFitxa(existent) {
    var f = existent || Dades.novaFitxa({ format: '35' });
    var nova = !existent;
    aturaRevelat();
    vista = 'fitxa';
    var isoNominalInicial = isoNominal(f);
    var isoRevelarManual = !!(isoNominalInicial && f.isoRevelar && f.isoRevelar !== isoNominalInicial);
    buida(contingut);

    var format = el('select', { id: 'f-format' });
    opcions(format, [['35', '35 mm'], ['120', '120'], ['placa', 'Placa']], f.format);

    var marques = [];
    var models = [];
    fitxes.forEach(function (x) {
      if (x.marca && marques.indexOf(x.marca) === -1) { marques.push(x.marca); }
      if (x.model && models.indexOf(x.model) === -1) { models.push(x.model); }
    });
    var marca = el('input', { id: 'f-marca', type: 'text', list: 'llista-marques', autocomplete: 'off' });
    marca.value = f.marca;
    var model = el('input', { id: 'f-model', type: 'text', list: 'llista-models', autocomplete: 'off' });
    model.value = f.model;

    var reveladors = Dades.reveladors(fitxes);
    var revelador = el('input', { id: 'f-revelador', type: 'text', list: 'llista-reveladors', autocomplete: 'off',
      placeholder: 'Tria\'n un o escriu-ne un de nou' });
    revelador.value = f.revelador;
    var dilucio = el('input', { id: 'f-dilucio', type: 'text', list: 'llista-dilucions', autocomplete: 'off',
      placeholder: 'p. ex. 1+50' });
    dilucio.value = f.dilucio;
    var dilucionsDatalist = datalist('llista-dilucions', []);

    function actualitzaDilucions() {
      buida(dilucionsDatalist);
      reveladors.forEach(function (r) {
        if (r.nom.toLowerCase() === revelador.value.trim().toLowerCase()) {
          r.dilucions.forEach(function (d) { dilucionsDatalist.appendChild(el('option', { value: d })); });
        }
      });
    }
    revelador.addEventListener('input', actualitzaDilucions);
    actualitzaDilucions();

    var isoN = el('input', { id: 'f-iso-nominal', type: 'number', inputmode: 'numeric', min: '1' });
    isoN.value = isoNominalInicial === null ? '' : isoNominalInicial;
    var isoR = el('input', { id: 'f-iso-revelar', type: 'number', inputmode: 'numeric', min: '1' });
    isoR.value = f.isoRevelar === null ? '' : f.isoRevelar;
    var infoForcat = el('p', { id: 'info-forcat', class: 'info-forcat' });
    function actualitzaForcat() {
      infoForcat.textContent = textForcat(Dades.passosForcats(enter(isoN.value), enter(isoR.value)));
    }
    /* El forcat surt de l'ISO nominal (la caixa de la pel·licula) a l'ISO a
       revelar. Si l'ISO a revelar no s'ha tocat, segueix l'ISO nominal. */
    isoN.addEventListener('input', function () {
      var n = enter(isoN.value);
      if (!isoRevelarManual) { isoR.value = n ? n : ''; }
      actualitzaForcat();
    });
    isoR.addEventListener('input', function () { isoRevelarManual = true; actualitzaForcat(); });
    actualitzaForcat();

    var min = el('input', { id: 'f-min', type: 'number', inputmode: 'numeric', min: '0' });
    var seg = el('input', { id: 'f-seg', type: 'number', inputmode: 'numeric', min: '0', max: '59' });
    min.value = f.temps ? Math.floor(f.temps / 60) : '';
    seg.value = f.temps ? f.temps % 60 : '';

    var temperatura = el('input', { id: 'f-temp', type: 'number', inputmode: 'decimal', step: '0.5' });
    temperatura.value = f.temperatura === null ? '' : f.temperatura;
    var agitacio = el('input', { id: 'f-agit', type: 'text', placeholder: 'p. ex. 30 s inicials + 10 s cada minut' });
    agitacio.value = f.agitacio;
    var notes = el('textarea', { id: 'f-notes' });
    notes.value = f.notes;
    var estatSel = el('select', { id: 'f-estat' });
    opcions(estatSel, [['pendent', 'Pendent'], ['provat', 'Provat']], f.estat);

    var errors = el('div', { class: 'errors', id: 'errors', role: 'alert' });

    var desa = el('button', { id: 'desa', type: 'button', class: 'boto primari', text: 'Desa' });
    var torna = el('button', { id: 'torna', type: 'button', class: 'boto', text: 'Torna' });
    var esborra = el('button', { id: 'esborra', type: 'button', class: 'boto', text: 'Esborra' });
    var revelar = el('button', { id: 'revelar', type: 'button', class: 'boto primari', text: 'Revelar' });
    revelar.addEventListener('click', function () { pintaRevelat(f); });

    function llegeixFormulari(comentaris) {
      return Dades.novaFitxa({
        id: f.id,
        comentaris: comentaris || [],
        format: format.value,
        marca: marca.value.trim(),
        model: model.value.trim(),
        revelador: revelador.value.trim(),
        dilucio: dilucio.value.trim(),
        isoNominal: enter(isoN.value),
        isoRevelar: enter(isoR.value),
        temps: (enter(min.value) || 0) * 60 + (enter(seg.value) || 0),
        temperatura: temperatura.value === '' ? null : parseFloat(temperatura.value),
        agitacio: agitacio.value.trim(),
        notes: notes.value,
        estat: estatSel.value,
        updatedAt: Date.now(),
        deletedAt: null
      });
    }
    desa.addEventListener('click', function () {
      var llistaErrors = Dades.valida(llegeixFormulari(f.comentaris));
      if (llistaErrors.length) { errors.textContent = llistaErrors.map(Textos.t).join(' '); return; }
      errors.textContent = '';
      /* Els comentaris es desen a part: agafem els mes recents del magatzem,
         per no perdre els que ha portat una sincronitzacio. */
      magatzem.totes().then(function (totes) {
        var guardada = totes.filter(function (x) { return x.id === f.id; })[0];
        return magatzem.desa(llegeixFormulari(guardada ? guardada.comentaris : f.comentaris));
      }).then(refresca).then(function () {
        pintaLlista();
        return sincronitza().then(repintaSiLlista);
      });
    });
    torna.addEventListener('click', pintaLlista);

    var pendentEsborrar = false;
    esborra.addEventListener('click', function () {
      if (!pendentEsborrar) {
        pendentEsborrar = true;
        esborra.textContent = Textos.t('Segur? Torna a tocar');
        return;
      }
      var baixa = Dades.novaFitxa(f);
      baixa.deletedAt = Date.now();
      baixa.updatedAt = baixa.deletedAt;
      magatzem.desa(baixa).then(refresca).then(function () {
        pintaLlista();
        return sincronitza().then(repintaSiLlista);
      });
    });

    var cos = el('div', { class: 'panell' }, [
      camp('Format', 'f-format', format),
      el('div', { class: 'fila' }, [camp('Marca', 'f-marca', marca), camp('Model', 'f-model', model)]),
      camp('Revelador', 'f-revelador', revelador),
      camp('Dilució', 'f-dilucio', dilucio),
      el('div', { class: 'fila' }, [camp('ISO nominal', 'f-iso-nominal', isoN), camp('ISO a revelar', 'f-iso-revelar', isoR)]),
      infoForcat,
      el('div', { class: 'fila' }, [camp('Revelat · min', 'f-min', min), camp('Revelat · s', 'f-seg', seg)]),
      el('div', { class: 'fila' }, [camp('Temperatura °C', 'f-temp', temperatura), camp('Estat', 'f-estat', estatSel)]),
      camp('Agitació', 'f-agit', agitacio),
      camp('Notes', 'f-notes', notes),
      datalist('llista-marques', marques),
      datalist('llista-models', models),
      datalist('llista-reveladors', reveladors.map(function (r) { return r.nom; })),
      dilucionsDatalist
    ]);

    contingut.appendChild(cos);
    contingut.appendChild(errors);
    var botons = [desa, torna];
    if (!nova) { botons.unshift(revelar); botons.push(esborra); }
    contingut.appendChild(el('div', {}, botons));
    if (!nova) { contingut.appendChild(pintaComentaris(f)); }
  }

  /* ---------- Comentaris: resultats obtinguts, amb data ---------- */

  function pintaComentaris(f) {
    var panell = el('div', { class: 'panell', id: 'comentaris' });
    var zona = el('div', { id: 'llista-comentaris' });
    var text = el('textarea', { id: 'comentari-nou', placeholder: 'Resultat: densitat, contrast, gra, què canviaries…', rows: '3' });
    var afegeix = el('button', { id: 'afegeix-comentari', type: 'button', class: 'boto', text: 'Afegeix comentari' });

    var cuaDesat = Promise.resolve();
    function guarda(canvi) {
      cuaDesat = cuaDesat.then(function () {
        return magatzem.totes().then(function (totes) {
          var guardada = totes.filter(function (x) { return x.id === f.id; })[0] || f;
          return magatzem.desa(canvi(guardada));
        }).then(refresca).then(function () { pinta(); });
      }).then(null, function () { /* no bloqueja els seguents */ });
      cuaDesat.then(sincronitza);
      return cuaDesat;
    }

    function pinta() {
      buida(zona);
      var actual = fitxes.filter(function (x) { return x.id === f.id; })[0] || f;
      Dades.comentarisVius(actual).forEach(function (c) {
        var esborra = el('button', { type: 'button', class: 'boto', text: 'Esborra' });
        var segur = false;
        esborra.addEventListener('click', function () {
          if (!segur) { segur = true; esborra.textContent = Textos.t('Segur? Torna a tocar'); return; }
          guarda(function (g) { return Dades.esborraComentari(g, c.id); });
        });
        zona.appendChild(el('div', { class: 'comentari' }, [
          el('div', { class: 'data', text: dataHora(c.data) }),
          el('div', { class: 'text-comentari', text: c.text }),
          esborra
        ]));
      });
    }

    afegeix.addEventListener('click', function () {
      var t = text.value;
      if (!t.trim()) { return; }
      text.value = '';
      guarda(function (g) { return Dades.afegeixComentari(g, t); });
    });

    panell.appendChild(el('h2', { text: 'Resultats i comentaris' }));
    panell.appendChild(text);
    panell.appendChild(afegeix);
    panell.appendChild(zona);
    pinta();
    return panell;
  }


  /* ---------- Mode revelat ---------- */

  function sonar(nom) {
    if (window.__sons) { window.__sons.push(nom); }
    if (nom === 'tic') { So.tic(); }
    else if (nom === 'previ') { So.bip(660, 160, 0.2); }
    else if (nom === 'fi') { So.senyalCanvi(); }
  }

  function aturaRevelat() {
    if (!rev) { return; }
    window.clearInterval(rev.temporitzador);
    Vigilancia.allibera();
    rev = null;
  }

  function pintaRevelat(f) {
    aturaRevelat();
    vista = 'revelat';
    buida(contingut);
    So.desbloqueja();
    Vigilancia.demana();

    var etiqueta = el('div', { id: 'etiqueta-pas', class: 'etiqueta-pas' });
    var temps = el('div', { id: 'temps', class: 'temps-gran', 'aria-live': 'off' });
    var text = el('div', { id: 'text-pas', class: 'text-pas' });
    var info = el('div', { class: 'info-fitxa',
      text: f.marca + (f.model ? ' ' + f.model : '') + ' · ' + detall(f) });
    var pausa = el('button', { id: 'pausa', type: 'button', class: 'boto', text: 'Pausa' });
    var seguent = el('button', { id: 'seguent', type: 'button', class: 'boto', text: 'Següent pas' });
    var surt = el('button', { id: 'surt', type: 'button', class: 'boto', text: 'Sortir' });

    contingut.appendChild(el('div', { class: 'panell revelat' }, [etiqueta, temps, text, info]));
    contingut.appendChild(el('div', {}, [pausa, seguent, surt]));

    var passos = Cadena.passos(f);
    rev = { estat: Cronometre.nou(passos, Date.now()), ultimaClau: null, temporitzador: null };

    function pinta() {
      var ara = Date.now();
      var c = Cronometre.calcula(rev.estat, ara);
      var n = passos.length;
      if (rev.estat.acabat) {
        etiqueta.textContent = Textos.t('Revelat acabat');
        temps.textContent = '0:00';
        text.textContent = '';
        return;
      }
      etiqueta.textContent = Textos.t('Pas {i}/{n} · {nom}', { i: c.index + 1, n: n, nom: Textos.t(c.pas.nom) });
      temps.textContent = mmss(c.restant);
      text.textContent = Textos.t(c.pas.text);
      pausa.textContent = Textos.t(c.pausat ? 'Reprèn' : 'Pausa');
    }

    function tic() {
      if (!rev || rev.estat.pausatA !== null) { return; }
      var ara = Date.now();
      var c = Cronometre.calcula(rev.estat, ara);
      var clau = c.index + ':' + c.segons;
      if (c.so && clau !== rev.ultimaClau) {
        rev.ultimaClau = clau;
        sonar(c.so);
      }
      if (c.so === 'fi') { rev.estat = Cronometre.avanca(rev.estat, ara); }
      pinta();
      if (rev.estat.acabat) {
        window.clearInterval(rev.temporitzador);
        Vigilancia.allibera();
        surt.textContent = Textos.t('Torna');
        pausa.className = 'boto amagat';
        seguent.className = 'boto amagat';
      }
    }

    pausa.addEventListener('click', function () {
      if (!rev || rev.estat.acabat) { return; }
      rev.estat = rev.estat.pausatA === null ? Cronometre.pausa(rev.estat, Date.now())
                                             : Cronometre.represa(rev.estat, Date.now());
      pinta();
    });
    seguent.addEventListener('click', function () {
      if (!rev || rev.estat.acabat) { return; }
      rev.estat = Cronometre.salta(rev.estat, Date.now());
      pinta();
    });
    var pendentSortir = false;
    surt.addEventListener('click', function () {
      if (rev && !rev.estat.acabat && !pendentSortir) {
        pendentSortir = true;
        surt.textContent = Textos.t('Segur? Torna a tocar');
        return;
      }
      pintaFitxa(f);
    });

    pinta();
    rev.temporitzador = window.setInterval(tic, 250);
    tic();
  }

  /* ---------- Connexio ---------- */

  function pintaConnexio() {
    aturaRevelat();
    vista = 'connexio';
    buida(contingut);
    var c = cfg || {};
    var propietari = el('input', { id: 'c-propietari', type: 'text', autocomplete: 'off', autocapitalize: 'off' });
    var repo = el('input', { id: 'c-repo', type: 'text', autocomplete: 'off', autocapitalize: 'off' });
    var token = el('input', { id: 'c-token', type: 'password', autocomplete: 'off' });
    propietari.value = c.propietari || '';
    repo.value = c.repo || '';
    token.value = c.token || '';
    var missatge = el('div', { class: 'errors', id: 'missatge-connexio', role: 'status' });

    var desa = el('button', { id: 'desa-connexio', type: 'button', class: 'boto primari', text: 'Desa i sincronitza' });
    var treu = el('button', { id: 'treu-connexio', type: 'button', class: 'boto', text: 'Treu la connexió' });
    var exporta = el('button', { id: 'exporta', type: 'button', class: 'boto', text: 'Exporta JSON' });
    var importa = el('input', { id: 'importa', type: 'file', accept: 'application/json,.json',
      'aria-label': 'Importa JSON' });
    var torna = el('button', { id: 'torna', type: 'button', class: 'boto', text: 'Torna' });
    var zonaQr = el('div', { id: 'zona-qr' });
    var mostraQr = el('button', { id: 'mostra-qr', type: 'button', class: 'boto', text: 'Mostra el QR per a un altre aparell' });
    mostraQr.addEventListener('click', function () {
      buida(zonaQr);
      var enllac = Enllac.crea(window.location.origin + window.location.pathname, cfg);
      var qr = el('div', { id: 'qr' });
      qr.innerHTML = Qr.svg(Qr.crea(enllac), '#000000', '#ff6b60');
      zonaQr.appendChild(qr);
      zonaQr.appendChild(el('p', { id: 'avis-qr', class: 'avis',
        text: 'Aquest QR conté el teu token d\'accés: no el comparteixis ni en facis captures. Escaneja\'l amb la càmera de l\'altre aparell.' }));
    });

    desa.addEventListener('click', function () {
      if (!propietari.value.trim() || !repo.value.trim() || !token.value.trim()) {
        missatge.textContent = Textos.t('Cal propietari, repo i token.');
        return;
      }
      desaCfg({ propietari: propietari.value.trim(), repo: repo.value.trim(),
        token: token.value.trim(), ruta: 'forcats.json' });
      sincronitza().then(function () { missatge.textContent = barraEstat.textContent; });
    });
    treu.addEventListener('click', function () {
      desaCfg(null);
      estat('');
      pintaConnexio();
    });
    exporta.addEventListener('click', function () {
      var blob = new Blob([JSON.stringify(fitxes, null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'forcats.json';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    });
    importa.addEventListener('change', function () {
      var fitxer = importa.files && importa.files[0];
      if (!fitxer) { return; }
      var lector = new FileReader();
      lector.onload = function () {
        var llista;
        try { llista = JSON.parse(lector.result); } catch (e) { llista = null; }
        if (!Array.isArray(llista)) { missatge.textContent = Textos.t('El fitxer no és una llista de revelats vàlida.'); return; }
        magatzem.totes().then(function (locals) {
          return magatzem.fusiona(Dades.fusiona(locals, llista));
        }).then(refresca).then(function () {
          missatge.textContent = Textos.t('Importats {n} revelats.', { n: llista.length });
        });
      };
      lector.readAsText(fitxer);
    });
    torna.addEventListener('click', pintaLlista);

    contingut.appendChild(el('div', { class: 'panell' }, [
      el('p', { text: 'Opcional. Amb un repo privat de GitHub les receptes es comparteixen entre aparells. Sense connexió, Forçats funciona només en aquest aparell.' }),
      camp('Propietari de GitHub', 'c-propietari', propietari),
      camp('Repo privat', 'c-repo', repo),
      camp('Token (només aquest repo, contingut: lectura i escriptura)', 'c-token', token)
    ]));
    contingut.appendChild(missatge);
    contingut.appendChild(el('div', {}, [desa, treu, torna]));
    if (cfg && cfg.propietari && cfg.repo && cfg.token) {
      contingut.appendChild(el('div', { class: 'panell' }, [mostraQr, zonaQr]));
    }
    var idioma = el('button', { id: 'idioma', type: 'button', class: 'boto',
      text: Textos.idioma() === 'ca' ? 'English' : 'Català' });
    idioma.addEventListener('click', function () {
      Textos.posa(Textos.idioma() === 'ca' ? 'en' : 'ca');
      window.location.reload();
    });
    contingut.appendChild(el('div', { class: 'panell' }, [
      el('label', { text: 'Idioma' }),
      el('div', {}, [idioma])
    ]));
    contingut.appendChild(el('div', { class: 'panell' }, [
      el('label', { 'for': 'importa', text: 'Còpia en un fitxer' }),
      el('div', {}, [exporta]),
      importa
    ]));
  }

  /* ---------- Connexio per enllac (QR) ---------- */

  function pintaConfirmaConnexio(nova) {
    aturaRevelat();
    vista = 'confirma';
    buida(contingut);
    var accepta = el('button', { id: 'accepta-connexio', type: 'button', class: 'boto primari', text: 'Connecta aquest aparell' });
    var rebutja = el('button', { id: 'rebutja-connexio', type: 'button', class: 'boto', text: 'No, cancel·la' });
    accepta.addEventListener('click', function () {
      desaCfg({ propietari: nova.propietari, repo: nova.repo, token: nova.token, ruta: 'forcats.json' });
      pintaLlista();
      sincronitza().then(repintaSiLlista);
    });
    rebutja.addEventListener('click', pintaLlista);
    contingut.appendChild(el('div', { class: 'panell', id: 'confirma-connexio' }, [
      el('h2', { text: 'Connectar amb GitHub?' }),
      el('p', { text: Textos.t('Aquest enllaç vol connectar aquest aparell amb el repo privat {repo} i substituirà la connexió actual, si n\'hi ha. Accepta només si l\'has generat tu des d\'un altre dels teus aparells.', { repo: nova.propietari + '/' + nova.repo }) })
    ]));
    contingut.appendChild(el('div', {}, [accepta, rebutja]));
  }

  /* ---------- Inici ---------- */

  /* Una app instal·lada a iOS pot quedar suspesa hores o dies i no es torna a
     "obrir": per aixo tambe se sincronitza en tornar al primer pla. */
  function sincronitzaSiCal() {
    if (!cfg || !magatzem || Date.now() - ultimaSync < MARGE_SYNC) { return; }
    sincronitza().then(repintaSiLlista);
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { sincronitzaSiCal(); }
  });
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) { sincronitzaSiCal(); }
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').then(null, function () { /* sense funcionament fora de linia */ });
  }

  aplicaIdioma();
  document.getElementById('connexio').addEventListener('click', pintaConnexio);

  /* Demana al navegador que no esborri les dades en quedar-se sense espai o per inactivitat. */
  try {
    if (navigator.storage && navigator.storage.persist) { navigator.storage.persist(); }
  } catch (e) { /* res a fer */ }

  Magatzem.obre().then(function (m) {
    magatzem = m;
    cfg = carregaCfg();
    return refresca();
  }).then(function () {
    var hash = window.location.hash;
    var nova = Enllac.llegeix(hash);
    if (hash.indexOf('#cfg=') === 0) {
      /* El token no ha de quedar a la barra d'adreces ni a l'historial. */
      try { window.history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) { /* res a fer */ }
    }
    if (nova) { pintaConfirmaConnexio(nova); return; }
    pintaLlista();
    return sincronitza().then(repintaSiLlista);
  });
}());
