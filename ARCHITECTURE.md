# 🏗️ Telegram Assistant - Architecture Document

## Executive Summary

A Telegram-based AI assistant. The current example task is real-time machine translation, where **the model detects the source language** and translates it to another supported language. It's powered by any OpenAI-compatible LLM (DeepSeek, Groq, OpenRouter, Gemini, OpenAI…) configured entirely via environment variables.

The architecture is both **task-agnostic** and **model-agnostic**: the task and the underlying LLM can be swapped without changing the Telegram wiring.

---

## 🧩 The Core Idea: Task and Model Are Both Pluggable

- **Task** (what the bot does) — currently translation, implemented in `src/translation-task.ts` as a `TranslationTask` that satisfies the `Task` interface. To build a different assistant, implement a new task and change one line in `src/index.ts`.
- **Model / Provider** (what AI powers it) — any OpenAI-compatible `/chat/completions` endpoint, configured via `PROVIDER_URL`, `PROVIDER_MODEL_NAME` and `PROVIDER_API_KEY`.
- **Telegram wiring** (`src/index.ts`) — config, bot setup, and the generic message/command handlers. It never changes when the task or model changes.

---

## 🎯 High-Level Architecture Overview

```
┌─────────────────────────────────────────────┐
│                   USER                      │
│            (Telegram Chat Interface)        │
└─────────────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────┐
│              TELEGRAM BOT LAYER             │
│  ┌───────────────────────────────────────┐  │
│  │         index.ts (plumbing)           │  │
│  │  - Config & validation                │  │
│  │  - Message ingestion & routing        │  │
│  │  - Command handlers (/start, /clear)  │  │
│  └──────────────────┬────────────────────┘  │
└─────────────────────┼───────────────────────┘
                      │  task.handle(text)
                      ▼
┌─────────────────────────────────────────────┐
│               TASK LAYER (SWAPPOINT) ⚡     │
│  ┌───────────────────────────────────────┐  │
│  │         Task interface                │  │
│  │  - handle(text) → reply               │  │
│  │  - startMessage                       │  │
│  │                                       │  │
│  │   ┌───────────────────────────────┐   │  │
│  │   │  CURRENT: TranslationTask     │   │  │
│  │   │  - builds prompt (BASE_PROMPT │   │  │
│  │   │    + extra guard rails)       │   │  │
│  │   │  - model detects + translates │   │  │
│  │   └───────────────────────────────┘   │  │
│  └──────────────────┬────────────────────┘  │
└─────────────────────┼───────────────────────┘
                      │  aiClient.complete(prompt)
                      ▼
┌─────────────────────────────────────────────┐
│            AI CLIENT LAYER (SWAPPOINT) ⚡   │
│  ┌───────────────────────────────────────┐  │
│  │              AIClient                 │  │
│  │  - url, model, apiKey (from env)     │  │
│  │  - complete(prompt) → text           │  │
│  └──────────────────┬────────────────────┘  │
└─────────────────────┼───────────────────────┘
                      │  POST /chat/completions (axios)
                      ▼
          ┌───────────────────────┐
          │    LLM Provider       │
          │  (OpenAI-compatible)  │
          └───────────────────────┘
```

---

## 📊 Component Breakdown

### 1. Telegram Bot Layer (`src/index.ts`)

**Responsibilities:**
- Read and validate environment variables.
- Initialize the Telegram bot (polling) and wire `AIClient` + `Task`.
- Route incoming messages to `task.handle(text)` and send the reply.
- Handle `/start` (→ `task.startMessage`) and `/clear`.

**Technology:** `node-telegram-bot-api` (polling), `dotenv`.

### 2. Task Layer (`src/task.ts`, `src/translation-task.ts`)

The task is just a prompt. Translation is the current example.

```ts
export interface Task {
  handle(text: string): Promise<string>;
  readonly startMessage: string;
}
```

**Current implementation — `TranslationTask`:**
- **Language detection is done by the model**, not by regex. The prompt instructs the model to detect the source language and translate it to one of the other supported languages.
- The prompt is composed of:
  1. `BASE_PROMPT` (hardcoded core instruction).
  2. `Supported languages: …` (from `SUPPORTED_LANGUAGES`).
  3. Optional extra guard rails (from `GUARD_RAILS`).
  4. The user text.
- The `/start` message is generated dynamically from the language codes using `Intl.DisplayNames` (no emoji flags), excluding invalid codes.

### 3. AI Client Layer (`src/AIClient.ts`)

A thin wrapper over the OpenAI-compatible `/chat/completions` endpoint:

```ts
export class AIClient {
  constructor(url: string, model: string, apiKey: string) {}
  async complete(prompt: string): Promise<string> { /* axios POST */ }
}
```

Any provider that exposes `/chat/completions` works: DeepSeek, Groq, OpenRouter, Gemini (OpenAI-compatible endpoint), OpenAI, etc.

### 4. Post-Processing (inside the task)

- Returns the model's translation as-is (no header or language flags, since the model chooses the direction).
- Returns a friendly fallback on error or rate limit (429).

---

## ⚙️ Configuration (Environment Variables)

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `TELEGRAM_BOT_TOKEN` | ✅ | — | Bot token from @BotFather |
| `PROVIDER_URL` | ✅ | — | OpenAI-compatible `/chat/completions` URL |
| `PROVIDER_MODEL_NAME` | ✅ | — | Model name |
| `PROVIDER_API_KEY` | ✅ | — | API key |
| `SUPPORTED_LANGUAGES` | ❌ | `en\|es` | Pipe-separated language codes |
| `GUARD_RAILS` | ❌ | — | Extra constraints appended to the base prompt |

---

## 🔧 Core Features

### Feature 1 (Example Task): Translation

The model detects the source language and translates it to one of the other supported languages, in a single call.

### Feature 2: Language Detection

Done by the model (via the prompt instruction), not by regex. More robust than the previous heuristic (handles text without accents, mixed text, etc.).

### Feature 3: Error Handling & Fallbacks

- `429` → "⚠️ Service temporarily overloaded. Try again later.".
- Other errors → generic user-friendly message.

---

## 📦 Dependencies & Technologies

| Component | Technology | Purpose |
|---|---|---|
| Bot Framework | `node-telegram-bot-api` | Telegram operations |
| HTTP client | `axios` | OpenAI-compatible `/chat/completions` |
| Config | `dotenv` | Environment variables |
| Language | TypeScript 7 | `strict`, `module: nodenext` |
| Runner | `tsx` (dev) / `tsc` (build) | Development & build |

### Available AI Providers (OpenAI-compatible)

| Provider | URL | Free tier |
|---|---|---|
| DeepSeek | `https://api.deepseek.com/v1/chat/completions` | Low-cost |
| Groq | `https://api.groq.com/openai/v1/chat/completions` | ✅ |
| OpenRouter | `https://openrouter.ai/api/v1/chat/completions` | ✅ (`openrouter/free`) |
| Gemini | `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions` | ✅ |
| OpenAI | `https://api.openai.com/v1/chat/completions` | ❌ paid |

---

## 🛡️ Security Considerations

- Secrets live in `.env`, which is in `.gitignore` (never committed).
- Environment variables are read at startup; no keys in source code.
- `PROVIDER_API_KEY` is sent only as an `Authorization: Bearer` header to the configured provider.

```env
TELEGRAM_BOT_TOKEN=your_telegram_bot_token_here
PROVIDER_URL=https://api.deepseek.com/v1/chat/completions
PROVIDER_MODEL_NAME=deepseek-chat
PROVIDER_API_KEY=your_api_key_here
```

---

## 🚀 Deployment Options

### Railway (recommended)

Railway detects the `Dockerfile` at the repo root and builds + deploys it on each push. Configure the env vars and the health check path (`/`) in the Railway dashboard — see `DEPLOYMENT.md`. The Node version is pinned via `devEngines.runtime`, `engines.node` and `.nvmrc`.

### Docker

```dockerfile
# Multi-stage build — see /Dockerfile (and DEPLOYMENT.md) for the full version.
# Base: node:26-slim (Debian).
#   builder: pnpm install --frozen-lockfile && pnpm build
#   runner:  pnpm install --frozen-lockfile --prod, then runs as non-root "node"
CMD ["node", "dist/index.js"]
```

---

## 🧪 Testing Strategy

- **Unit**: test prompt building and language-name resolution.
- **Integration**: test the flow with a mocked `AIClient.complete()`.

```ts
const mockClient = { complete: async () => "Hello, how are you?" };
const task = new TranslationTask(mockClient);
expect(await task.handle("Hola, ¿cómo estás?")).toContain("Hello");
```

---

## 🔄 Future Enhancement Pathways

- Additional tasks (summarizer, Q&A, code review) implementing `Task`.
- Conversation memory / context.
- Translation history storage.
- Voice-to-text transcription.
- Usage analytics & cost tracking.

---

## 🐛 Known Limitations & Risks

| Issue | Mitigation |
|---|---|
| With 3+ languages the model may pick an unexpected target | Tune `BASE_PROMPT` / `GUARD_RAILS` |
| Provider/Telegram rate limits | Queuing & backoff |
| Stateless single-call translation | Conversation memory (future) |
| API key in `.env` | Never commit; use a secret manager |

---

## 📈 Performance Metrics

- Average latency per translation (target < 2s).
- API call success / error rate.
- Cost per message and monthly budget.

---

## 📚 Glossary

| Term | Definition |
|---|---|
| **LLM** | Large Language Model |
| **API Key** | Secret credential to authenticate with the LLM provider |
| **Polling** | Bot periodically checks Telegram for new messages |
| **OpenAI-compatible** | Provider exposing the `/chat/completions` request/response shape |
| **Guard rails** | Extra instructions/constraints appended to the base prompt |

---

## 🎯 Decision Log

| Date | Decision | Rationale |
|---|---|---|
| 2026-12-26 | Node.js + TypeScript | JS ecosystem, typed, easy deploy |
| 2026-12-26 | Provider via env vars (URL/model/key) | Any OpenAI-compatible provider, no code change |
| 2026-12-26 | Model-based language detection | More robust than regex, same cost (single call) |
| 2026-12-26 | Task abstraction (`Task` interface) | Swap tasks without touching the bot wiring |

---

*Document Version: 2.0 | Last Updated: December 2026*
