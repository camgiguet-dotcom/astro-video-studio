# Guide des histoires — The Zodiac Report

## PLANNING QUOTIDIEN (validé) : 4 vidéos par jour

Tarot et horoscope : versions animées v2 validées le 2026-11-29 (rendues par Tarot2 / Horoscope2, mêmes JSON).
Musique de fond automatique (4 ambiances maison libres de droits). Optionnel : `"music": "dreamy" | "lofi" | "mystic" | "sparkle"`.
1. **Horoscope du jour** (`format: "horoscope"`) — exemple : `stories/examples/horoscope-2026-11-30.json`
2. **Classement mystère** (`format: "ranking"`, `mystery: true`) — exemple : `stories/examples/ranking-004-loyal.json`
3. **Everything about [sign]** (`format: "about"`) — exemple : `stories/examples/about-gemini.json`
4. **Cartes de tarot** (`format: "tarot"`) OU un 2e classement mystère (alterner) — exemple : `stories/examples/tarot-couples-001.json`

Fichiers : `stories/queue/<format>-<date ou numéro>-<slug>.json`. Que des vidéos (jamais de carrousels photo).
Tous les signes cités doivent être de vrais signes : aries taurus gemini cancer leo virgo libra scorpio sagittarius capricorn aquarius pisces.

### Horoscope du jour
- Lancer `python3 scripts/sky.py <YYYY-MM-DD>` (date du jour) : n'utiliser QUE ces événements réels (signe de la Lune, entrée de la Lune dans un signe, phase, nouvelle/pleine Lune). Ne jamais inventer d'aspect planétaire.
- 6 signes par vidéo : jour du mois PAIR = partie 1 (aries → virgo), IMPAIR = partie 2 (libra → pisces). `part` = 1 ou 2.
- `date` = "MONDAY · NOV 30" ; `sky` = l'événement en court (ex "🌙 MOON → VIRGO", "🌕 FULL MOON IN GEMINI").
- Scènes : intro (« Your horoscope for <day>. <événement réel>. Find your sign. »), s1…s6 (chaque texte COMMENCE par le nom du signe, puis 1-2 phrases concrètes et positives/intrigantes), outro (« Your sign isn't here? Part two is tomorrow. Follow so you don't miss it. »).
- Chaque signe : `tag` ≤ 20 caractères en MAJUSCULES (SOMEONE IS WAITING, MONEY INCOMING…) + `beat` (un type de mini-scène, voir plus bas), varier les types.

### Everything about [sign] (série 01/12 → 12/12)
- Signe = le suivant dans l'ordre aries→pisces qui n'a pas encore d'« about » dans stories/done (recommencer à aries après pisces). `number` = son numéro (aries 01 … pisces 12).
- Scènes : intro (« Everything about <Sign>. Born between <dates>? This is you. »), id (élément, planète + 3 traits), b1, b2, b3 (3 petites scènes du quotidien), rank (« In our rankings: number one most …, number two …, number three … »), match (« Best match: <A> and <B>. Worst match? <C>. » avec de vrais signes compatibles), outro (« Tag your <Sign> in the comments. »).
- `traits` : 3 courts (≤ 16 car.), le 1er mot de chaque trait doit être prononcé dans la scène id. `beats` : {b1, b2, b3}, chacun un beat ou {"beats":[…]}. `rankings` : 3 lignes {place, label, at}. `match` : {best:[2 signes], worst: signe}.

### Cartes de tarot (style Skyboo)
- Thèmes : couples qui finissent ensemble, duos d'amis inséparables, signes qui vont rencontrer quelqu'un cet hiver, duos à ne jamais mettre ensemble…
- Signes : lancer `python3 scripts/pick_signs.py 2` et utiliser les 6 signes tirés pour former les 3 paires.
- Scènes : intro, p3 (« Number three. <A> and <B>. … »), p2, p1 (indices : « an earth sign and a water sign », SANS dire les signes), reveal (« Did you guess? It's <A> and <B>. »), outro.
- `picks` : rank 3/2/1, `signs` [2], `items` [{at,text}] (≤ 2), `stamp` {at,text} optionnel ; rank 1 : `clues` ["EARTH","WATER"] (mots prononcés dans p1).

## CLASSEMENT (format « ranking »)

Une vidéo = un fichier `stories/queue/<nom>.json`. Pousser le fichier sur GitHub déclenche la fabrication
(GitHub Actions → onglet **Releases** : la vidéo .mp4 + la légende .txt).

**Modèle de référence (à imiter) : `stories/queue|done/ranking-004-loyal.json`** — format MYSTÈRE.
Autres exemples : `stories/ranking-jealous.json` (001), `stories/done/ranking-002-ghost.json`, `ranking-003-petty.json`.

## Ce qui fait percer (analyse des vidéos virales d'AstroFlash et Skyboo, 100K–1,6M vues)

0. **ACCROCHE DÈS LA 1re SECONDE** : la première phrase dit directement le trait, de façon forte et émotionnelle (« The three signs who will never betray you. », « These 3 signs fall in love way too fast. », « Never lie to these 3 signs. »). JAMAIS « Official ranking » ni une intro neutre au début.
1. **Le n°1 est un MYSTÈRE** (`"mystery": true`) : on ne dit pas le signe, on donne 3 indices (élément, mode,
   planète) puis on raconte, et on révèle à la toute fin (« So... did you guess? It's... Taurus. »).
   Les gens regardent jusqu'au bout pour vérifier et commentent « je l'avais trouvé ». À utiliser dans ~4 vidéos sur 5.
2. **Les traits POSITIFS font le plus de vues** (fidèles 369K, charmeurs 377K, romantiques 294K, protecteurs 142K,
   gentils 138K, chanceux 134K, « ont toujours raison » 910K, têtus 1,6M, jaloux 1,5M, drôles 1,1M).
   Mélanger : ~3 traits flatteurs pour 2 traits taquins (jealous, stubborn, petty, dramatic...).
3. **Plusieurs mini-scènes par signe** (`beats`), jamais une seule image fixe.
4. Faux signe au n°2 (« No, wait »), appels à l'action au milieu (affichés automatiquement).
5. Durée visée 40-55 s.

## Choix des signes (OBLIGATOIRE)

Ne jamais choisir les signes soi-même : lancer `python3 scripts/pick_signs.py 5` et utiliser EXACTEMENT
les signes tirés (rank3, rank2 + son faux signe, rank1) pour chaque vidéo. Le tirage favorise les signes peu
utilisés et interdit de refaire un trio déjà vu. Écrire ensuite une histoire qui colle à ces signes
(choisir le trait en fonction des signes tirés pour que ce soit crédible).

## Format

```json
{
  "format": "ranking", "series": "OFFICIAL RANKING", "number": "005", "mystery": true,
  "title": ["THE 3", "MOST LOYAL", "SIGNS"],
  "trait": "LOYALTY LEVEL",
  "voice": "af_heart", "speed": 1.05,
  "caption": "<légende courte + 1 emoji>",
  "hashtags": ["#astrology", "#zodiacsigns", "..."],
  "ranks": [
    {"rank": 3, "sign": "<signe>", "level": 3, "prop": {"beats": [ ...2 scènes... ]}},
    {"rank": 2, "sign": "<signe>", "fake": "<faux signe>", "level": 4, "prop": {"beats": [ ...2 scènes... ]}},
    {"rank": 1, "sign": "<signe>", "level": 5, "prop": {"beats": [ ...3 scènes... ]}}
  ],
  "scenes": [
    {"id": "intro",   "text": "<ACCROCHE directe sur le trait, ex: The three signs who will never betray you.> And number one... is a secret."},
    {"id": "r3",      "text": "Number three... <Sign>."},
    {"id": "r3story", "text": "<2-3 phrases concrètes>"},
    {"id": "r2",      "text": "Number two... <Fake>? No, wait. <Sign>."},
    {"id": "r2story", "text": "..."},
    {"id": "r1",      "text": "And number one... is classified. Let's see if you can guess."},
    {"id": "r1clues", "text": "A <fire/earth/air/water> sign. <Cardinal/Fixed/Mutable>. Ruled by <Planet>."},
    {"id": "r1story", "text": "<3 phrases SANS jamais dire le signe>"},
    {"id": "reveal",  "text": "So... did you guess? It's... <Sign>."},
    {"id": "outro",   "text": "Write your sign in the comments. Part two tomorrow."}
  ]
}
```

Sans mystère (`"mystery": false`) : pas de `r1clues` ni `reveal`, et `r1` = « And number one... obviously. <Sign>. ».

Signes : aries taurus gemini cancer leo virgo libra scorpio sagittarius capricorn aquarius pisces.
Indices exacts à utiliser dans `r1clues` (le mot doit être prononcé tel quel) :
aries fire/cardinal/Mars · taurus earth/fixed/Venus · gemini air/mutable/Mercury · cancer water/cardinal/Moon ·
leo fire/fixed/Sun · virgo earth/mutable/Mercury · libra air/cardinal/Venus · scorpio water/fixed/Pluto ·
sagittarius fire/mutable/Jupiter · capricorn earth/cardinal/Saturn · aquarius air/fixed/Uranus · pisces water/mutable/Neptune.

## Mini-scènes (`beats`)

Chaque beat démarre quand le mot `at` est prononcé (le 1er beat démarre tout seul). `at`, `stampAt`, `starAt`,
`envelopeAt`, `bubble.at` = un mot qui apparaît LITTÉRALEMENT dans le texte `rNstory` du même rang.

Dessin au trait (fond sombre, se dessine à l'écran) :
- `{"type":"person","mood":"happy|angry|smug|sad|neutral","glow":true,"bubble":{"at":"same","text":"..."}}`
- `{"type":"spotlight","mood":"smug","bubble":{"at":"...","text":"..."}}` — perso sous un projecteur
- `{"type":"crowd","n":4,"star":4,"starAt":"defend","starMood":"angry","bubble":{"at":"...","text":"..."}}` — un perso de la foule s'allume en doré
- `{"type":"door","envelopeAt":"gone","items":[{"at":"gone","text":"..."}]}` — porte + enveloppe (« il est parti »)
- `{"type":"form","title":"NEW BEST FRIEND","kicker":"APPLICATION","stamp":"DENIED","stampAt":"never"}` — formulaire tamponné (+ secousse)
- `{"type":"cards","cards":[{"at":"...","emoji":"🦁","label":"LEO"},{"at":"...","emoji":"💌","label":"YOU"}],"stamp":"40 YEARS","stampAt":"..."}` — cartes de tarot qui se retournent

Objets du quotidien :
- `{"type":"chat","title":"Leo ♌","items":[{"at":"hey","text":"heyyy","me":false},{"at":"seen","text":"seen ✓","me":true}]}`
- `{"type":"phone","title":"3:00","sub":"SUNDAY · AM","items":[{"at":"liked","text":"👀 Checked who liked your photo"}]}`
- `{"type":"list","title":"VIRGO'S NOTES","items":[{"at":"dishes","text":"dishes: wrong"}]}` (3 lignes max)
- `{"type":"calendar","title":"MARCH","sub":"14","circleAt":"date","items":[{"at":"time","text":"8:42 PM"}]}`
- `{"type":"emoji","hero":"👻","items":[{"at":"gone","text":"Last seen: 2019"}]}`

Varier les types : au moins 4 types différents par vidéo. Textes de bulles/notes ≤ 22 caractères.


## RYTHME (validé 2026-11-30 : « c'était lent à mort »)
- Le moteur accélère déjà la voix de 18 %. À l'écriture : phrases de 3 à 8 mots, JAMAIS de « ... » (ça crée des blancs), pas d'intro molle.
- HOOK CHOC dans la toute première phrase (< 2 s) : promesse forte, curiosité ou provocation (« Never lie to these 3 signs. », « Ces 3 signes ne te lâcheront jamais. »).
- Chaque rNstory : 2 phrases courtes max + 2-3 beats qui changent vite. Viser 30-40 s au total.
- Lignes de rang : « Number three. Leo. » / « Numéro trois. Le Lion. » (pas de points de suspension).

## THÈME VISUEL
Tout est rendu dans le thème « Cosmic » (ciel de nuit, verre, néons, constellations, boule de cristal) : rien à faire côté JSON.

## VERSION FRANÇAISE (TikTok) : 2 vidéos par jour
- Mêmes formats et même JSON + `"lang": "fr"` ; fichiers préfixés `fr-` : `stories/queue/fr-horoscope-<YYYY-MM-DD>.json` et `stories/queue/fr-ranking-<NNN>-<slug>.json` (numérotation FR séparée, voir stories/done/fr-ranking-*).
- Exemples de référence : `stories/examples/fr-ranking-001-fideles.json`, `stories/examples/fr-horoscope-2026-11-30.json`.
- ADAPTER, ne pas traduire : tutoiement, humour/second degré français, références de la vie en France (groupe WhatsApp de la famille, resto du dimanche, boulot, métro, vacances). Accroches qui marchent en France (« Les 3 signes les plus… », « Écris ton signe en commentaire »).
- Noms des signes à PRONONCER en français : Bélier, Taureau, Gémeaux, Cancer, Lion, Vierge, Balance, Scorpion, Sagittaire, Capricorne, Verseau, Poissons (le JSON garde les clés anglaises : "sign": "leo").
- Indices du n°1 en français, mots exacts : feu/terre/air/eau ; cardinal/fixe/mutable ; Mars, Vénus, Mercure, Lune, Soleil, Pluton, Jupiter, Saturne, Uranus, Neptune.
- `title`, `trait`, `tag`, bulles, notes : en français. `date` horoscope ex. « MARDI · 1 DÉC », `sky` ex. « 🌙 LUNE → BALANCE ».
- Le classement FR peut avoir d'autres signes/traits que l'anglais du jour (nouveau tirage pick_signs.py).

## Sous-titres (clairs, sans bug)

- Ils sont générés automatiquement (3 mots max, coupés à chaque ponctuation). Pour qu'ils soient nets : phrases courtes avec une ponctuation claire (points, virgules), pas de tirets ni de parenthèses dans le texte parlé, nombres écrits en chiffres simples ou en mots sans trait d'union (« twenty one »).
- Rien d'important à l'écran dans la bande des sous-titres (bas de l'écran) : le moteur s'en charge, ne pas mettre de texte très long dans les étiquettes.

## Règles d'écriture

- SOUS-TITRES TRÈS CLAIRS : phrases courtes, mots simples, pas de suites de chiffres ni d'abréviations bizarres, ponctuation normale ; écrire les nombres en toutes lettres seulement s'ils sont courts. Les sous-titres s'affichent par groupes de 3 mots, toujours au premier plan.

- Hook dans les 2 premières secondes.
- Situations concrètes du quotidien (textos, ex, 3 h du matin, groupe d'amis, resto, boulot, argent), jamais des généralités.
- Phrases courtes, anglais parlé, humour taquin, jamais méchant.
- Signes = ceux du tirage (scripts/pick_signs.py) ; ne jamais réutiliser un trait déjà fait (regarder stories/done).
- Que des vidéos (pas de carrousels photo).
- Titre = 3 lignes, ligne du milieu ≤ 18 caractères.
