# Guide des histoires — format « The Zodiac Report »

Une vidéo = un fichier `stories/queue/<nom>.json`. Pousser le fichier sur GitHub déclenche la fabrication
(GitHub Actions → onglet **Releases** : la vidéo .mp4 + la légende .txt).

Référence validée : `stories/ranking-jealous.json` (vidéo 001) et `stories/done/ranking-002-ghost.json`.

## Format (classement de 3 signes, ~30-38 s)

```json
{
  "format": "ranking", "series": "OFFICIAL RANKING", "number": "003",
  "title": ["THE 3 SIGNS", "<TRAIT EN 1-3 MOTS>", "<FIN>"],
  "trait": "<TRAIT> LEVEL",
  "voice": "af_heart", "speed": 1.05,
  "caption": "<légende courte + 1 emoji>",
  "hashtags": ["#astrology", "#zodiacsigns", "..."],
  "ranks": [
    {"rank": 3, "sign": "<signe>", "level": 3, "prop": { ... }},
    {"rank": 2, "sign": "<signe>", "fake": "<faux signe>", "level": 4, "prop": { ... }},
    {"rank": 1, "sign": "<signe>", "level": 5, "prop": { ... }}
  ],
  "scenes": [
    {"id": "intro",   "text": "Official ranking. The three most <trait> signs."},
    {"id": "r3",      "text": "Number three... <Sign>."},
    {"id": "r3story", "text": "<2-3 phrases très concrètes, drôles, reconnaissables>"},
    {"id": "r2",      "text": "Number two... <Fake>? No, wait. <Sign>."},
    {"id": "r2story", "text": "..."},
    {"id": "r1",      "text": "And number one... obviously. <Sign>."},
    {"id": "r1story", "text": "..."},
    {"id": "outro",   "text": "Did your sign make the list? Tell me in the comments."}
  ]
}
```

Signes : aries taurus gemini cancer leo virgo libra scorpio sagittarius capricorn aquarius pisces.
Le texte de `r1/r2/r3` DOIT prononcer le nom du signe (et du faux signe) : les rouleaux s'arrêtent dessus.

## Mini-scènes (`prop`)

`at` = un mot prononcé dans la scène `rNstory` : l'élément apparaît à ce moment-là.

- `{"type":"chat","title":"Leo ♌","items":[{"at":"hey","text":"heyyy","me":false},{"at":"seen","text":"seen ✓","me":true}]}`
- `{"type":"phone","title":"3:00","sub":"SUNDAY · AM","items":[{"at":"liked","text":"👀 Checked who liked your photo"}]}`
- `{"type":"list","title":"VIRGO'S NOTES","items":[{"at":"dishes","text":"dishes: wrong"}]}` (3-4 lignes max)
- `{"type":"calendar","title":"MARCH","sub":"14","circleAt":"date","items":[{"at":"time","text":"8:42 PM"}]}`
- `{"type":"emoji","hero":"👻","items":[{"at":"gone","text":"Last seen: 2019"}]}` (4 notes max)

Textes des notes : courts (≤ 22 caractères).

## Règles d'écriture (ce qui marche sur TikTok astro)

- Hook dans les 2 premières secondes : un trait qui pique (jealous, ghost, petty, toxic, liar, clingy, dramatic...).
- Histoires = situations concrètes du quotidien (textos, ex, 3 h du matin, groupe d'amis), jamais des généralités.
- Toujours un « faux » signe au n°2 (« No, wait ») : effet surprise.
- Phrases courtes, anglais parlé, humour un peu taquin, jamais méchant.
- Varier les signes d'une vidéo à l'autre (chaque signe doit revenir souvent : les gens cherchent leur signe).
- Fin = question pour les commentaires.
