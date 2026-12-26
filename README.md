# MultiLLM

MultiLLM gives you one API for many free LLM providers. Point any app that speaks the OpenAI API at it, and it picks a working model for each request, falls back to another when one fails, and tracks your usage.

It is based on [freellmapi](https://github.com/tashfeenahmed/freellmapi) by Tashfeen Ahmed (MIT). See `LICENSE`.

## Features

- One OpenAI-compatible endpoint (`/v1/chat/completions`) for every model
- Routing modes: Smart, Basic, Balanced, Reliable, and Manual order
- Automatic fallback when a provider is rate-limited or down
- Turn models on and off from the dashboard
- Playground to test models, with your own system prompt
- Stats page with requests, success rate, tokens used and reply time
- Monthly token counter with percent used per model

## Going live

You need Docker (or Node.js 20.18+ to run it without Docker).

1. Build the image from the repo root:

       docker build -t multillm .

2. Create an encryption key once and save it somewhere safe (for example a password manager). Use the same key every time you run the app:

       openssl rand -hex 32

3. Run it. The app listens on port **3001** and stores its data in `/data`:

       docker run -d -p 3001:3001 \
         -v multillm-data:/data \
         -e ENCRYPTION_KEY=paste-your-saved-key-here \
         multillm

4. Open `http://YOUR-SERVER:3001` in a browser.

To use another port, set `PORT` (for example `-e PORT=8080 -p 8080:8080`). Put it behind HTTPS if it is reachable from the internet.

## First-run setup

1. The first time you open the site, you will be asked to create an account. Enter an email and a password (at least 8 characters). This is the login for the dashboard.
2. If you open the site from another device, the app asks for a **setup code**. Find it in the server logs: look for the line `First-run setup code:`. With Docker, run `docker logs multillm`.
3. Once an account exists, the setup code is no longer needed.

## Keys

There are two kinds of keys. Both are on the **Keys** page.

- **Provider keys** (Groq, Google, OpenRouter and others). Add one or more. Each provider needs its own key from its website. Some models need no key.
- **Unified key** (starts with `multillm-`). This is the key your apps use to call MultiLLM. Copy it from the Keys page.

`ENCRYPTION_KEY` encrypts the provider keys stored in the database. Set it once and keep it. If you lose it, the saved provider keys cannot be read. If you don't set it, the app creates one and keeps it next to the database in `/data`.

## Using the API

Base URL: `http://YOUR-SERVER:3001/v1`

    curl http://YOUR-SERVER:3001/v1/chat/completions \
      -H "Authorization: Bearer multillm-your-key" \
      -H "Content-Type: application/json" \
      -d '{"model": "auto", "messages": [{"role": "user", "content": "Hello"}]}'

Use `model` set to one of:

- `auto`: uses your active routing mode
- `auto:smart`, `auto:basic`, `auto:medium`, `auto:balanced`, `auto:reliable`: a specific routing mode
- a model ID from the Models page: always uses that model

Routing order can be changed on the Fallback page.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3001` | Port the server listens on |
| `ENCRYPTION_KEY` | created on first run if unset | 64 hex characters, encrypts stored keys. Keep it the same across restarts |
| `FREEAPI_DB_PATH` | `/data/multillm.db` in Docker | Where the database file lives |

## Keeping data

Data lives in the `/data` directory. Mount a volume there (as in the command above) so it survives container restarts and updates. Back up that volume and your `ENCRYPTION_KEY` together.
