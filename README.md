# 🤖 Telegram Assistant

An AI-powered Telegram bot. Translation (Spanish ↔ English) is the current example task — the bot can be pointed at any other task.

## ✨ Features

- ✅ Automatic language detection (Spanish or English input)
- ✅ Real-time bidirectional translation via an LLM (any OpenAI-compatible provider)
- ✅ Clean, emoji-based interface with flag indicators
- ✅ **Provider-agnostic** — switch AI models with one env var
- ✅ **Task-agnostic** — translation is just the first example task
- ✅ Simple setup - just add your API keys

## 📋 Prerequisites

1. **Telegram Bot Token** — see the [Telegram Bot tutorial](https://core.telegram.org/bots/tutorial#obtain-your-bot-token) for how to get one
2. **An API key for an OpenAI-compatible provider** — DeepSeek, Groq, OpenRouter, Gemini, or OpenAI

### Choosing an AI provider
The bot calls any OpenAI-compatible `/chat/completions` endpoint, configured entirely in `.env`:

- **DeepSeek** — key at [platform.deepseek.com](https://platform.deepseek.com)
- **Groq** (free tier) — key at [console.groq.com/keys](https://console.groq.com/keys)
- **OpenRouter** (free) — key at [openrouter.ai/settings/keys](https://openrouter.ai/settings/keys)
- **Google Gemini** (OpenAI-compatible) — key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey)

Set `PROVIDER_URL`, `PROVIDER_MODEL_NAME` and `PROVIDER_API_KEY` for whichever you pick — `.env.example` lists the exact URL/model of each.

## 🚀 Setup Instructions

### 1. Clone/Setup the Project

```bash
cd telegram-assistant
pnpm install
cp .env.example .env
```

### 2. Add Your Credentials to `.env`

```env
# Telegram Bot Token (get from @BotFather on Telegram)
TELEGRAM_BOT_TOKEN=your_bot_token_here

# OpenAI-compatible endpoint + model + key
PROVIDER_URL=https://api.deepseek.com/v1/chat/completions
PROVIDER_MODEL_NAME=deepseek-chat
PROVIDER_API_KEY=your_api_key_here

# Languages the bot translates between (pipe-separated)
SUPPORTED_LANGUAGES=en|es

# Extra guard rails — appended to the base translation prompt (optional)
GUARD_RAILS="Use a neutral, professional tone. Preserve line breaks and formatting."
```

### 3. Start the Bot

| Option | Command | Description |
|--------|---------|-------------|
| **Dev (Node)** | `pnpm dev` | Runs TypeScript directly with auto-reload |
| **Production (Node)** | `pnpm build && pnpm start` | Compiles to `dist/` and runs the built JS |
| **Docker** | `docker compose up --build -d` | Runs the production image locally |

> For Docker and Railway deployment details, see [DEPLOYMENT.md](DEPLOYMENT.md).

## 💡 Usage

Once running, open your bot in Telegram and send messages in Spanish or English:

**Example:**
```
Spanish: "Hola, ¿cómo estás?"
→ Bot responds with English translation

English: "Hello, how are you?"
→ Bot responds with Spanish translation
```

## 🔧 How It Works

1. **User sends message** → Telegram Bot receives it
2. **Language detection** → Detects if input is Spanish or English
3. **AI API call** → Sends text to the provider configured in `.env` for translation
4. **Result sent back** → Translated text returned to user with a language indicator

## 🧩 Translation Is Just One Task

The bot is a general assistant. Translation is the current example task, implemented as a self-contained prompt in `index.ts`. To point the bot at a different task — summarization, Q&A, code review, etc. — swap that prompt. The Telegram wiring and provider selection stay the same.

## 🛠 Customization

Edit `index.ts` to customize:

- The task prompt (translate, summarize, answer questions, etc.)
- Translation tone (more/less formal)
- Error handling behavior
- Commands (`/start`, `/clear`)
- Add more languages or providers

## ⚡ API Usage

```bash
# Test the DeepSeek translation
node -e "
const axios = require('axios');
axios.post('https://api.deepseek.com/v1/chat/completions', {
  model: 'deepseek-chat',
  messages: [{ role: 'user', content: 'Translate to English: Hola, ¿cómo estás?' }]
}, { headers: { Authorization: 'Bearer your_deepseek_api_key' } })
  .then(r => console.log(r.data.choices[0].message.content));
"
```

## 🌐 Cost Considerations

- **DeepSeek**: ~$0.14 / 1M tokens — the cheapest option
- **Google Gemini**: pay-per-token + generous free tier
- **Telegram Bot**: free to create and run
- Estimate: well under ~$1/month for moderate personal usage

## 🐛 Troubleshooting

**Bot not responding?**
- Check the Telegram token is correct
- Verify your server has internet access
- Check your AI provider's quota/limits

**Translation errors?**
- Ensure the input is valid text (not broken characters)
- Reduce message length
- Try again with a different prompt

## 📝 Example `.env` file

```env
TELEGRAM_BOT_TOKEN=123456789:YOUR_BOT_TOKEN_HERE
PROVIDER_URL=https://api.deepseek.com/v1/chat/completions
PROVIDER_MODEL_NAME=deepseek-chat
PROVIDER_API_KEY=sk-...your_key_here...
```

## 🎯 Next Steps

Consider adding:
- ✅ Voice message transcription
- ✅ Inline keyboard for language/task selection
- ✅ Conversation memory (remember context)
- ✅ More example tasks (summarizer, Q&A)
- ✅ Translation history

---

**Enjoy your AI-powered assistant!** 🚀
