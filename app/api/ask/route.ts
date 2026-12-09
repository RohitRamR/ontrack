import Anthropic from "@anthropic-ai/sdk";
import { ANSWER_SCHEMA, SYSTEM_PROMPT, contextLine, redFlag, type AskAnswer } from "@/lib/ask";
import { BRAND_PRODUCTS, SOURCES, type Level, type ProductId, type SourceKey } from "@/lib/content";

/**
 * POST /api/ask  { question, product, week }  ->  AskAnswer
 *
 * Provider is chosen by which key the server has:
 *   GEMINI_API_KEY    -> Google Gemini (free tier works; model: GEMINI_MODEL, default gemini-3.5-flash-lite)
 *   ANTHROPIC_API_KEY -> Claude (model: ONTRACK_MODEL, default claude-opus-5-5)
 * If both are set, AI_PROVIDER=gemini|claude picks one (default: gemini).
 * Keys live only in the server environment. Questions are not stored or logged.
 */
const PRODUCTS: ProductId[] = ["minoxidil", "finasteride", "both"];
const LEVELS: Level[] = ["ok", "doctor", "urgent"];

class UserError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

// Best-effort per-IP limit so a public demo can't exhaust the quota (resets when the instance restarts).
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60 * 60 * 1000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 20;
}

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

function provider(): "gemini" | "claude" | null {
  const g = !!process.env.GEMINI_API_KEY, c = !!process.env.ANTHROPIC_API_KEY;
  if (g && c) return process.env.AI_PROVIDER === "claude" ? "claude" : "gemini";
  return g ? "gemini" : c ? "claude" : null;
}

/** Validate whatever JSON the model returned; never trust it as-is. */
function finalize(text: string, name: AskAnswer["provider"]): AskAnswer {
  let raw: Partial<AskAnswer>;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new UserError("The answer came back garbled. Please try again.", 502);
  }
  const answer = String(raw.answer ?? "").trim().slice(0, 1200);
  if (!answer) throw new UserError("No answer came back. Please try again.", 502);
  return {
    answer,
    level: LEVELS.includes(raw.level as Level) ? (raw.level as Level) : "doctor",
    sources: (Array.isArray(raw.sources) ? raw.sources : []).filter((k): k is SourceKey => typeof k === "string" && k in SOURCES),
    covered: raw.covered !== false,
    by: "ai",
    provider: name,
  };
}

/* ---- Google Gemini (Interactions API, REST) ---- */

// Gemini's schema subset: same shape as ANSWER_SCHEMA without additionalProperties.
const { additionalProperties: _omit, ...GEMINI_SCHEMA } = ANSWER_SCHEMA;
void _omit;

type GeminiStep = { type?: string; content?: { type?: string; text?: string }[] };
type GeminiResponse = { status?: string; steps?: GeminiStep[]; error?: { code?: string; message?: string } };

async function askGemini(userText: string): Promise<AskAnswer> {
  let res = await callGemini(userText);
  // One retry for Google's temporary server errors (5xx).
  if (res.status >= 500) res = await callGemini(userText);
  return readGemini(res);
}

function callGemini(userText: string) {
  return fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY! },
    body: JSON.stringify({
      model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
      system_instruction: SYSTEM_PROMPT,
      input: userText,
      response_format: { type: "text", mime_type: "application/json", schema: GEMINI_SCHEMA },
      generation_config: { max_output_tokens: 1000, thinking_level: "low" },
      store: false,
    }),
    signal: AbortSignal.timeout(20_000),
  });
}

async function readGemini(res: Response): Promise<AskAnswer> {
  const data = (await res.json().catch(() => ({}))) as GeminiResponse;
  if (!res.ok || data.status !== "completed") {
    // Log only the status and error code: never the question or the key.
    console.warn(`gemini: http ${res.status}, status ${data.status ?? "-"}, error ${data.error?.code ?? "-"}: ${data.error?.message?.slice(0, 160) ?? ""}`);
  }
  if (!res.ok) {
    if (res.status === 429) throw new UserError("The AI is busy right now. Please try again in a minute.", 429);
    if (res.status === 401 || res.status === 403) throw new UserError("AI answers aren’t set up correctly on this copy of the app.", 503);
    throw new UserError("The AI couldn’t answer just now. Please try again.", 502);
  }
  if (data.status !== "completed") throw new UserError("I couldn’t answer that one. Please try rephrasing, or ask your doctor.", 200);
  const text = (data.steps ?? [])
    .filter((st) => st.type === "model_output")
    .flatMap((st) => st.content ?? [])
    .filter((c) => c.type === "text" && c.text)
    .map((c) => c.text)
    .join("");
  return finalize(text, "Gemini");
}

/* ---- Anthropic Claude ---- */

async function askClaude(userText: string): Promise<AskAnswer> {
  const client = new Anthropic();
  try {
    const res = await client.messages.create({
      model: process.env.ONTRACK_MODEL || "claude-opus-5-5",
      max_tokens: 2000,
      system: SYSTEM_PROMPT,
      cache_control: { type: "ephemeral" },
      output_config: { effort: "low", format: { type: "json_schema", schema: ANSWER_SCHEMA } },
      messages: [{ role: "user", content: userText }],
    });
    if (res.stop_reason === "refusal") throw new UserError("I can’t help with that one. Please ask your doctor.", 200);
    const text = res.content.find((b) => b.type === "text");
    return finalize(text && text.type === "text" ? text.text : "", "Claude");
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) throw new UserError("The AI is busy right now. Please try again in a minute.", 429);
    if (e instanceof Anthropic.AuthenticationError) throw new UserError("AI answers aren’t set up correctly on this copy of the app.", 503);
    if (e instanceof Anthropic.APIError) throw new UserError("The AI couldn’t answer just now. Please try again.", 502);
    throw e;
  }
}

export async function POST(req: Request) {
  let body: { question?: unknown; product?: unknown; week?: unknown; brandProduct?: unknown; combo?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Bad request" }, 400);
  }
  const question = typeof body.question === "string" ? body.question.trim().slice(0, 400) : "";
  const product = PRODUCTS.includes(body.product as ProductId) ? (body.product as ProductId) : "both";
  const week = Math.max(1, Math.min(520, Math.floor(Number(body.week) || 1)));
  if (question.length < 3) return json({ error: "Please type a question." }, 400);

  // Emergencies never depend on the model.
  const flag = redFlag(question);
  if (flag) return json(flag);

  const which = provider();
  if (!which) return json({ error: "AI answers aren’t switched on for this copy of the app." }, 503);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return json({ error: "That’s a lot of questions in an hour — please try again later." }, 429);

  const brandProduct = BRAND_PRODUCTS.find((b) => b.name === body.brandProduct)?.name ?? null;
  const userText = `${contextLine(product, week, brandProduct, body.combo === true)}\n\nQuestion: ${question}`;
  try {
    return json(which === "gemini" ? await askGemini(userText) : await askClaude(userText));
  } catch (e) {
    if (e instanceof UserError) return json({ error: e.message }, e.status);
    if (e instanceof Error && e.name === "TimeoutError") return json({ error: "The AI took too long. Please try again." }, 504);
    throw e;
  }
}
