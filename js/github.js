/* Forçats - client de l'API de continguts de GitHub
   Llegeix i escriu un fitxer JSON (llista de fitxes) d'un repo privat.
   fetchFn s'injecta (el fetch del navegador o un fals a les proves).
   Els errors es rebutgen com a {motiu}. */

var Github = (function () {
  'use strict';

  function url(cfg) {
    return 'https://api.github.com/repos/' + cfg.propietari + '/' + cfg.repo +
      '/contents/' + (cfg.ruta || 'forcats.json');
  }

  function urlRepo(cfg) {
    return 'https://api.github.com/repos/' + cfg.propietari + '/' + cfg.repo;
  }

  function capcaleres(cfg, extra) {
    var h = {
      'Authorization': 'Bearer ' + cfg.token,
      'Accept': 'application/vnd.github+json'
    };
    var k;
    for (k in extra) { if (extra.hasOwnProperty(k)) { h[k] = extra[k]; } }
    return h;
  }

  function codifica(text) { return btoa(unescape(encodeURIComponent(text))); }
  function descodifica(b64) { return decodeURIComponent(escape(atob(b64))); }

  /* Fa la crida i tradueix els errors de xarxa i d'autoritzacio. */
  function crida(fetchFn, adreca, opcions) {
    return fetchFn(adreca, opcions).then(null, function () {
      return Promise.reject({ motiu: 'sense-connexio' });
    }).then(function (res) {
      if (res.status === 401 || res.status === 403) {
        return Promise.reject({ motiu: 'no-autoritzat' });
      }
      return res;
    });
  }

  function llegeix(cfg, fetchFn, etag) {
    var extra = {};
    if (etag) { extra['If-None-Match'] = etag; }
    return crida(fetchFn, url(cfg), { method: 'GET', cache: 'no-cache', headers: capcaleres(cfg, extra) })
      .then(function (res) {
        if (res.status === 304) {
          return { canviat: false, fitxes: null, sha: null, etag: etag };
        }
        if (res.status === 404) {
          /* El 404 pot voler dir "el fitxer encara no existeix" (primer us) o be
             "repo mal escrit / el token no hi te acces": GitHub respon 404 en tots dos. */
          return crida(fetchFn, urlRepo(cfg), { method: 'GET', cache: 'no-cache', headers: capcaleres(cfg, {}) })
            .then(function (r) {
              if (r.status === 404) { return Promise.reject({ motiu: 'repo-inaccessible' }); }
              return { canviat: true, fitxes: [], sha: null, etag: null };
            });
        }
        if (!res.ok) { return Promise.reject({ motiu: 'error', estat: res.status }); }
        return res.json().then(function (cos) {
          var fitxes;
          try {
            fitxes = JSON.parse(descodifica(cos.content));
          } catch (e) {
            return Promise.reject({ motiu: 'dades-corruptes' });
          }
          if (!Array.isArray(fitxes)) { return Promise.reject({ motiu: 'dades-corruptes' }); }
          return { canviat: true, fitxes: fitxes, sha: cos.sha, etag: res.headers.get('etag') };
        });
      });
  }

  function escriu(cfg, fetchFn, fitxes, sha) {
    var cos = {
      message: 'Actualitza ' + (cfg.ruta || 'forcats.json'),
      content: codifica(JSON.stringify(fitxes, null, 2))
    };
    if (sha) { cos.sha = sha; }
    return crida(fetchFn, url(cfg), {
      method: 'PUT',
      headers: capcaleres(cfg, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(cos)
    }).then(function (res) {
      if (res.status === 409 || res.status === 422) {
        return Promise.reject({ motiu: 'conflicte' });
      }
      if (res.status === 404) { return Promise.reject({ motiu: 'repo-inaccessible' }); }
      if (!res.ok) { return Promise.reject({ motiu: 'error', estat: res.status }); }
      return res.json().then(function (r) { return { sha: r.content.sha }; });
    });
  }

  return { llegeix: llegeix, escriu: escriu };
}());

if (typeof module !== 'undefined') { module.exports = Github; }
