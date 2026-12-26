# MultiLLM

One OpenAI-compatible API over many free LLM providers, with a dashboard.
Built on [freellmapi](https://github.com/tashfeenahmed/freellmapi) by Tashfeen Ahmed (MIT, see LICENSE).

## Deploy

1. Put this folder in a GitHub repo.
2. **Render:** New > Blueprint > pick the repo.
   **Deplexo:** new app from the repo, build with Dockerfile. Data goes to `/data`.
3. Open the site. If asked for a setup code, copy it from the deploy logs. Create your account.
4. **Keys** page: add provider keys (some providers need none). Copy your unified `multillm-...` key.

## Use the API

Base URL: `https://YOUR-APP/v1`, key: your unified key.

    curl https://YOUR-APP/v1/chat/completions \
      -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" \
      -d '{"model":"auto","messages":[{"role":"user","content":"hi"}]}'

Models: `auto`, `auto:smart`, `auto:basic`, `auto:medium`, `auto:balanced`, `auto:reliable`, or a model id.
Manual order is set on the Fallback page.

## Keep data on Render free (no disk)

Set `FREEAPI_CONFIG_JSON` in the Render environment:

    {"admin":{"email":"you@example.com","password":"a-long-password"},
     "keys":[{"platform":"groq","key":"gsk_..."},{"platform":"google","key":"AIza..."}]}

The account and provider keys return after a restart. Usage history, model toggles and
the unified key do not: the unified key changes. Use a paid disk mounted at `/data` to keep everything.

## Deplexo free plan (low memory)

The server used about 140 MB here by default and about 122 MB with these environment variables:

    NODE_OPTIONS=--max-old-space-size=64 --max-semi-space-size=1
    MALLOC_ARENA_MAX=2

The free plan is listed at 128 MB, so it may still restart under load. A larger plan or Render (512 MB) is safer.
