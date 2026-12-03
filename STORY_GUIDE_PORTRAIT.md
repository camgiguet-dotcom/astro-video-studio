# Guide des histoires — format PORTRAIT (néon, style MindLoop) — depuis le 2026-12-01

Planning (validé par Camille le 2026-12-03) : **4 vidéos par jour**, each-sign, pov, month, et portrait OU mystery un jour sur deux (liste donnée par `python3 scripts/pick_concepts.py`). Anglais uniquement. **ARRÊTÉS, ne plus en écrire : horoscope, top3, flags (red/green flag).** Plus de tarot, d'about ni de compatibilité de couple.
Modèles à imiter EXACTEMENT (forme JSON) : `stories/examples/portrait-*.json`.
Analyse du modèle viral : `research/` n'est pas dans le dépôt ; retenir les règles ci-dessous.

## Ce qui fait marcher ce format (mesuré sur @mindloop65, 1,1M vues)
- Accroche-contradiction dès les 3 premiers mots : « Scorpios don't trust you yet. They're studying you. »
- Détails ULTRA concrets du quotidien (SMS, 3 a.m., la fête, le trajet retour, l'anniversaire oublié). Jamais de généralités.
- Validation émotionnelle : « People call them X, Y, Z. They're not. They just… » (le signe a l'air de… mais en vrai…).
- Phrases courtes, 6 à 12 mots, une idée par phrase. Ton intime, 3e personne (« they ») sauf la variante pov (« you »).
- Toujours un appel à commenter (« comment your birthday » / « comment your sign ») puis « follow ».
- **Durée OBLIGATOIRE : 25 à 35 s = 80 à 115 mots au total** (la voix finale dit ~3,1 mots/s). Le validateur refuse en dehors. Demande de Camille le 2026-12-01 : 16-19 s, c'est trop court. Si une variante est trop courte, ajouter des vignettes (portrait/pov/flags/month : 5 à 7 vignettes ; top3/mystery : 2 phrases par rang ; horoscope : phrases de 10-12 mots).

## Champs communs
```
{ "format": "portrait", "variant": "portrait|each-sign|ranking|pov|horoscope|flags|month", "sign": "<signe>" (portrait et pov),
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
| `loud` | ondes + jauge x10 | conseillé : dire « everything » puis « louder » (sans eux, les repères sont automatiques) |
| `intro12` | accroche each-sign : les 12 symboles + cœur brisé | le texte contient « hurt » ou mettre le mot fort en accent |
| `podium` | accroche ranking : 3 podiums « ? » | — |
| `pov` | accroche pov : « YOU » + le signe + cœur | `beats` [mot] (le cœur apparaît sur ce mot) |
| `sky` | accroche horoscope : la vraie lune du jour + date + événement | rien dans la scène ; à la racine : `date` (« WED · DEC 2 »), `sky` (« MOON → LIBRA », ≤ 16 car.), `moon_phase` (= degrés de sky.py / 360) |
| `slot` | machine à sous du n°1 : faux signe, « CHANGE OF MIND », vrai signe | `sign` (vrai), `fake` ; texte : « And number one is <Fake>? Wait. Change of mind. It's <Sign>. » (fake AVANT sign, dire « change ») |
| `flags` | accroche red/green flag : drapeau rouge + drapeau vert + le signe | — |
| `month` | accroche mois de naissance : page de calendrier | à la racine : `month` (anglais minuscule), `day` (jour surligné) |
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

5. **horoscope — ARRÊTÉ le 2026-12-03, NE PLUS EN ÉCRIRE** (ancien format) — fichier `horoscope-<AAAA-MM-JJ>.json`, `"variant": "horoscope"`
   Lancer `python3 scripts/sky.py $(date -u +%F)` et n'utiliser QUE ces vrais événements. sky → 6 vignettes (aries→virgo si jour pair, libra→pisces si impair), chacune avec `sign`, `prop`, `beats`, et `tag` = la prédiction en 2-3 mots (≤ 18 car., ex. « A REPLY IS COMING ») → wheel (« Libra to Pisces, you're tomorrow. Comment your sign. ») → finale.
6. **mystery** (classement mystère machine à sous, ~22 s) — fichier `mystery-<nnn>-<slug>.json` (nnn = plus grand numéro existant + 1), `"variant": "ranking"`
   podium → vignettes rank 3 et 2 → scène `slot` (le n°1 : `sign` + `fake`) → une vignette `rank` 1 qui explique (sans `reveal`) → wheel → finale. Signes : `python3 scripts/pick_signs.py 1` (rank3, rank2, rank1 et fake).
7. **flags** (red flag / green flag d'un signe, ~20 s) — fichier `flags-<sign>-<slug>.json`, `"variant": "flags"`, `"sign"` à la racine
   flags (« Dating a <Sign>. Red flags and green flags. ») → 4 vignettes qui alternent `"flag": "red"` / `"green"`, texte commençant par « Red flag. » / « Green flag. » → wheel (« <Sign>s, comment your best green flag. ») → finale. Red flags taquins, jamais méchants.
8. **month** (mois de naissance, ~20 s) — fichier `month-<month>-<slug>.json`, `"variant": "month"`, `"month"` + `"day"` à la racine, AUCUN signe
   month (accroche-contradiction « <Month> babies … ») → 2 ou 3 vignettes → labels → flash → 1 vignette → wheel (« <Month> babies, comment your birthday. », bubble = « <MONTH> <jour> ») → finale. Changer de mois à chaque fois : prendre un mois jamais fait ; quand les 12 sont faits, reprendre le plus ancien avec un thème et des phrases entièrement nouveaux.

## Choix des signes et des thèmes
- portrait et pov : `python3 scripts/pick_signs.py 1` → prendre le signe `rank1` pour portrait et `rank3` pour pov (jamais le même signe 2 jours de suite).
- ranking : utiliser les 3 signes tirés par `python3 scripts/pick_signs.py 1` (rank3, rank2, rank1 ; ignorer « fake »).
- Lire `stories/done/` et `stories/queue/` : ne jamais réutiliser un thème (« when you hurt them », « never text first »…).
- Thèmes qui marchent : relations, textos, jalousie, colère, rupture, amitié, le signe incompris, ce qu'ils cachent, 3 a.m.
- Traits flatteurs 2 fois sur 3, taquins sinon. Jamais méchant.
