# 🐳 Docker & Railway — Deployment

Guía para ejecutar el Telegram Assistant en Docker (local) y desplegarlo en
Railway.

## Resumen rápido

- **Imagen base:** `node:26-slim` (Debian).
- **Build:** multi-stage, `pnpm install --frozen-lockfile`, usuario no-root `node`.
- **Runtime:** el bot usa long-polling de Telegram y expone un endpoint HTTP
  mínimo en `$PORT` (por defecto `8080`) para el health check de Railway.

## Variables de entorno

| Variable | Descripción | Requerido |
|----------|-------------|-----------|
| `TELEGRAM_BOT_TOKEN` | Token del bot (@BotFather) | ✅ |
| `PROVIDER_URL` | URL OpenAI-compatible (DeepSeek, OpenAI…) | ✅ |
| `PROVIDER_MODEL_NAME` | Nombre del modelo (p. ej. `deepseek-chat`) | ✅ |
| `PROVIDER_API_KEY` | API key del provider | ✅ |
| `SUPPORTED_LANGUAGES` | Idiomas separados por `\|` (p. ej. `en\|es`) | ⚠️ |
| `GUARD_RAILS` | Instrucciones extra al prompt | ⚠️ |
| `PORT` | Puerto del health endpoint (Railway lo inyecta) | auto |

## 1. Local con Docker

```bash
cp .env.example .env   # editar con tus credenciales
docker build -t telegram-assistant .
docker run --rm --env-file .env -p 8080:8080 telegram-assistant
```

Verificar el health endpoint:

```bash
curl http://localhost:8080/   # => {"status":"ok"}
```

### Con Docker Compose

`docker-compose.yml` carga `.env` automáticamente (`env_file`) y expone el puerto:

```bash
docker compose up --build -d
docker compose logs -f
docker compose down
```

## 2. Deploy a Railway

### Opción A — Deploy from Docker Registry (recomendado)

Flujo de https://railway.com/deploy/docker-registry:

1. Construir y subir la imagen a un registry (Docker Hub, GHCR…):

   ```bash
   docker build -t telegram-assistant .
   docker tag telegram-assistant <tu-usuario>/telegram-assistant:latest
   docker push <tu-usuario>/telegram-assistant:latest
   ```

2. En Railway: **New Service → Deploy from Docker Registry** e indicar la URL
   de la imagen.

3. Agregar las variables de entorno (`TELEGRAM_BOT_TOKEN`, `PROVIDER_URL`,
   `PROVIDER_MODEL_NAME`, `PROVIDER_API_KEY`).

4. En **Settings → Health Check Path** poner `/` (el bot expone ese endpoint en
   el `PORT` que Railway inyecta automáticamente).

### Opción B — Construir desde el repo (Infrastructure as Code)

Si prefieres conectar el repo y que Railway construya el `Dockerfile`, usa
`.railway/railway.ts` (reemplazo del deprecado `railway.json`):

```bash
npm i -D railway            # SDK con los tipos "railway/iac"
railway link                # vincular al proyecto/entorno
railway config plan         # vista previa (no cambia nada)
railway config apply        # aplicar
```

El archivo ya declara el build (`DOCKERFILE`), el health check (`/`) y las
variables de entorno (secretos con `preserve()`).

## Health check

El bot escucha en `$PORT` (default `8080`) y responde `200` en `/` y `/health`.
Railway solo consulta esa ruta durante el deploy para validar la nueva versión;
no la monitorea después.

## Solución de problemas

| Error | Causa / solución |
|-------|------------------|
| `Cannot find module 'dist/index.js'` | Rebuild: `docker build --no-cache -t telegram-assistant .` |
| `Missing TELEGRAM_BOT_TOKEN` | Falta `.env` o no se pasó (`--env-file .env`) |
| Health check en rojo en Railway | Revisa `Settings → Health Check Path = /` y que el puerto coincida |

## Archivos del proyecto

```
Dockerfile              # Build multi-stage (Debian, Node 26)
docker-compose.yml      # Ejecución local (env_file: .env, puerto 8080)
.dockerignore           # Excluye node_modules, dist, .env, etc.
.railway/railway.ts     # Railway Infrastructure as Code (build + healthcheck + env)
deploy/docker-build.sh  # Helper: valida .env y construye la imagen
```
