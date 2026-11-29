# Guide des histoires — format « The Zodiac Report »

Une vidéo = un fichier `stories/queue/<nom>.json`. Pousser le fichier sur GitHub déclenche la fabrication
(GitHub Actions → onglet **Releases** : la vidéo .mp4 + la légende .txt).

**Modèle de référence (à imiter) : `stories/queue|done/ranking-004-loyal.json`** — format MYSTÈRE.
Autres exemples : `stories/ranking-jealous.json` (001), `stories/done/ranking-002-ghost.json`, `ranking-003-petty.json`.

## Ce qui fait percer (analyse des vidéos virales d'AstroFlash et Skyboo, 100K–1,6M vues)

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
    {"id": "intro",   "text": "Official ranking. The three most <trait> signs. And number one is a secret."},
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

## Règles d'écriture

- Hook dans les 2 premières secondes.
- Situations concrètes du quotidien (textos, ex, 3 h du matin, groupe d'amis, resto, boulot, argent), jamais des généralités.
- Phrases courtes, anglais parlé, humour taquin, jamais méchant.
- Signes = ceux du tirage (scripts/pick_signs.py) ; ne jamais réutiliser un trait déjà fait (regarder stories/done).
- Que des vidéos (pas de carrousels photo).
- Titre = 3 lignes, ligne du milieu ≤ 18 caractères.
