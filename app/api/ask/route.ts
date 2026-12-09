import Anthropic from "@anthropic-ai/sdk";
import { ANSWER_SCHEMA, SYSTEM_PROMPT, contextLine, redFlag, type AskAnswer } from "@/lib/ask";
import { SOURCES, type Level, type ProductId, type SourceKey } from "@/lib/content";

/**
 * POST /api/ask  { question, product, week }  ->  AskAnswer
 * The API key lives only in the server environment (ANTHROPIC_API_KEY on Vercel).
 * Questions are not stored or logged.
 */
const MODEL = process.env.ONTRACK_MODEL || "claude-opus-5-5";
const PRODUCTS: ProductId[] = ["minoxidil", "finasteride", "both"];
const LEVELS: Level[] = ["ok", "doctor", "urgent"];

// Best-effort per-IP limit so a public demo can't run up a bill (resets when the instance restarts).
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 60 * 60 * 1000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 20;
}

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  let body: { question?: unknown; product?: unknown; week?: unknown };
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

  if (!process.env.ANTHROPIC_API_KEY) return json({ error: "AI answers aren’t switched on for this copy of the app." }, 503);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return json({ error: "That’s a lot of questions in an hour — please try again later." }, 429);

  const client = new Anthropic();
  try {
    const res = await client.messages.create({
      model: MODEL,
      max_tokens: 2000,
      system: SYSTEM_PROMPT,
      cache_control: { type: "ephemeral" },
      output_config: { effort: "low", format: { type: "json_schema", schema: ANSWER_SCHEMA } },
      messages: [{ role: "user", content: `${contextLine(product, week)}\n\nQuestion: ${question}` }],
    });

    if (res.stop_reason === "refusal") return json({ error: "I can’t help with that one. Please ask your doctor." }, 200);
    const text = res.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") return json({ error: "No answer came back. Please try again." }, 502);

    const raw = JSON.parse(text.text) as Partial<AskAnswer>;
    const out: AskAnswer = {
      answer: String(raw.answer ?? "").slice(0, 1200),
      level: LEVELS.includes(raw.level as Level) ? (raw.level as Level) : "doctor",
      sources: (raw.sources ?? []).filter((k): k is SourceKey => k in SOURCES),
      covered: raw.covered !== false,
      by: "ai",
    };
    if (!out.answer) return json({ error: "No answer came back. Please try again." }, 502);
    return json(out);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: "The AI is busy right now. Please try again in a minute." }, 429);
    if (e instanceof Anthropic.AuthenticationError) return json({ error: "AI answers aren’t set up correctly on this copy of the app." }, 503);
    if (e instanceof Anthropic.APIError) return json({ error: "The AI couldn’t answer just now. Please try again." }, 502);
    if (e instanceof SyntaxError) return json({ error: "The answer came back garbled. Please try again." }, 502);
    throw e;
  }
}
