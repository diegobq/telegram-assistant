import axios from "axios";

// ========================================
// LLM CALL (OpenAI-compatible /chat/completions)
// Any provider that exposes this endpoint works: DeepSeek, Groq,
// OpenRouter, Gemini (OpenAI-compatible), OpenAI, etc.
// ========================================

export class AIClient {
  constructor(
    private readonly url: string,
    private readonly model: string,
    private readonly apiKey: string,
  ) {}

  /** Send a prompt to the configured OpenAI-compatible endpoint and return the reply. */
  async complete(prompt: string): Promise<string> {
    const response = await axios.post(
      this.url,
      {
        model: this.model,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
        max_tokens: 2048,
      },
      { headers: { Authorization: `Bearer ${this.apiKey}` } },
    );

    const message = response.data?.choices?.[0]?.message;
    const content = message?.content;

    if (typeof content !== "string") {
      throw new Error(
        "Empty response from provider: message.content was null or missing.",
      );
    }

    const trimmed = content.trim();
    if (!trimmed) {
      throw new Error("Empty response from provider: message.content was blank.");
    }

    return trimmed;
  }
}
