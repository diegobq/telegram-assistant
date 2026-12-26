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
    return `👋 *¡Bienvenido a tu traductor IA!*\n\n*Idiomas soportados:* ${languages}\n\n*Manda un mensaje y lo traduciré automáticamente a otro de estos idiomas.*\n\n*Nota: El bot detecta automáticamente el idioma de origen.`;
  }

  async handle(text: string): Promise<string> {
    const originalText = text.trim();

    console.log(`📥 Received: ${originalText}`);

    try {
      const translation = await this.aiClient.complete(this.buildPrompt(originalText));
      console.log(`✅ Translated: ${translation}`);
      return `🔁 *Traducción*:\n\n${translation}`;
    } catch (error) {
      console.error("Translation error:", (error as Error).message);

      if ((error as Error).message.includes("429")) {
        return "⚠️ Servicio temporalmente sobrecargado. Intenta más tarde.";
      }
      return `❌ *Error*:\n\nHubo un problema al procesar tu mensaje.\n\n🇪🇸 _In English:_ Error translating your text. Please try again or check that you sent valid text.`;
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
