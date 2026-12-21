#!/usr/bin/env bash
# Submit changed (default) or all (--all) zoliojournal.com sitemap URLs to IndexNow (Bing, Yandex, Naver, Seznam).
# Follows PurposeLab's anti-spam rule: only submit URLs that actually changed on push,
# and run --all at most once a week as a safety net.
set -euo pipefail

HOST="zoliojournal.com"
KEY="fd0fc03b4c6f547215892b621065dcab"
KEY_LOC="https://${HOST}/${KEY}.txt"

ALL_URLS=(
  "https://zoliojournal.com/5-minute-journal-prompts.html"
  "https://zoliojournal.com/android-journal-app-no-subscription.html"
  "https://zoliojournal.com/collections/animations.html"
  "https://zoliojournal.com/collections/carousels.html"
  "https://zoliojournal.com/collections/images.html"
  "https://zoliojournal.com/collections/"
  "https://zoliojournal.com/collections/living-moments.html"
  "https://zoliojournal.com/collections/stories.html"
  "https://zoliojournal.com/community.html"
  "https://zoliojournal.com/contact.html"
  "https://zoliojournal.com/energy-journal.html"
  "https://zoliojournal.com/features.html"
  "https://zoliojournal.com/folio-is-now-zolio.html"
  "https://zoliojournal.com/free-day-one-alternatives.html"
  "https://zoliojournal.com/habit-tracker-in-a-journal.html"
  "https://zoliojournal.com/how-to-choose-a-journal-app.html"
  "https://zoliojournal.com/how-to-start-a-journal.html"
  "https://zoliojournal.com/"
  "https://zoliojournal.com/interstitial-journaling.html"
  "https://zoliojournal.com/journal-app-no-account.html"
  "https://zoliojournal.com/journal-app-without-streaks.html"
  "https://zoliojournal.com/journal.html"
  "https://zoliojournal.com/journaling-after-quitting.html"
  "https://zoliojournal.com/mood-and-context.html"
  "https://zoliojournal.com/offline-journaling-app.html"
  "https://zoliojournal.com/press.html"
  "https://zoliojournal.com/privacy.html"
  "https://zoliojournal.com/questions.html"
  "https://zoliojournal.com/recognition.html"
  "https://zoliojournal.com/review-christmas.html"
  "https://zoliojournal.com/review-daily-morning.html"
  "https://zoliojournal.com/review-dreams.html"
  "https://zoliojournal.com/review-pregnancy.html"
  "https://zoliojournal.com/review-prompt-choice.html"
  "https://zoliojournal.com/review-self-discovery.html"
  "https://zoliojournal.com/review-self-love.html"
  "https://zoliojournal.com/review-stress.html"
  "https://zoliojournal.com/review-students.html"
  "https://zoliojournal.com/review-unsent-letter.html"
  "https://zoliojournal.com/review-valentine.html"
  "https://zoliojournal.com/review-weekly.html"
  "https://zoliojournal.com/review-year-transition.html"
  "https://zoliojournal.com/self-discovery.html"
  "https://zoliojournal.com/start-a-bullet-journal.html"
  "https://zoliojournal.com/starting-again.html"
  "https://zoliojournal.com/story.html"
  "https://zoliojournal.com/to-do-list-in-a-journal.html"
  "https://zoliojournal.com/week-was-a-blur.html"
  "https://zoliojournal.com/what-to-write-when-nothing-happened.html"
  "https://zoliojournal.com/where-journal-apps-store-entries.html"
  "https://zoliojournal.com/why-you-remember-some-days.html"
  "https://zoliojournal.com/zolio-vs-day-one.html"
  "https://zoliojournal.com/privacy-policy.html"
  "https://zoliojournal.com/terms.html"
  "https://zoliojournal.com/world/"
  "https://zoliojournal.com/prompt-generator.html"
  "https://zoliojournal.com/burn-a-thought.html"
  "https://zoliojournal.com/best-free-journal-app.html"
  "https://zoliojournal.com/zolio-vs-daylio.html"
  "https://zoliojournal.com/zolio-vs-apple-journal.html"
  "https://zoliojournal.com/zolio-vs-stoic.html"
  "https://zoliojournal.com/burn-or-shred-journal-app.html"
)

URLS=()
if [[ "${1:-}" == "--all" ]]; then
  URLS=("${ALL_URLS[@]}")
else
  # Derive changed indexable HTML files from HEAD~1..HEAD
  while IFS= read -r f; do
    [[ -z "$f" ]] && continue
    [[ "$f" != *.html || "$f" == "404.html" ]] && continue
    [[ -f "$f" ]] || continue
    grep -qi 'noindex' "$f" && continue
    if [[ "$f" == "index.html" ]]; then
      URLS+=("https://${HOST}/")
    elif [[ "$f" == "collections/index.html" ]]; then
      URLS+=("https://${HOST}/collections/")
    else
      URLS+=("https://${HOST}/${f}")
    fi
  done < <(git diff --name-only HEAD~1 HEAD 2>/dev/null || true)
fi

if [[ "${#URLS[@]}" -eq 0 ]]; then
  echo "No changed indexable URLs to submit (pass --all for full weekly sync)."
  exit 0
fi

JSON_URLS=$(printf '%s
' "${URLS[@]}" | python3 -c 'import sys,json; print(json.dumps([l.strip() for l in sys.stdin if l.strip()]))')
PAYLOAD=$(python3 -c "import json; print(json.dumps({'host':'$HOST','key':'$KEY','keyLocation':'$KEY_LOC','urlList':$JSON_URLS}))")

HTTP_CODE=$(curl -s -o /tmp/indexnow-resp.txt -w "%{http_code}" -X POST "https://api.indexnow.org/indexnow"   -H "Content-Type: application/json; charset=utf-8"   -d "$PAYLOAD")
echo "IndexNow submitted ${#URLS[@]} URL(s) -> HTTP $HTTP_CODE"
cat /tmp/indexnow-resp.txt 2>/dev/null || true
echo ""
rm -f /tmp/indexnow-resp.txt
[[ "$HTTP_CODE" == "200" || "$HTTP_CODE" == "202" ]]
