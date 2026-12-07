set -euo pipefail
qa="$(cd "$(dirname "$0")" && pwd)"
repo="$qa/.."
result="$(mktemp -d /tmp/pes-fixture.XXXXXX)"
export PES_QA_MODE_FILE="$result/mode" PES_QA_HITS_FILE="$result/hits"
printf connected > "$PES_QA_MODE_FILE"
touch "$PES_QA_HITS_FILE"
export NODE_OPTIONS="--import $qa/pes-engine-fixture.mjs"
export TRUSTED_ENGINE_URL='https://trusted-engine.vercel.app'
export TRUSTED_ENGINE_API_KEY='fixture-not-a-secret'
export TRUSTED_ENGINE_SITE_DOMAIN='pt-electrical.com'
origin=http://127.0.0.1:3187
cd "$repo"
node node_modules/next/dist/bin/next start --port 3187 --hostname 127.0.0.1 > "$result/server.log" 2>&1 &
pid=$!; trap 'kill "$pid" 2>/dev/null || true' EXIT
for i in {1..15}; do curl -s --max-time 2 "$origin/" >/dev/null && break || sleep 1; done
request() { curl -sS --max-time 10 -o "$result/$1" -w '%{http_code}' "$origin/$2"; }
for scenario in connected unauthorized upstream transport timeout malformed disabled connected; do
 printf %s "$scenario" > "$PES_QA_MODE_FILE"
 before=$(wc -l < "$PES_QA_HITS_FILE" 2>/dev/null || echo 0)
 test "$(request home '')" = 200
 test "$(request quote 'instant-quote/')" = 200
 after=$(wc -l < "$PES_QA_HITS_FILE" 2>/dev/null || echo 0)
 test "$before" = "$after"
 grep -qi 'instant quote' "$result/home"
 test "$(request inspections 'electrician-services/electrical-inspections/')" = 200
 test "$(request sitemap 'sitemap.xml')" = 200
 code=$(request engine 'qa-engine-page/')
 unknown=$(request unknown 'not-a-trusted-route/')
 diag=$(request diag 'api/trusted-engine/status/')
 case "$scenario" in
 connected)
  test "$code" = 200; test "$unknown" = 404; test "$diag" = 200
  grep -q 'PUBLIC ENGINE PARTIAL FIXTURE' "$result/inspections"; grep -q 'PUBLIC ENGINE FIXTURE' "$result/engine"; grep -q '/qa-engine-page/' "$result/sitemap" ;;
 disabled)
  test "$code" = 404; test "$unknown" = 404; test "$diag" = 200
  ! grep -q 'PUBLIC ENGINE PARTIAL FIXTURE' "$result/inspections"; ! grep -q 'PUBLIC ENGINE FIXTURE' "$result/engine"; ! grep -q '/qa-engine-page' "$result/sitemap" ;;
 *)
  [[ "$code" =~ ^5 ]]; [[ "$unknown" =~ ^5 ]]; test "$diag" = 503
  ! grep -q 'PUBLIC ENGINE PARTIAL FIXTURE' "$result/inspections"; ! grep -q 'PUBLIC ENGINE FIXTURE' "$result/engine"; ! grep -q '/qa-engine-page' "$result/sitemap" ;;
 esac
 grep -q 'not\|about-us' "$result/sitemap"
 echo "$scenario: native/quote 200 without Engine reads; managed $code; unknown $unknown; status $diag; sitemap correct"
done
