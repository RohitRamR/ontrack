/**
 * "Can I use this?" label checker.
 *
 * The verdict comes ONLY from fixed rules written from official label text (linked below). No AI model
 * decides anything, and nothing the user answers leaves their phone (no URL, storage or API call).
 * The best possible outcome is "no label warning matches your answers" — never "safe".
 * Products containing finasteride are prescription medicines: the checker never says go/no-go on them
 * beyond what the label itself says; the doctor decides.
 */

export type Source = { name: string; url: string };
export const SOURCES = {
  minoxidil: {
    name: "US Drug Facts label — Minoxidil Topical Solution USP 5%, Extra Strength for Men (DailyMed)",
    url: "https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=9a8528df-3cd3-4c85-b7e9-0a0e761d6cbd",
  },
  finasteride: {
    name: "US prescribing information — Finasteride tablets 1 mg, male pattern hair loss (DailyMed, revised 8/2022)",
    url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=00e934bb-c15b-490a-a852-839689a1231a",
  },
  ketoconazole: {
    name: "US Drug Facts label — Nizoral (ketoconazole 1%) anti-dandruff shampoo (DailyMed)",
    url: "https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=a17b7424-ee7e-4fcc-b6b3-0904932ae319",
  },
} satisfies Record<string, Source>;
type SourceKey = keyof typeof SOURCES;

export type Answer = "yes" | "no" | "unsure";
export type QuestionId =
  | "woman" | "under18" | "under12" | "pregnant" | "front" | "sudden" | "family" | "knowCause"
  | "scalp" | "scalpBroken" | "otherScalpMeds" | "heart" | "allergy" | "psa";

export type Question = { id: QuestionId; text: string; help?: string; showIf?: (a: Partial<Record<QuestionId, Answer>>) => boolean };
export const QUESTIONS: Record<QuestionId, Question> = {
  woman: { id: "woman", text: "Is this product for a woman?" },
  under18: { id: "under18", text: "Is the person using it under 18?" },
  under12: { id: "under12", text: "Is the person using it under 12?" },
  pregnant: { id: "pregnant", text: "Are you pregnant, trying to get pregnant, or breastfeeding?", showIf: (a) => a.woman !== "no" },
  front: { id: "front", text: "Is your hair loss mainly at the front — a receding hairline or temples — rather than the top or crown?" },
  sudden: { id: "sudden", text: "Did the hair loss start suddenly, or is it in patches?" },
  family: { id: "family", text: "Does anyone in your family (father, grandfather, uncles, brothers) have similar hair loss?" },
  knowCause: { id: "knowCause", text: "Do you know why you are losing hair — for example, a doctor said it is male-pattern hair loss?" },
  scalp: { id: "scalp", text: "Is your scalp red, inflamed, infected, irritated or painful right now?" },
  scalpBroken: { id: "scalpBroken", text: "Is your scalp broken (cuts, open sores) or inflamed right now?" },
  otherScalpMeds: { id: "otherScalpMeds", text: "Do you use any other medicine on your scalp?" },
  heart: { id: "heart", text: "Do you have any heart disease?" },
  allergy: { id: "allergy", text: "Have you ever had an allergic reaction to any ingredient of this product?" },
  psa: { id: "psa", text: "Do you have, or expect, a PSA (prostate) blood test — or are you over 50?" },
};

type Outcome = "stop" | "doctor" | "note";
type Rule = { q: QuestionId; on: "yes" | "no"; outcome: Outcome; say: string; src: SourceKey };

const MINOXIDIL_RULES: Rule[] = [
  { q: "woman", on: "yes", outcome: "stop", say: "The label says this strength is for men only.", src: "minoxidil" },
  { q: "under18", on: "yes", outcome: "stop", say: "The label says not to use it under 18.", src: "minoxidil" },
  { q: "front", on: "yes", outcome: "stop", say: "The label says not to use it when hair loss is at the front of the scalp; it is for the top (crown) of the head.", src: "minoxidil" },
  { q: "sudden", on: "yes", outcome: "stop", say: "The label says not to use it for sudden or patchy hair loss — that needs a doctor to find the cause.", src: "minoxidil" },
  { q: "family", on: "no", outcome: "stop", say: "The label says not to use it if there is no family history of hair loss.", src: "minoxidil" },
  { q: "knowCause", on: "no", outcome: "stop", say: "The label says not to use it if you don't know the reason for your hair loss.", src: "minoxidil" },
  { q: "scalp", on: "yes", outcome: "stop", say: "The label says not to use it on a scalp that is red, inflamed, infected, irritated or painful.", src: "minoxidil" },
  { q: "otherScalpMeds", on: "yes", outcome: "stop", say: "The label says not to use it with other medicines on the scalp.", src: "minoxidil" },
  { q: "heart", on: "yes", outcome: "doctor", say: "The label says to ask a doctor before use if you have heart disease.", src: "minoxidil" },
];
const FINASTERIDE_RULES: Rule[] = [
  { q: "woman", on: "yes", outcome: "stop", say: "Finasteride is labelled for men only and must not be used during pregnancy.", src: "finasteride" },
  { q: "under18", on: "yes", outcome: "stop", say: "Finasteride is not indicated for children or teenagers.", src: "finasteride" },
  { q: "allergy", on: "yes", outcome: "stop", say: "The label says not to use it if you are allergic to any of its ingredients.", src: "finasteride" },
  { q: "psa", on: "yes", outcome: "doctor", say: "Finasteride lowers PSA test results. Tell the doctor who orders the test that you use it.", src: "finasteride" },
];
const MINOXIDIL_STOP_SIGNS = [
  "chest pain, a fast heartbeat, faintness or dizziness",
  "sudden, unexplained weight gain",
  "swollen hands or feet",
  "scalp irritation or redness",
  "unwanted facial hair",
  "no regrowth after 4 months",
];

export type CheckProduct = {
  id: string; name: string; contains: string; prescription: boolean;
  /** Which label the rules come from, and any gap between that label and this product. */
  basis: string; sources: SourceKey[];
  questions: QuestionId[]; rules: Rule[];
  directions: string[]; stopIf: string[]; notes?: string[];
};

const MINOX_Q: QuestionId[] = ["woman", "under18", "front", "sudden", "family", "knowCause", "scalp", "otherScalpMeds", "heart"];
const comboProduct = (id: string, name: string, strength: string, extra?: string): CheckProduct => ({
  id, name, contains: strength, prescription: true,
  basis: `Contains finasteride, a prescription medicine. Rules come from the US minoxidil 5% Drug Facts label and the US finasteride 1 mg prescribing information (tablets).${extra ? ` ${extra}` : ""} No US label exists for this exact combination, so a doctor must confirm the rest.`,
  sources: ["minoxidil", "finasteride"],
  questions: [...MINOX_Q, "allergy", "psa"],
  rules: [...MINOXIDIL_RULES, ...FINASTERIDE_RULES],
  directions: ["Use it exactly as your doctor and the pack leaflet say — how much, how often and for how long.", "Apply only to the scalp; keep it away from the eyes.", "It is flammable until dry — keep away from fire and flame."],
  stopIf: MINOXIDIL_STOP_SIGNS,
});

export const CHECK_PRODUCTS: CheckProduct[] = [
  {
    id: "mm-growmax-5", name: "Man Matters Growmax 5% Hair Topical Solution", contains: "Minoxidil 5%", prescription: false,
    basis: "Rules come from the US Drug Facts label for minoxidil 5% for men. Your pack's own leaflet comes first if it says something different.",
    sources: ["minoxidil"], questions: MINOX_Q, rules: MINOXIDIL_RULES,
    directions: [
      "Apply 1 mL with the dropper, 2 times a day, directly onto the scalp where the hair is thinning.",
      "Using more, or more often, will not give better results.",
      "Results can start around 2 months; some men need at least 4 months.",
      "Keep using it to keep the regrowth — hair loss returns if you stop.",
      "Only on the scalp: not on other parts of the body. Keep it out of the eyes (rinse with plenty of cool water).",
      "Flammable until dry — keep away from fire and flame.",
    ],
    stopIf: MINOXIDIL_STOP_SIGNS,
  },
  comboProduct("mm-minoxifin", "Man Matters Minoxifin Hair Topical Solution", "Minoxidil 5% + Finasteride 0.1%"),
  comboProduct("mm-minoxifin-advance", "Man Matters Minoxifin Advance Hair Topical Solution", "Minoxidil 5% + Finasteride 0.1%"),
  comboProduct("mm-growmax-plus", "Man Matters Growmax+ Hair Topical Solution", "Minoxidil 10% + Finasteride 0.1%",
    "Its 10% minoxidil is double the strength covered by the US over-the-counter label, which is another reason it needs a doctor."),
  {
    id: "finasteride-1mg", name: "Finasteride 1 mg tablets (any brand)", contains: "Finasteride 1 mg", prescription: true,
    basis: "Prescription medicine. Rules come from the US finasteride 1 mg prescribing information.",
    sources: ["finasteride"], questions: ["woman", "under18", "allergy", "psa"], rules: FINASTERIDE_RULES,
    directions: ["Take it exactly as your doctor prescribed. This page does not give doses or tell you when to start or stop."],
    stopIf: ["any side effect that worries you — tell your doctor"],
    notes: ["Women who are or may become pregnant should not handle crushed or broken tablets. If they touch one, wash the skin with soap and water and speak to a doctor."],
  },
  {
    id: "mm-ketoconazole-shampoo", name: "Man Matters Anti-Dandruff Shampoo (Ketoconazole)", contains: "Ketoconazole", prescription: false,
    basis: "Rules come from the US Drug Facts label for ketoconazole 1% shampoo. Check the strength on your pack — if it isn't 1%, follow your doctor's advice instead.",
    sources: ["ketoconazole"], questions: ["under12", "woman", "pregnant", "scalpBroken", "allergy"],
    rules: [
      { q: "scalpBroken", on: "yes", outcome: "stop", say: "The label says not to use it on a scalp that is broken or inflamed.", src: "ketoconazole" },
      { q: "allergy", on: "yes", outcome: "stop", say: "The label says not to use it if you are allergic to any of its ingredients.", src: "ketoconazole" },
      { q: "under12", on: "yes", outcome: "doctor", say: "The label says to ask a doctor for children under 12.", src: "ketoconazole" },
      { q: "pregnant", on: "yes", outcome: "doctor", say: "The label says to ask a doctor before use if pregnant or breastfeeding.", src: "ketoconazole" },
    ],
    directions: [
      "Wet hair thoroughly, apply, lather well, rinse thoroughly, then repeat.",
      "Use every 3–4 days for up to 8 weeks (or as your doctor says), then only as needed for dandruff.",
      "Keep it out of the eyes; if it gets in, rinse thoroughly with water.",
    ],
    stopIf: ["a rash appears", "dandruff gets worse, or doesn't improve in 2–4 weeks"],
  },
];
export const checkProduct = (id: string) => CHECK_PRODUCTS.find((p) => p.id === id);

export type Finding = { outcome: Outcome; say: string; src: Source };
export type Verdict = { level: "stop" | "doctor" | "clear"; findings: Finding[]; unsure: QuestionId[] };

export const visibleQuestions = (p: CheckProduct, a: Partial<Record<QuestionId, Answer>>) =>
  p.questions.map((q) => QUESTIONS[q]).filter((q) => !q.showIf || q.showIf(a));

/** Pure rule engine. "Not sure" on any question that has a rule sends the user to a doctor. */
export function evaluate(p: CheckProduct, a: Partial<Record<QuestionId, Answer>>): Verdict {
  const shown = new Set(visibleQuestions(p, a).map((q) => q.id));
  const findings: Finding[] = [];
  const unsure: QuestionId[] = [];
  for (const q of shown) if (a[q] === "unsure" && p.rules.some((r) => r.q === q)) unsure.push(q);
  for (const r of p.rules) if (shown.has(r.q) && a[r.q] === r.on && !findings.some((f) => f.say === r.say)) findings.push({ outcome: r.outcome, say: r.say, src: SOURCES[r.src] });
  const level = findings.some((f) => f.outcome === "stop") ? "stop" : findings.some((f) => f.outcome === "doctor") || unsure.length || p.prescription ? "doctor" : "clear";
  return { level, findings, unsure };
}
