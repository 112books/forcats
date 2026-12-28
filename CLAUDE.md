# Forcats — notes per a qui hi treballi

Aplicació web instal·lable (PWA) per a la cambra fosca: quadern de revelats i forçats de
negatiu, amb cronòmetre i sons. Feta amb HTML, CSS i JavaScript, sense cap dependència i
sense cap servidor. Llicència MIT.

El `README.md` explica què fa l'app i com connectar-hi el repositori de receptes. Aquest
fitxer són les convencions per tocar el codi sense trencar res.

## Regles que no es negocien

- **Cap dependència.** Ni npm, ni bundler, ni llibreries. Es carrega amb `<script>` i prou.
- **Cap servidor.** Tot passa al navegador. L'única xarxa que es fa servir és
  `api.github.com`, i la CSP de `index.html` ho tanca a
  `connect-src 'self' https://api.github.com`.
- **Cap secret al repo.** El token de GitHub viu al navegador de qui el fa servir, mai aquí.
  El repo és públic: res de rutes locals, noms de clients ni configuracions privades.
- **Tot en català**: interfície, comentaris i noms de funcions i variables. És el que fa que
  el codi es pugui llegir sense traduir-lo mentalment.

## Mapa dels fitxers

| Fitxer | Què hi ha |
|---|---|
| `index.html` | L'esquelet: capçalera, `<main>` buit que omple `app.js` i peu amb la signatura |
| `estil.css` | Tot l'estil, amb variables CSS. Interfície negra i vermella |
| `js/app.js` | La interfície: la llista de fitxes, la fitxa, la connexió i la pantalla de revelat |
| `js/cadena.js` | La cadena de passos del revelat i el calendari dels avisos sonors |
| `js/cronometre.js` | El comptador: tot es calcula a partir de l'hora, mai amb comptadors |
| `js/dades.js` | El model de fitxa i la fusió de dues llistes |
| `js/sync.js` | Llegir, fusionar, desar en local i pujar si cal |
| `js/github.js` | El client de l'API de continguts de GitHub |
| `js/magatzem.js` | El magatzem local amb IndexedDB |
| `js/enllac.js` | La configuració dins del fragment `#cfg=` de la URL (per al QR) |
| `js/qr.js` | Generador de codis QR propi, sense dependències |
| `js/sons.js` | El motor de so: Web Audio i, si no n'hi ha, un WAV incrustat |
| `js/vigilancia.js` | Mantenir la pantalla encesa mentre es revela |
| `sw.js` | El service worker: l'app funciona sense connexió |

## En tocar el codi

- Si afegeixes un fitxer o un recurs, afegeix-lo a `FITXERS` de `sw.js` i apuja `VERSIO`
  (`forcats-v9` → `forcats-v10`). Si no ho fas, qui ja tingui l'app instal·lada no el veurà.
- Els mòduls de lògica pura (`cadena`, `cronometre`, `dades`, `enllac`, `sync`, `qr`) no
  toquen el DOM i reben per paràmetre el que necessiten, així es poden provar amb Node sense
  navegador. Mantén-ho així: si una funció necessita el DOM, va a `app.js`.
- Els sons i la vigilància són còpies del rellotge de laboratori: dos camins, un de modern i
  un de reserva. Si toques un, comprova l'altre.
- Per provar-ho en local cal un servidor estàtic (`python3 -m http.server 8080` i obre
  `http://localhost:8080`): el service worker i IndexedDB no funcionen amb `file://`.
- El peu de pàgina porta l'enllaç **Powered by LinuxBCN.com** cap a la fitxa del projecte.
  És la signatura del projecte i es queda.

## Traduccions

Ara mateix l'app és només en català: els textos són dins `index.html` i, sobretot, dins
`js/app.js`. No hi ha cap capa d'idiomes i el `<html lang="ca">` és fix.

Si algun dia s'hi volen afegir idiomes, el camí més curt i sense dependències és aquest:

1. Crea `js/textos.js` amb un objecte per idioma
   (`{ ca: { 'quadern.titol': 'Quadern', … }, en: { … } }`) i una funció `t(clau)` que torni
   el text de l'idioma actiu i, si en falta, el del català.
2. Substitueix els literals de `js/app.js` per `t('…')`.
3. L'idioma actiu surt de `navigator.language` el primer cop i es desa a `localStorage`, amb
   un selector a la capçalera per canviar-lo a mà.
4. Posa l'idioma a `<html lang>` i tradueix també `manifest.json` (`name`, `short_name`) i
   les `<meta>` de descripció i títol.
5. Afegeix `js/textos.js` a `FITXERS` de `sw.js` i apuja `VERSIO`.

Mentrestant, si només cal una altra llengua per a una persona concreta, val més fer una copia
del repo i traduir-la allà que no pas ficar mitja capa d'idiomes a mitges.
