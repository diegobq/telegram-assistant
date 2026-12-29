import type { AIClient } from "./AIClient";
import type { Task } from "./task";

const DEFAULT_SUPPORTED_LANGUAGES = "en|es";

const BASE_PROMPT =
  "You are a professional translator. Detect the language of the following text, then translate it to one of the other supported languages. Reply with only the translation, nothing else.";

export class TranslationTask implements Task {
  // Extra guard rails injected via the GUARD_RAILS env var (optional).
  private readonly extraGuardRails = (process.env.GUARD_RAILS ?? "").trim();

  private readonly supportedLanguages = (
    process.env.SUPPORTED_LANGUAGES ?? DEFAULT_SUPPORTED_LANGUAGES
  )
    .split("|")
    .map((lang) => lang.trim())
    .filter(Boolean);

  private readonly languageNames = new Intl.DisplayNames(["en"], {
    type: "language",
  });

  private readonly supportedLanguageNames = this.supportedLanguages
    .map((code) => this.resolveLanguageName(code))
    .filter((name): name is string => name !== null);

  constructor(private readonly aiClient: AIClient) {}

  get startMessage(): string {
    const languages = this.supportedLanguageNames.join(", ");
    return `👋 *Welcome to your AI translator!*\n\n*Supported languages:* ${languages}\n\n*Send a message and I'll translate it automatically to another of these languages.*\n\n*Note: The bot automatically detects the source language.`;
  }

  async handle(text: string): Promise<string> {
    const originalText = text.trim();

    console.log(`📥 Received: ${originalText}`);

    try {
      const translation = await this.aiClient.complete(this.buildPrompt(originalText));
      console.log(`✅ Translated: ${translation}`);
      return translation;
    } catch (error) {
      console.error("Translation error:", (error as Error).message);

      if ((error as Error).message.includes("429")) {
        return "⚠️ Service temporarily overloaded. Try again later.";
      }
      return `❌ *Error*:\n\nSomething went wrong while processing your message.`;
    }
  }

  private buildPrompt(text: string): string {
    const languages = this.supportedLanguages.join(", ");
    return [
      BASE_PROMPT,
      `Supported languages: ${languages}`,
      this.extraGuardRails,
      `"${text}"`,
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  private resolveLanguageName(code: string): string | null {
    try {
      const name = this.languageNames.of(code);
      if (!name || name === code) return null;
      return name;
    } catch {
      return null;
    }
  }
}
