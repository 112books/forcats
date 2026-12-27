/* Forçats - generador de codis QR (mode byte, correccio d'errors M, versions 1-20)
   Codi propi, sense dependencies. Logica pura: funciona al navegador i a Node.
   Qr.crea(text) -> matriu de booleans (true = modul fosc); Qr.svg(matriu, fosc, clar). */

var Qr = (function () {
  'use strict';

  /* Per versio (nivell M): [codewords EC per bloc, blocs grup 1, dades/bloc g1, blocs grup 2, dades/bloc g2] */
  var BLOCS = [null,
    [10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0], [24, 2, 43, 0, 0],
    [16, 4, 27, 0, 0], [18, 4, 31, 0, 0], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44],
    [30, 1, 50, 4, 51], [22, 6, 36, 2, 37], [22, 8, 37, 1, 38], [24, 4, 40, 5, 41], [24, 5, 41, 5, 42],
    [28, 7, 45, 3, 46], [28, 10, 46, 1, 47], [26, 9, 43, 4, 44], [26, 3, 44, 11, 45], [26, 3, 41, 13, 42]
  ];
  var ALINEACIO = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46],
    [6, 28, 50], [6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70], [6, 26, 50, 74],
    [6, 30, 54, 78], [6, 30, 56, 82], [6, 30, 58, 86], [6, 34, 62, 90]];
  var MAX_VERSIO = 20;

  /* ---- Aritmetica GF(256) i Reed-Solomon ---- */
  var EXP = [];
  var LOG = [];
  (function () {
    var x = 1;
    var i;
    for (i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) { x ^= 0x11d; } }
    for (i = 255; i < 512; i++) { EXP[i] = EXP[i - 255]; }
  }());

  function mul(a, b) { return (a === 0 || b === 0) ? 0 : EXP[LOG[a] + LOG[b]]; }

  function generador(n) {
    var g = [1];
    var i, j;
    for (i = 0; i < n; i++) {
      var nou = [];
      for (j = 0; j <= g.length; j++) { nou[j] = 0; }
      for (j = 0; j < g.length; j++) {
        nou[j] ^= g[j];
        nou[j + 1] ^= mul(g[j], EXP[i]);
      }
      g = nou;
    }
    return g;
  }

  function codewordsEc(dades, n) {
    var g = generador(n);
    var r = [];
    var i;
    for (i = 0; i < n; i++) { r[i] = 0; }
    dades.forEach(function (d) {
      var f = d ^ r[0];
      r.shift();
      r.push(0);
      for (i = 0; i < n; i++) { r[i] ^= mul(g[i + 1], f); }
    });
    return r;
  }

  /* ---- Codificacio de les dades ---- */

  function aBytesUtf8(text) {
    var bytes = [];
    var s = unescape(encodeURIComponent(text));
    var i;
    for (i = 0; i < s.length; i++) { bytes.push(s.charCodeAt(i)); }
    return bytes;
  }

  function capacitatDades(v) {
    var b = BLOCS[v];
    return b[1] * b[2] + b[3] * b[4];
  }

  function triaVersio(nBytes) {
    var v;
    for (v = 1; v <= MAX_VERSIO; v++) {
      var bitsCompte = v < 10 ? 8 : 16;
      if (4 + bitsCompte + nBytes * 8 <= capacitatDades(v) * 8) { return v; }
    }
    throw new Error('Text massa llarg per al QR (' + nBytes + ' bytes)');
  }

  function codewordsFinals(bytes, v) {
    var bits = [];
    function afegeix(valor, n) {
      var i;
      for (i = n - 1; i >= 0; i--) { bits.push((valor >>> i) & 1); }
    }
    afegeix(4, 4);
    afegeix(bytes.length, v < 10 ? 8 : 16);
    bytes.forEach(function (b) { afegeix(b, 8); });
    var totalBits = capacitatDades(v) * 8;
    afegeix(0, Math.min(4, totalBits - bits.length));
    while (bits.length % 8) { bits.push(0); }
    var dades = [];
    var i;
    for (i = 0; i < bits.length; i += 8) {
      var b = 0;
      var j;
      for (j = 0; j < 8; j++) { b = (b << 1) | bits[i + j]; }
      dades.push(b);
    }
    var farcit = [0xec, 0x11];
    var k = 0;
    while (dades.length < capacitatDades(v)) { dades.push(farcit[k % 2]); k++; }

    var t = BLOCS[v];
    var blocsDades = [];
    var pos = 0;
    var n;
    for (n = 0; n < t[1] + t[3]; n++) {
      var llarg = n < t[1] ? t[2] : t[4];
      blocsDades.push(dades.slice(pos, pos + llarg));
      pos += llarg;
    }
    var blocsEc = blocsDades.map(function (d) { return codewordsEc(d, t[0]); });
    var res = [];
    var maxDades = Math.max(t[2], t[4]);
    for (i = 0; i < maxDades; i++) {
      blocsDades.forEach(function (d) { if (i < d.length) { res.push(d[i]); } });
    }
    for (i = 0; i < t[0]; i++) {
      blocsEc.forEach(function (e) { res.push(e[i]); });
    }
    return res;
  }

  /* ---- Matriu ---- */

  function bit(x, i) { return ((x >>> i) & 1) !== 0; }

  function creaMatriu(v) {
    var mida = 17 + 4 * v;
    var m = [];
    var fn = [];
    var i, j;
    for (i = 0; i < mida; i++) {
      m.push([]); fn.push([]);
      for (j = 0; j < mida; j++) { m[i].push(false); fn[i].push(false); }
    }
    function posa(x, y, fosc) { m[y][x] = fosc; fn[y][x] = true; }

    for (i = 0; i < mida; i++) { posa(6, i, i % 2 === 0); posa(i, 6, i % 2 === 0); }

    [[3, 3], [mida - 4, 3], [3, mida - 4]].forEach(function (c) {
      var dx, dy;
      for (dy = -4; dy <= 4; dy++) {
        for (dx = -4; dx <= 4; dx++) {
          var x = c[0] + dx;
          var y = c[1] + dy;
          if (x >= 0 && y >= 0 && x < mida && y < mida) {
            var d = Math.max(Math.abs(dx), Math.abs(dy));
            posa(x, y, d !== 2 && d !== 4);
          }
        }
      }
    });

    var al = ALINEACIO[v];
    al.forEach(function (cy, a) {
      al.forEach(function (cx, b) {
        var cantonada = (a === 0 && b === 0) || (a === 0 && b === al.length - 1) || (a === al.length - 1 && b === 0);
        if (cantonada) { return; }
        var dx, dy;
        for (dy = -2; dy <= 2; dy++) {
          for (dx = -2; dx <= 2; dx++) { posa(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }
        }
      });
    });

    dibuixaFormat(posa, mida, 0);
    if (v >= 7) {
      var rem = v;
      for (i = 0; i < 12; i++) { rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25); }
      var bitsV = (v << 12) | rem;
      for (i = 0; i < 18; i++) {
        var a = mida - 11 + i % 3;
        var b = Math.floor(i / 3);
        posa(a, b, bit(bitsV, i));
        posa(b, a, bit(bitsV, i));
      }
    }
    return { m: m, fn: fn, mida: mida };
  }

  /* Informacio de format (nivell M = 0) amb la mascara indicada */
  function dibuixaFormat(posa, mida, mascara) {
    var dades = (0 << 3) | mascara;
    var rem = dades;
    var i;
    for (i = 0; i < 10; i++) { rem = (rem << 1) ^ ((rem >>> 9) * 0x537); }
    var bits = ((dades << 10) | rem) ^ 0x5412;
    for (i = 0; i <= 5; i++) { posa(8, i, bit(bits, i)); }
    posa(8, 7, bit(bits, 6));
    posa(8, 8, bit(bits, 7));
    posa(7, 8, bit(bits, 8));
    for (i = 9; i < 15; i++) { posa(14 - i, 8, bit(bits, i)); }
    for (i = 0; i < 8; i++) { posa(mida - 1 - i, 8, bit(bits, i)); }
    for (i = 8; i < 15; i++) { posa(8, mida - 15 + i, bit(bits, i)); }
    posa(8, mida - 8, true);
  }

  function colocaDades(mt, codewords) {
    var mida = mt.mida;
    var bits = [];
    codewords.forEach(function (c) {
      var i;
      for (i = 7; i >= 0; i--) { bits.push(bit(c, i)); }
    });
    var k = 0;
    var dreta, vert, j, x, y, amunt;
    for (dreta = mida - 1; dreta >= 1; dreta -= 2) {
      if (dreta === 6) { dreta = 5; }
      for (vert = 0; vert < mida; vert++) {
        for (j = 0; j < 2; j++) {
          x = dreta - j;
          amunt = ((dreta + 1) & 2) === 0;
          y = amunt ? mida - 1 - vert : vert;
          if (!mt.fn[y][x] && k < bits.length) { mt.m[y][x] = bits[k]; k++; }
        }
      }
    }
  }

  function mascara(n, x, y) {
    switch (n) {
      case 0: return (x + y) % 2 === 0;
      case 1: return y % 2 === 0;
      case 2: return x % 3 === 0;
      case 3: return (x + y) % 3 === 0;
      case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
      case 5: return x * y % 2 + x * y % 3 === 0;
      case 6: return (x * y % 2 + x * y % 3) % 2 === 0;
      default: return ((x + y) % 2 + x * y % 3) % 2 === 0;
    }
  }

  function penalitzacio(m, mida) {
    var p = 0;
    var x, y, i;
    function linia(get) {
      var punts = 0;
      var cursor = 0;
      var anterior = null;
      var cadena = 0;
      for (cursor = 0; cursor < mida; cursor++) {
        var c = get(cursor);
        if (c === anterior) { cadena++; if (cadena === 5) { punts += 3; } else if (cadena > 5) { punts++; } }
        else { anterior = c; cadena = 1; }
      }
      var s = '';
      for (cursor = 0; cursor < mida; cursor++) { s += get(cursor) ? '1' : '0'; }
      var pos = -1;
      while ((pos = s.indexOf('10111010000', pos + 1)) !== -1) { punts += 40; }
      pos = -1;
      while ((pos = s.indexOf('00001011101', pos + 1)) !== -1) { punts += 40; }
      return punts;
    }
    for (y = 0; y < mida; y++) { p += linia(function (i2) { return m[y][i2]; }); }
    for (x = 0; x < mida; x++) { p += linia(function (i2) { return m[i2][x]; }); }
    for (y = 0; y < mida - 1; y++) {
      for (x = 0; x < mida - 1; x++) {
        if (m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) { p += 3; }
      }
    }
    var foscos = 0;
    for (y = 0; y < mida; y++) { for (x = 0; x < mida; x++) { if (m[y][x]) { foscos++; } } }
    var total = mida * mida;
    i = Math.ceil(Math.abs(foscos * 20 - total * 10) / total) - 1;
    p += Math.max(i, 0) * 10;
    return p;
  }

  function crea(text) {
    var bytes = aBytesUtf8(String(text));
    var v = triaVersio(bytes.length);
    var codewords = codewordsFinals(bytes, v);
    var millor = null;
    var millorPunts = Infinity;
    var n;
    for (n = 0; n < 8; n++) {
      var mt = creaMatriu(v);
      colocaDades(mt, codewords);
      var x, y;
      for (y = 0; y < mt.mida; y++) {
        for (x = 0; x < mt.mida; x++) {
          if (!mt.fn[y][x] && mascara(n, x, y)) { mt.m[y][x] = !mt.m[y][x]; }
        }
      }
      dibuixaFormat(function (px, py, fosc) { mt.m[py][px] = fosc; }, mt.mida, n);
      var punts = penalitzacio(mt.m, mt.mida);
      if (punts < millorPunts) { millorPunts = punts; millor = mt.m; }
    }
    return millor;
  }

  /* SVG amb zona de silenci de 4 moduls. Nomes xifres i els colors rebuts. */
  function svg(matriu, fosc, clar) {
    var n = matriu.length;
    var q = 4;
    var total = n + 2 * q;
    var d = '';
    var x, y;
    for (y = 0; y < n; y++) {
      for (x = 0; x < n; x++) {
        if (matriu[y][x]) { d += 'M' + (x + q) + ' ' + (y + q) + 'h1v1h-1z'; }
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' ' + total + '" width="100%" shape-rendering="crispEdges" role="img" aria-label="Codi QR de configuració">' +
      '<rect width="' + total + '" height="' + total + '" fill="' + clar + '"/>' +
      '<path d="' + d + '" fill="' + fosc + '"/></svg>';
  }

  return { crea: crea, svg: svg };
}());

if (typeof module !== 'undefined') { module.exports = Qr; }
