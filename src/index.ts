import TelegramBot from "node-telegram-bot-api";
import dotenv from "dotenv";
import { AIClient } from "./AIClient";
import { TranslationTask } from "./translation-task";
import { startHealthServer } from "./health";

dotenv.config();

// ========================================
// CONFIGURATION
// ========================================

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const PROVIDER_URL = (process.env.PROVIDER_URL || "").trim();
const PROVIDER_MODEL_NAME = (process.env.PROVIDER_MODEL_NAME || "").trim();
const PROVIDER_API_KEY = (process.env.PROVIDER_API_KEY || "").trim();

const configErrors: string[] = [];

if (!BOT_TOKEN) {
  configErrors.push("❌ Missing TELEGRAM_BOT_TOKEN in .env");
}
if (!PROVIDER_URL) {
  configErrors.push(
    "❌ Missing PROVIDER_URL in .env (e.g. https://api.deepseek.com/v1/chat/completions)",
  );
}
if (!PROVIDER_MODEL_NAME) {
  configErrors.push("❌ Missing PROVIDER_MODEL_NAME in .env (e.g. deepseek-chat)");
}
if (!PROVIDER_API_KEY) {
  configErrors.push("❌ Missing PROVIDER_API_KEY in .env");
}

if (configErrors.length > 0) {
  configErrors.forEach((err) => console.error(err));
  process.exit(1);
}

// ========================================
// WIRING (bot + provider + task)
// ========================================

const bot = new TelegramBot(BOT_TOKEN as string, { polling: true });
const aiClient = new AIClient(PROVIDER_URL, PROVIDER_MODEL_NAME, PROVIDER_API_KEY);
const task = new TranslationTask(aiClient);

// ========================================
// HANDLE INCOMING MESSAGES
// ========================================

bot.on("message", async (msg: TelegramBot.Message) => {
  // Skip commands and non-text messages (commands are handled by onText below).
  if (!msg.text || msg.text.length === 0 || msg.text.startsWith("/")) return;

  const reply = await task.handle(msg.text);
  await bot.sendMessage(msg.chat.id, reply);
});

// ========================================
// COMMAND HANDLERS
// ========================================

bot.onText(/\/start/i, async (msg: TelegramBot.Message) => {
  await bot.sendMessage(msg.chat.id, task.startMessage);
});

bot.onText(/\/clear/i, async (msg: TelegramBot.Message) => {
  await bot.deleteMessage(msg.chat.id, msg.message_id);
  await bot.sendMessage(msg.chat.id, "✅ Mensaje eliminado");
});

// ========================================
// HEALTH ENDPOINT
// ========================================
// See src/health.ts — binds an HTTP server to $PORT (default 8080) so hosting
// platforms like Railway can health-check the deployment.

startHealthServer();

// ========================================
// START THE BOT
// ========================================

console.log("🚀 Bot starting...");
console.log(`   Provider: ${PROVIDER_URL} - ${PROVIDER_MODEL_NAME}`);
console.log(`   Press Ctrl+C to stop`);

// Handle bot errors
bot.on("polling_error", (error: Error) => {
  console.error("Polling error:", error.message);
});
