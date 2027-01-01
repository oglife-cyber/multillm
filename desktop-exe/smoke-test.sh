# Starts the built exe and checks the dashboard, login and a chat (normal and streaming).
set -eu
B=http://127.0.0.1:3994
node desktop-exe/mock-provider.mjs & MOCK=$!
export MULTILLM_HOME="$(mktemp -d)" MULTILLM_NO_WINDOW=1 PORT=3994
export FREEAPI_CONFIG_JSON='{"admin":{"email":"a@b.co","password":"password123"},"customProviders":[{"baseUrl":"http://127.0.0.1:4556/v1","models":[{"model":"mock-1"}]}]}'
./Multillm.exe > exe.log 2>&1 & APP=$!
trap 'cat exe.log; kill $APP $MOCK 2>/dev/null || true' EXIT
for i in $(seq 60); do curl -sf $B/api/ping >/dev/null && break; sleep 1; done
curl -sf $B/stats | grep -q "<title>MultiLLM"
field() { node -e "process.stdout.write(JSON.parse(require('fs').readFileSync(0)).$1)"; }
T=$(curl -sf $B/api/auth/login -H 'content-type: application/json' -d '{"email":"a@b.co","password":"password123"}' | field token)
K=$(curl -sf $B/api/settings/api-key -H "authorization: Bearer $T" | field apiKey)
for s in false true; do
  curl -sf $B/v1/chat/completions -H "authorization: Bearer $K" -H 'content-type: application/json' \
    -d "{\"model\":\"mock-1\",\"stream\":$s,\"messages\":[{\"role\":\"user\",\"content\":\"hi\"}]}" | grep -qE "reply-ok|streamed-ok"
done
echo "SMOKE TEST PASSED"
