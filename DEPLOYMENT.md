# 🐳 Docker & Railway — Deployment

Guide to running the Telegram Assistant in Docker (locally) and deploying it to
Railway.

## Quick overview

- **Base image:** `node:26-slim` (Debian).
- **Build:** multi-stage, `pnpm install --frozen-lockfile`, non-root `node` user.
- **Runtime:** the bot uses Telegram long-polling and exposes a minimal HTTP
  endpoint on `$PORT` (default `8080`) for Railway's health check.

## Environment variables

| Variable | Description | Required |
|----------|-------------|-----------|
| `TELEGRAM_BOT_TOKEN` | Bot token (@BotFather) | ✅ |
| `PROVIDER_URL` | OpenAI-compatible URL (DeepSeek, OpenAI…) | ✅ |
| `PROVIDER_MODEL_NAME` | Model name (e.g. `deepseek-chat`) | ✅ |
| `PROVIDER_API_KEY` | Provider API key | ✅ |
| `SUPPORTED_LANGUAGES` | Languages separated by `\|` (e.g. `en\|es`) | ⚠️ |
| `GUARD_RAILS` | Extra instructions for the prompt | ⚠️ |
| `PORT` | Health endpoint port (injected by Railway) | auto |

## 1. Local with Docker

```bash
cp .env.example .env   # edit with your credentials
docker build -t telegram-assistant .
docker run --rm --env-file .env -p 8080:8080 telegram-assistant
```

Verify the health endpoint:

```bash
curl http://localhost:8080/   # => {"status":"ok"}
```

### With Docker Compose

`docker-compose.yml` loads `.env` automatically (`env_file`) and exposes the port:

```bash
docker compose up --build -d
docker compose logs -f
docker compose down
```

## 2. Deploy to Railway

### Deploy from Docker Registry (recommended)

Workflow from https://railway.com/deploy/docker-registry:

1. Build and push the image to a registry (Docker Hub, GHCR…):

   ```bash
   docker build -t telegram-assistant .
   docker tag telegram-assistant <your-username>/telegram-assistant:latest
   docker push <your-username>/telegram-assistant:latest
   ```

2. In Railway: **New Service → Deploy from Docker Registry** and enter the image
   URL.

3. Add the environment variables (`TELEGRAM_BOT_TOKEN`, `PROVIDER_URL`,
   `PROVIDER_MODEL_NAME`, `PROVIDER_API_KEY`).

4. In **Settings → Health Check Path** set `/` (the bot exposes that endpoint on
   the `PORT` that Railway injects automatically).

## Health check

The bot listens on `$PORT` (default `8080`) and responds `200` on `/` and
`/health`. Railway only checks that route during the deploy to validate the new
version; it doesn't monitor it afterward.

## Troubleshooting

| Error | Cause / solution |
|-------|------------------|
| `Cannot find module 'dist/index.js'` | Rebuild: `docker build --no-cache -t telegram-assistant .` |
| `Missing TELEGRAM_BOT_TOKEN` | Missing `.env` or it wasn't passed (`--env-file .env`) |
| Health check red in Railway | Check `Settings → Health Check Path = /` and that the port matches |

## Project files

```
Dockerfile              # Multi-stage build (Debian, Node 26)
docker-compose.yml      # Local run (env_file: .env, port 8080)
.dockerignore           # Excludes node_modules, dist, .env, etc.
deploy/docker-build.sh  # Helper: validates .env and builds the image
```
