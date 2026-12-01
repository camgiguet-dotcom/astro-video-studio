#!/bin/zsh
# Prépare les vidéos TikTok du jour à poster À LA MAIN : ~/Downloads/tiktok-manuel/<date>/
# (vidéo .mp4 + description .txt prête à copier-coller). Lancé chaque matin par launchd (com.zodiacreport.tiktok-manuel).
# Ne poste rien : on ne fait que télécharger depuis les Releases GitHub.
setopt null_glob
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
REPO=camgiguet-dotcom/astro-video-studio
DAY=$(date +%Y%m%d)
DIR="$HOME/Downloads/tiktok-manuel/$(date +%Y-%m-%d)"
TAG=$(gh release list --repo $REPO --limit 10 --json tagName -q ".[] | select(.tagName | startswith(\"videos-$DAY\")) | .tagName" | head -1)
if [ -z "$TAG" ]; then
  echo "$(date) : pas encore de vidéos pour aujourd'hui"; exit 0
fi
mkdir -p "$DIR"
gh release download "$TAG" --repo $REPO --dir "$DIR" --skip-existing --pattern '*.mp4' --pattern '*.txt' --pattern '*.jpg'
# on enlève les versions françaises / tests
rm -f "$DIR"/fr-* "$DIR"/test-* 2>/dev/null
# une seule fiche avec toutes les descriptions, dans l'ordre conseillé de publication
{
  echo "TikTok à la main — $(date +%d/%m/%Y)"
  echo "Pour chaque vidéo : importer, choisir le .jpg du même nom comme couverture, ajouter un son tendance (volume 5-10 %), cocher « Contenu généré par IA », coller la description."
  for f in "$DIR"/horoscope-*.txt "$DIR"/portrait-*.txt "$DIR"/each-sign-*.txt "$DIR"/top3-*.txt "$DIR"/pov-*.txt "$DIR"/mystery-*.txt "$DIR"/flags-*.txt "$DIR"/month-*.txt "$DIR"/ranking-*.txt "$DIR"/about-*.txt "$DIR"/tarot-*.txt; do
    [ -f "$f" ] || continue
    echo; echo "=== $(basename "${f%.txt}").mp4 ==="; cat "$f"; echo
  done
} > "$DIR/_DESCRIPTIONS.txt"
osascript -e "display notification \"Vidéos TikTok du jour prêtes dans Téléchargements\" with title \"The Zodiac Report\"" 2>/dev/null
echo "$(date) : prêt dans $DIR"
