# Guide des histoires — format PORTRAIT (néon, style MindLoop) — depuis le 2026-12-01

Planning : **4 vidéos par jour, une de chaque variante** (portrait, each-sign, ranking, pov). Anglais uniquement.
Modèles à imiter EXACTEMENT (forme JSON) : `stories/examples/portrait-*.json`.
Analyse du modèle viral : `research/` n'est pas dans le dépôt ; retenir les règles ci-dessous.

## Ce qui fait marcher ce format (mesuré sur @mindloop65, 1,1M vues)
- Accroche-contradiction dès les 3 premiers mots : « Scorpios don't trust you yet. They're studying you. »
- Détails ULTRA concrets du quotidien (SMS, 3 a.m., la fête, le trajet retour, l'anniversaire oublié). Jamais de généralités.
- Validation émotionnelle : « People call them X, Y, Z. They're not. They just… » (le signe a l'air de… mais en vrai…).
- Phrases courtes, 6 à 12 mots, une idée par phrase. Ton intime, 3e personne (« they ») sauf la variante pov (« you »).
- Toujours un appel à commenter (« comment your birthday » / « comment your sign ») puis « follow ».
- Durée visée : 18 à 40 s.

## Champs communs
```
{ "format": "portrait", "variant": "portrait|each-sign|ranking|pov", "sign": "<signe>" (portrait et pov),
  "gap": 0.2, "tight": true, "title": "…", "caption": "… (1 ligne + 1 emoji max)", "hashtags": ["#…" x4],
  "scenes": [ { "id", "scene", "text", "accent": [mots en rose], … } ] }
```
- `accent` : 1 à 2 mots par scène, recopiés EXACTEMENT du texte (nom du signe + mot émotionnel).
- Le validateur refuse un mot d'`accent`, de `beats` ou de `labels` absent du texte de sa scène.
- N'utilise pas de chiffres dans les mots-déclencheurs (« three » est réécrit « 3 » par la reconnaissance vocale).

## Scènes disponibles (`scene`)
| scene | rôle | champs |
|---|---|---|
| `vignette` | une phrase illustrée par une mini-scène | `prop`, `beats` [mot1, mot2], `say` (textes à l'écran, optionnel), `sign` (si variante each-sign/ranking) |
| `scan` | accroche portrait : viseur + carte PROFILE | — |
| `crowdscan` | il « lit » la foule | — (mot « hello » optionnel) |
| `memory` | carnet qui se remplit, SAVED | mots « smile » et « every » si possible |
| `labels` | étiquettes collées : « People call them A, B, C. » | `labels` [A, B, C] |
| `flash` | « They're not. » (flash + saut) | le texte doit contenir « not » |
| `loud` | ondes + jauge x10 | mots « everything » et « louder » si possible |
| `intro12` | accroche each-sign : les 12 symboles + cœur brisé | le texte contient « hurt » ou mettre le mot fort en accent |
| `podium` | accroche ranking : 3 podiums « ? » | — |
| `pov` | accroche pov : « YOU » + le signe + cœur | `beats` [mot] (le cœur apparaît sur ce mot) |
| `wheel` | roue du zodiaque + bulle qui se tape | le texte DOIT dire « comment » ; `bubble` (≤ 20 caractères) |
| `finale` | foule, clic FOLLOW, faisceau + constellation | le texte DOIT dire « follow » ; finir sur « one » si possible |

## Mini-scènes (`prop` d'une vignette) — choisir celle qui illustre LITTÉRALEMENT la phrase
`beats[0]` = premier déclencheur, `beats[1]` = le moment fort. `say` = textes affichés (≤ 18 caractères chacun).
| prop | ce qu'on voit | say |
|---|---|---|
| fire | il prend feu sur beats[0], s'éteint sur beats[1] (colère) | — |
| mute | haut-parleur coupé, tampon sur beats[1] | [tampon] |
| night | « HAHA! » puis la nuit tombe, 3:00 AM, « ? » qui s'accumulent | [bulle] |
| rain | nuage de pluie, message reçu sur beats[1] | [message] |
| fine | bulle « I'M FINE :) » qui se fissure sur beats[1] | [bulle] |
| list | liste de ✗ qui se remplit | [titre de la liste] |
| balance | bascule qui se stabilise (paix, compromis) | — |
| eye | œil qui observe, tampon sur beats[1] | [tampon] |
| trip | avion + carte d'embarquement, il s'en va sur beats[1] | [ligne de la carte] |
| work | graphique qui monte, tampon sur beats[1] | [tampon] |
| block | clic sur BLOCK (beats[0]), raison sur beats[1] | [raison] |
| playlist | playlist triste + notes de musique | [3 à 5 titres] |
| phone | conversation : message reçu (beats[0]) / réponse (beats[1]) | [message, réponse, en-tête] |
| heart | cœur qui grossit puis bat | [étiquette de la jauge] |
| door | il passe la porte et disparaît sur beats[1] | [étiquette, état final, état initial] |
Varie les props : jamais deux fois le même dans une vidéo (sauf each-sign où 12 props différents sont obligatoires).

## Les 4 variantes (structure imposée)
1. **portrait** (un signe, ~20-30 s) — fichier `portrait-<sign>-<slug>.json`
   scan → 1 à 3 scènes parmi crowdscan/memory/vignette → labels → flash → loud ou vignette → wheel (« <Sign>, comment your birthday. ») → finale (« And if this was you, follow. You're not the only one. »)
2. **each-sign** (les 12 signes, ~35-40 s) — fichier `each-sign-<slug>.json`
   intro12 (« Here's what each sign does when … ») → 12 vignettes aries→pisces (une phrase de 6-9 mots chacune, `sign` renseigné, 12 props tous différents) → wheel (« Which one are you? Comment your sign. ») → finale (« And follow for part two. »)
3. **ranking** (top 3, ~20 s) — fichier `top3-<slug>.json`
   podium (« These three signs … ») → 3 vignettes avec `rank` 3, 2, 1 et `sign` (« Number three, Capricorn. … »), la n°1 avec `"reveal": true` et commençant par « And number one, » → wheel (« Is your sign on the list? Comment below. ») → finale
4. **pov** (un signe, ~15-25 s) — fichier `pov-<sign>-<slug>.json`, `"sign"` au niveau racine
   pov (« POV, you're dating a Leo. ») → 3 ou 4 vignettes à la 2e personne (« Every photo you take, they need to see it first. ») → wheel (« Leos, comment if this is you. ») → finale

## Choix des signes et des thèmes
- portrait et pov : `python3 scripts/pick_signs.py 1` → prendre le signe `rank1` pour portrait et `rank3` pour pov (jamais le même signe 2 jours de suite).
- ranking : utiliser les 3 signes tirés par `python3 scripts/pick_signs.py 1` (rank3, rank2, rank1 ; ignorer « fake »).
- Lire `stories/done/` et `stories/queue/` : ne jamais réutiliser un thème (« when you hurt them », « never text first »…).
- Thèmes qui marchent : relations, textos, jalousie, colère, rupture, amitié, le signe incompris, ce qu'ils cachent, 3 a.m.
- Traits flatteurs 2 fois sur 3, taquins sinon. Jamais méchant.
