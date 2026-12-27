<img src="icones/logo.svg" width="72" height="72" alt="Logo de Forçats">

# Forçats

**Quadern de revelats i forçats de negatiu per a la cambra fosca**: desa les teves
combinacions provades, calcula els passos forçats, apunta els resultats i revela amb
cronòmetre i sons.

[![Llicència: MIT](https://img.shields.io/badge/llic%C3%A8ncia-MIT-ff3b30)](LICENCIA)
[![Sense dependències](https://img.shields.io/badge/depend%C3%A8ncies-cap-ff3b30)]()
[![Sense servidor](https://img.shields.io/badge/servidor-no%20cal-ff3b30)]()

Aplicació web instal·lable (PWA) feta amb HTML, CSS i JavaScript sense cap dependència
ni cap servidor. Funciona sense connexió un cop carregada.

- Aplicació: <https://forcats.linuxbcn.com/>
- Fitxa del projecte: <https://linuxbcn.com/ca/projectes/forcats/>

## Per què

Quan revelem negatius, el punt de partida sol ser el Massive Dev Chart de Digital Truth:
permet començar a revelar quasi qualsevol pel·lícula amb quasi qualsevol revelador. Però
no està pensat per desar les **receptes pròpies**: què hem provat, amb quin resultat i què
canviaríem la propera vegada.

Forçats no substitueix aquestes fonts, les complementa: hi anotes les teves fórmules i
experimentacions, ben ordenades, perquè no es perdin.

## Què fa

- **El quadern.** Cada fitxa desa pel·lícula, revelador, dilució, ISO de disparar i ISO a
  revelar, temps, temperatura, agitació i notes, amb l'estat (provada o pendent). Els
  reveladors i les dilucions surten de les fitxes que ja tens.
- **Passos forçats.** Calcula quants passos has forçat (o estirat) cada combinació a
  partir de l'ISO de disparar i l'ISO a revelar, en tercs de pas: de 400 a 1600 és +2, de
  125 a 400 és +1⅔.
- **Comentaris de resultats.** Dins de cada fitxa pots afegir comentaris amb data:
  densitat, contrast, gra, llum dura o suau, què rebaixaries o allargaries.
- **Revela amb cronòmetre i sons.** Tria una fitxa i prem *Revelar*: l'app guia la cadena
  de 6 passos (revelat, stop, fixat, rentat, humectant, assecat). Durant el revelat, un
  tic cada segon el primer minut; després només els 10 primers segons de cada minut, amb
  un avís suau 5 segons abans. Un senyal a cada canvi de pas.
- **Interfície negra i vermella**, com la llum de seguretat, amb la pantalla sempre encesa
  (la vigilància evita que s'apagui mentre reveles).
- **Sense connexió.** Service worker amb estratègia *stale-while-revalidate* per als
  fitxers de l'app.

## Sincronitzar les receptes entre aparells

Les fitxes viuen en un **repositori privat de GitHub** (per defecte
`112books/forcats-dades`, fitxer `forcats.json`), de manera que no cal cap servidor
propi: l'app parla directament amb l'API de continguts de GitHub.

A la pantalla de connexió hi poses propietari, repo i un **token** amb accés a aquell
repo. El token es desa al navegador i, per passar la configuració a un altre aparell, es
pot generar un **QR** que el porta dins el fragment de la URL (`#cfg=...`): el fragment
no s'envia mai a cap servidor.

La sincronització és: llegir condicional (ETag) → fusionar → desar en local (IndexedDB) →
pujar si cal. Els errors de xarxa no perden res: es queda el que hi ha en local.

## Privacitat

- Cap servidor propi ni telemetria: l'app és estàtica.
- Les receptes són teves i viuen al teu repo privat de GitHub i a l'IndexedDB del
  navegador.
- Les úniques peticions externes són les de l'API de GitHub per sincronitzar (la política
  CSP ho restringeix a `api.github.com`).
- El token no surt del navegador. El QR sí que el conté: no el comparteixis ni en facis
  captures.

## Estructura

```
index.html          estructura de la pantalla
estil.css           estil (només negre i vermell)
manifest.json       manifest de la PWA
sw.js               service worker (funcionament sense connexió)
icones/             icones i logo
js/
  app.js            interfície: llista, fitxa i connexió
  dades.js          model de fitxa i fusió (lògica pura, sense DOM)
  cadena.js         cadena de passos i calendari de sons (lògica pura)
  cronometre.js     cronòmetre: tot per hora, no per comptador
  sons.js           motor de so (Web Audio i, si no, WAV incrustat)
  magatzem.js       magatzem local (IndexedDB)
  github.js         client de l'API de continguts de GitHub
  sync.js           sincronització: llegir → fusionar → desar → pujar
  enllac.js         enllaç de configuració per al QR (`#cfg=...`)
  qr.js             generador de QR propi, sense dependències
  vigilancia.js     pantalla sempre encesa mentre es revela
```

Les mòduls de `js/` són *globals* (res de mòduls ni empaquetadors) i les peces de
lògica pura (`dades`, `cadena`, `cronometre`, `enllac`, `qr`) funcionen també a Node,
on es poden provar sense navegador.

## Provar-ho en local

```bash
python3 -m http.server 8000
# i obre http://localhost:8000/
```

Per provar el service worker cal `localhost` o HTTPS.

## Publicar-ho (còpia estàtica)

L'app no té cap pas de compilació: els fitxers d'aquest repo es pengen tal qual en un
directori del servidor web (a LinuxBCN, `www/forcats/`), que queda exclòs de la
sincronització del web principal.

## Llicència

MIT. Veure [LICENCIA](LICENCIA).
