// Server-only: a small client for any OpenAI-compatible chat completions API (OpenAI, Groq,
// OpenRouter, Gemini's OpenAI endpoint, a local server...). Configure it with environment variables:
//   OPENAI_API_KEY (or AI_API_KEY)   required
//   AI_BASE_URL                      optional, default https://api.openai.com/v1
//   AI_MODEL                         optional, default gpt-4o-mini

export class AiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "AiError";
    this.status = status;
  }
}

export type JsonSchema = { [key: string]: unknown };

function settings() {
  const apiKey = process.env["OPENAI_API_KEY"] ?? process.env["AI_API_KEY"];
  if (!apiKey) throw new AiError("Missing OPENAI_API_KEY. Add it to your .env file.", 500);
  const baseUrl = (process.env["AI_BASE_URL"] ?? "https://api.openai.com/v1").replace(/\/+$/, "");
  const model = process.env["AI_MODEL"] ?? "gpt-4o-mini";
  return { apiKey, baseUrl, model };
}

/** Asks the model for JSON that matches `schema` and returns it parsed (validate it with zod). */
export async function chatJson(name: string, schema: JsonSchema, instructions: string, input: string): Promise<unknown> {
  const { apiKey, baseUrl, model } = settings();
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: instructions },
        { role: "user", content: input },
      ],
      response_format: { type: "json_schema", json_schema: { name, schema, strict: true } },
    }),
    signal: AbortSignal.timeout(90_000),
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    throw new AiError(`AI request failed (${response.status}): ${detail}`, response.status);
  }
  const body = (await response.json()) as { choices?: { message?: { content?: string | null } }[] };
  const text = body.choices?.[0]?.message?.content;
  if (!text?.trim()) throw new AiError("The AI response was empty", 502);
  return JSON.parse(text) as unknown;
}
