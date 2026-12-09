"use client";

import { useState } from "react";
import {
  BRAND, BRAND_CATALOG, EVIDENCE, HAIR_STAGES, BRAND_PRODUCTS, MISSED, PRODUCTS, ROUTINE, brandProductsFor, SOURCES, STAGES, questionsFor, symptomsFor, uses,
  type Level, type ProductId, type SourceKey, type Stage,
} from "@/lib/content";
import type { AskAnswer } from "@/lib/ask";
import { type Extra, actions, addDays, daysBetween, fromKey, today, useAppState, type CheckIn, type State } from "@/lib/store";

type Tab = "today" | "progress" | "help";
type View = Tab | "log" | "stop" | "report" | "extra" | "expect";
type HelpFocus = "symptom" | "noresult" | null;
const DRUGS = ["minoxidil", "finasteride"] as const;
type Drug = (typeof DRUGS)[number];

const drugName: Record<Drug, string> = { minoxidil: "Minoxidil", finasteride: "Finasteride" };

/** The day's doses in order, so "Up next" can always show one thing to do. */
type Dose = { drug: Drug; title: string; hint: string };
function dosePlan(p: ProductId): Dose[] {
  const am: Dose = { drug: "minoxidil", title: "Morning dose of minoxidil", hint: "On a dry scalp and dry hair." };
  const tab: Dose = { drug: "finasteride", title: "Finasteride tablet", hint: "One tablet, at about the same time each day." };
  const pm: Dose = { drug: "minoxidil", title: "Night dose of minoxidil", hint: "On a dry scalp. Wash your fingertips afterwards." };
  return p === "minoxidil" ? [am, pm] : p === "finasteride" ? [tab] : [am, tab, pm];
}

/** One scalp solution with minoxidil + finasteride: applied 1 or 2 times a day, as the user's doctor or label says. */
function comboPlan(times: 1 | 2): Dose[] {
  const hint = "On a dry scalp, the amount your doctor or the label says. Wash your hands afterwards.";
  return times === 1
    ? [{ drug: "minoxidil", title: "Apply your scalp solution", hint }]
    : [{ drug: "minoxidil", title: "Morning application", hint }, { drug: "minoxidil", title: "Night application", hint }];
}

/** The user's daily plan. */
const planOf = (s: State) => (s.combo ? comboPlan(s.appsPerDay ?? 1) : dosePlan(s.product!));

/** Name of the brand product the user said they use, if any (never a recommendation). */
const myProduct = (s: State) => BRAND_PRODUCTS.find((b) => b.id === s.brandProduct)?.name ?? null;

const C = {
  ink: "text-[#1F2A24]",
  muted: "text-[#6B706A]",
  card: "mb-3 rounded-3xl border border-[#F0EBE3] bg-white p-5",
  primary: "rounded-full bg-[#1F2A24] font-bold text-white transition active:scale-[0.98] disabled:opacity-40",
  ghost: "rounded-full border border-[#1F2A24] font-bold text-[#1F2A24] transition active:scale-[0.98]",
};

export default function OnTrack() {
  const state = useAppState();
  const [view, setView] = useState<View>("today");
  const [focus, setFocus] = useState<HelpFocus>(null);

  if (!state) return <Shell><div className={`p-8 text-center text-sm ${C.muted}`}>Loading…</div></Shell>;
  if (!state.product || !state.startDate) return <Shell><Onboarding /></Shell>;

  const go = (v: View, f: HelpFocus = null) => { setFocus(f); setView(v); window.scrollTo({ top: 0 }); };
  const tab: Tab = view === "log" || view === "stop" || view === "extra" ? "today" : view === "report" || view === "expect" ? "progress" : view;

  return (
    <Shell tab={tab} onTab={(t) => go(t)}>
      {view === "today" && <Today s={state} go={go} />}
      {view === "log" && <LogView s={state} done={() => go("today")} />}
      {view === "progress" && <Progress s={state} go={go} />}
      {view === "stop" && <StopCheck s={state} go={go} />}
      {view === "report" && <MonthlyReport s={state} back={() => go("progress")} />}
      {view === "extra" && <AddExtra back={() => go("today")} />}
      {view === "expect" && <Expect s={state} back={() => go("progress")} />}
      {view === "help" && <Help key={focus ?? "none"} s={state} focus={focus} />}
    </Shell>
  );
}

/* ---------------- layout ---------------- */

function Shell({ children, tab, onTab }: { children: React.ReactNode; tab?: Tab; onTab?: (t: Tab) => void }) {
  const tabs: { id: Tab; label: string }[] = [
    { id: "today", label: "Today" },
    { id: "progress", label: "Progress" },
    { id: "help", label: "Help" },
  ];
  return (
    <div className={`mx-auto flex min-h-dvh w-full max-w-md flex-col bg-[#FAF7F2] ${C.ink}`}>
      <header className="flex items-center justify-between px-5 pt-5 pb-2">
        <div className="flex items-center gap-2">
          <Leaf className="h-6 w-6" />
          <span className="text-[15px] font-bold tracking-tight">OnTrack</span>
        </div>
        <span className={`rounded-full border border-[#ECE6DC] bg-white px-2.5 py-1 text-[11px] ${C.muted}`}>Saved on this device only</span>
      </header>
      <main className="flex-1 px-5 pb-4">{children}</main>
      <footer className={`px-6 pb-32 text-[11px] leading-relaxed ${C.muted}`}>
        Not medical advice. OnTrack shows general information from public health sources (linked on each answer) and
        does not replace your doctor. An independent student project, not affiliated with or endorsed by any brand.
      </footer>
      {tab && onTab && (
        <nav className="fixed inset-x-0 bottom-4 z-10 px-4">
          <div className="mx-auto grid h-16 max-w-sm grid-cols-3 rounded-full border border-[#ECE6DC] bg-white/95 shadow-[0_8px_24px_rgba(31,42,36,0.08)] backdrop-blur">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => onTab(t.id)}
                className={`flex items-center justify-center gap-1.5 text-[13px] ${tab === t.id ? "font-bold" : `font-medium ${C.muted}`}`}
                aria-current={tab === t.id ? "page" : undefined}
              >
                {tab === t.id && <span className="h-2 w-2 rounded-full bg-[#7FA88E]" />}
                {t.label}
              </button>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}

function Leaf({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 21v-8" stroke="#2F5D46" strokeWidth="2" strokeLinecap="round" />
      <path d="M12 14c-1-5-6-6-8-3 2 4 6 4 8 3zM12 12c1-5 6-6 8-3-2 4-6 4-8 3z" fill="#B9D3BF" stroke="#2F5D46" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`${C.card} ${className}`}>{children}</section>;
}

function Source({ k }: { k: SourceKey | SourceKey[] | null }) {
  if (!k) return <p className={`mt-2 text-[11px] ${C.muted}`}>Not covered by our sources — ask a doctor.</p>;
  const keys = Array.isArray(k) ? k : [k];
  return (
    <p className={`mt-2 text-[11px] ${C.muted}`}>
      Source:{" "}
      {keys.map((x, i) => (
        <span key={x}>
          {i > 0 && " · "}
          <a className="underline hover:text-[#2F5D46]" href={SOURCES[x].url} target="_blank" rel="noreferrer">{SOURCES[x].name}</a>
        </span>
      ))}
    </p>
  );
}

const levelStyle: Record<Level, { chip: string; label: string; box: string; dot: string }> = {
  ok: { chip: "bg-white/70 text-[#2F5D46]", label: "Common", box: "bg-[#E4EEE6]", dot: "bg-[#7FA88E]" },
  doctor: { chip: "bg-white/70 text-[#9A4A1F]", label: "Mention to your doctor", box: "bg-[#FDEBDD]", dot: "bg-[#E8A57E]" },
  urgent: { chip: "bg-white/80 text-[#9B2C1F]", label: "Get help now", box: "bg-[#FBE2DE]", dot: "bg-[#D9695A]" },
};

/* ---------------- onboarding ---------------- */

function Onboarding() {
  const [step, setStep] = useState(0);

  if (step === 0)
    return (
      <div className="pt-6">
        <div className="relative overflow-hidden rounded-[28px] bg-[#E4EEE6] p-6">
          <Leaf className="absolute -right-3 -top-2 h-28 w-28 opacity-70" />
          <h1 className="max-w-[260px] text-[26px] font-bold leading-tight tracking-tight">Hair treatments are slow. We’ll help you stick with it.</h1>
          <p className="mt-3 text-sm leading-relaxed text-[#3A423C]">
            Know where you are on your timeline, tick off each dose, and find out what’s common and what’s worth a call to
            your doctor — all from public health sources.
          </p>
        </div>
        <ul className="mt-5 space-y-3 text-sm">
          {[
            ["#E4EEE6", "One thing to do next, every day"],
            ["#FDEBDD", "Straight answers when something feels off"],
            ["#EEF0FA", "No sign-up. Nothing leaves your phone."],
          ].map(([bg, t]) => (
            <li key={t} className="flex items-center gap-3">
              <span className="h-8 w-8 shrink-0 rounded-xl" style={{ background: bg }} />
              {t}
            </li>
          ))}
        </ul>
        <button onClick={() => setStep(1)} className={`${C.primary} mt-8 h-14 w-full text-base`}>Get started</button>
      </div>
    );

  return <SetupPlan />;
}

type Mode = "photo" | "type" | "pick";
const COMBO_LABEL = "Minoxidil + finasteride in one scalp solution";

/** Shrinks a photo in the browser before upload (max 1280 px, JPEG), so it is small and fast. */
async function shrinkPhoto(file: File): Promise<{ image: string; mime: string }> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return { image: canvas.toDataURL("image/jpeg", 0.82).split(",")[1], mime: "image/jpeg" };
}

function SetupPlan() {
  const [mode, setMode] = useState<Mode>(AI_ENABLED ? "photo" : "pick");
  const [product, setProduct] = useState<ProductId | null>(null);
  const [brandPick, setBrandPick] = useState<string | null>(null);
  const [combo, setCombo] = useState(false);
  const [times, setTimes] = useState<1 | 2 | null>(null);
  const [found, setFound] = useState<{ name: string; sure: boolean } | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [start, setStart] = useState(today());
  const max = today();
  const brandList = product ? brandProductsFor(product) : [];

  async function identify(body: object) {
    setBusy(true); setErr(null); setFound(null);
    try {
      const r = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/identify`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      const d = await r.json();
      if (!r.ok || d.error) { setErr(d.error ?? "Couldn’t recognise it. Please pick from the list."); setMode("pick"); return; }
      if (!d.treatment) { setErr("We couldn’t tell if that’s minoxidil or finasteride. Please pick below."); setMode("pick"); return; }
      setProduct(d.treatment);
      setBrandPick(d.matchedId);
      setCombo(d.treatment === "both" && d.form === "scalp"); setTimes(null);
      const isCombo = d.treatment === "both" && d.form === "scalp";
      setFound({ name: d.productName ?? (isCombo ? COMBO_LABEL : PRODUCTS.find((p) => p.id === d.treatment)!.label), sure: d.confidence === "high" });
    } catch {
      setErr("No connection. Please pick from the list."); setMode("pick");
    } finally {
      setBusy(false);
    }
  }

  async function onPhoto(file?: File) {
    if (!file) return;
    try {
      await identify(await shrinkPhoto(file));
    } catch {
      setErr("That photo couldn’t be opened. Try a JPG or PNG, or pick from the list."); setMode("pick");
    }
  }

  const plan = product ? (combo ? (times ? comboPlan(times) : []) : dosePlan(product)) : [];
  const review = product && start ? reviewTarget({ product, startDate: start, checkins: {} }) : null;

  function begin() {
    if (!product) return;
    actions.setup(product, start, brandPick, combo, combo ? times : null);
    if (review) actions.setReview(review.date);
  }

  const tabs: [Mode, string][] = AI_ENABLED ? [["photo", "Photo"], ["type", "Type it"], ["pick", "Pick"]] : [["pick", "Pick"]];

  return (
    <div className="pt-4">
      <h2 className="text-xl font-bold">Add your treatment</h2>
      <p className={`text-xs ${C.muted}`}>We’ll build your daily plan from it. Photos are only used to read the label and aren’t saved.</p>

      {tabs.length > 1 && (
        <div role="tablist" className="mt-3 flex gap-1 rounded-full bg-[#EFEAE2] p-1">
          {tabs.map(([m, label]) => (
            <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setErr(null); }}
              className={`h-10 flex-1 rounded-full text-sm font-semibold ${mode === m ? "bg-white shadow-sm" : "text-[#6B706A]"}`}>
              {label}
            </button>
          ))}
        </div>
      )}

      <div className="mt-3">
        {mode === "photo" && (
          <label className={`flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#D9D2C6] bg-white p-5 text-center ${busy ? "opacity-60" : ""}`}>
            <span className="text-base font-bold">{busy ? "Reading the label…" : "Take or upload a photo"}</span>
            <span className={`mt-1 text-xs ${C.muted}`}>Of the bottle, box or strip. Make sure the name is readable.</span>
            <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={busy}
              onChange={(e) => { onPhoto(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        )}

        {mode === "type" && (
          <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) identify({ text }); }}>
            <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={300} rows={2}
              placeholder="e.g. Minoxidil 5% serum, or “main roz ek finasteride goli leta hoon”"
              className="w-full rounded-2xl border border-[#ECE6DC] bg-white p-3.5 text-sm" />
            <button disabled={busy || !text.trim()} className={`${C.primary} mt-2 h-12 w-full text-sm`}>
              {busy ? "Finding it…" : "Find my treatment"}
            </button>
          </form>
        )}

        {mode === "pick" && (
          <div className="space-y-2">
            {PRODUCTS.map((p) => (
              <button key={p.id} onClick={() => { setProduct(p.id); setBrandPick(null); setFound(null); setCombo(false); }} aria-pressed={product === p.id && !combo}
                className={`w-full rounded-2xl border p-4 text-left transition ${product === p.id && !combo ? "border-[#1F2A24] bg-white ring-1 ring-[#1F2A24]" : "border-[#ECE6DC] bg-white"}`}>
                <div className="text-sm font-semibold">{p.label}</div>
                <div className={`text-xs ${C.muted}`}>{p.hint}</div>
              </button>
            ))}
            <button onClick={() => { setProduct("both"); setCombo(true); setBrandPick(null); setFound(null); }} aria-pressed={combo}
              className={`w-full rounded-2xl border p-4 text-left transition ${combo ? "border-[#1F2A24] bg-white ring-1 ring-[#1F2A24]" : "border-[#ECE6DC] bg-white"}`}>
              <div className="text-sm font-semibold">{COMBO_LABEL}</div>
              <div className={`text-xs ${C.muted}`}>A single liquid or spray with both, applied to the scalp</div>
            </button>
            {brandList.length > 0 && (
              <div className="pt-2">
                <p className="text-sm font-semibold">Which product is it? <span className={`font-normal ${C.muted}`}>(optional)</span></p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[...brandList.map((b) => ({ id: b.id, name: b.name, bp: b })), { id: "", name: "Another brand / not sure", bp: null }].map((b) => (
                    <button key={b.id || "none"} onClick={() => { setBrandPick(b.id || null); if (b.bp) { setProduct(b.bp.contains); setCombo(b.bp.form === "topical-combo"); } }} aria-pressed={(brandPick ?? "") === b.id}
                      className={`rounded-full px-4 py-2.5 text-sm ${(brandPick ?? "") === b.id ? "bg-[#1F2A24] font-semibold text-white" : "border border-[#E6E0D6] bg-white font-medium"}`}>
                      {b.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        {err && <p role="alert" className="mt-2 text-sm text-[#9A4A2A]">{err}</p>}
      </div>

      {found && (
        <div className="mt-3 rounded-2xl bg-[#E4EEE6] p-4" aria-live="polite">
          <p className="text-xs font-semibold text-[#3D6B52]">Found</p>
          <p className="font-bold">{found.name}</p>
          <p className="text-sm">{combo ? (found.name === COMBO_LABEL ? "" : COMBO_LABEL) : found.name !== PRODUCTS.find((p) => p.id === product)?.label ? PRODUCTS.find((p) => p.id === product)?.label : ""}</p>
          {!found.sure && <p className={`mt-1 text-xs ${C.muted}`}>Not fully sure — check this is right, or switch to Pick.</p>}
        </div>
      )}

      {product && combo && (
        <div className="mt-6">
          <p className="text-lg font-bold">How often do you apply it?</p>
          <p className={`text-xs ${C.muted}`}>As your doctor or the label says. Our health sources don’t cover combined scalp solutions.</p>
          <div className="mt-2 flex gap-2">
            {([1, 2] as const).map((n) => (
              <button key={n} onClick={() => setTimes(n)} aria-pressed={times === n}
                className={`h-12 flex-1 rounded-full text-sm ${times === n ? "bg-[#1F2A24] font-semibold text-white" : "border border-[#E6E0D6] bg-white font-medium"}`}>
                {n === 1 ? "Once a day" : "Twice a day"}
              </button>
            ))}
          </div>
        </div>
      )}

      {product && (
        <>
          <label className="mt-6 block text-lg font-bold" htmlFor="start">When did you start?</label>
          <p className={`text-xs ${C.muted}`}>Pick today if you are starting now. An estimate is fine.</p>
          <input id="start" type="date" value={start} max={max} onChange={(e) => setStart(e.target.value)}
            className="mt-2 w-full rounded-2xl border border-[#ECE6DC] bg-white p-3.5" />

          <section className={`${C.card} mt-5`} aria-label="Your plan">
            <p className="text-xs font-semibold text-[#3D6B52]">Your plan, made for you</p>
            <ul className="mt-2 space-y-1.5 text-sm">
              {plan.map((d) => <li key={d.title}>• {d.title} <span className={C.muted}>— {d.hint}</span></li>)}
              {review && <li>• Review day <b>{fmtDate(review.date)}</b> <span className={C.muted}>({review.label} in, the first fair point to judge it)</span></li>}
            </ul>
            <p className={`mt-2 text-xs ${C.muted}`}>
              {combo
                ? "How often: as you told us, from your doctor or label. Timeline: MedlinePlus (minoxidil) and NHS (finasteride)."
                : `Based on ${[plan.some((d) => d.drug === "minoxidil") && "MedlinePlus", plan.some((d) => d.drug === "finasteride") && "NHS"].filter(Boolean).join(" and ")} guidance.`}{" "}
              If your doctor told you something different, follow your doctor.
            </p>
          </section>
        </>
      )}

      <button disabled={!product || !start || start > max || (combo && !times)} onClick={begin} className={`${C.primary} mt-5 h-14 w-full text-base`}>
        Start my plan
      </button>
    </div>
  );
}

/* ---------------- today ---------------- */

function stageAt(stages: Stage[], week: number) {
  return stages.find((s) => week >= s.fromWeek && (s.toWeek === null || week < s.toWeek)) ?? stages[stages.length - 1];
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function Today({ s, go }: { s: State; go: (v: View, f?: HelpFocus) => void }) {
  const t = today();
  const day = daysBetween(s.startDate!, t) + 1;
  const week = Math.floor((day - 1) / 7);
  const ci = s.checkins[t];
  const plan = planOf(s);
  const need = plan.length;
  const taken = Math.min(ci?.doses ?? 0, need);
  const handled = Math.min(taken + (ci?.skipped ?? 0), need);
  const next = plan[handled];
  const [missed, setMissed] = useState(false);
  const st = streak(s);
  const anyLogged = Object.keys(s.checkins).length > 0;
  const urgent = ci?.symptoms.map((id) => symptomsFor(s.product!).find((x) => x.id === id)).filter((x) => x?.level === "urgent") ?? [];

  const update = (patch: Partial<CheckIn>) => {
    const base: CheckIn = ci ?? { doses: 0, symptoms: [] };
    actions.saveCheckIn(t, { ...base, ...patch });
    setMissed(false);
  };

  const headline = taken >= need ? "All done for today" : st > 0 || taken > 0 ? "You’re right on track" : anyLogged ? "Welcome back" : "Let’s start today";

  return (
    <>
      {urgent.length > 0 && (
        <section className="mb-3 rounded-3xl bg-[#FBE2DE] p-5">
          <div className="text-sm font-bold text-[#9B2C1F]">You logged something that needs a doctor now</div>
          <p className="mt-1 text-sm text-[#5A2019]">{urgent[0]!.advice}</p>
        </section>
      )}

      <p className={`mt-2 text-sm font-medium ${C.muted}`}>{greeting()}</p>
      <h1 className="mt-1 text-[28px] font-bold leading-tight tracking-tight">{headline}</h1>
      <div className="mt-3 flex gap-2">
        <Pill>Week {week + 1}</Pill>
        <Pill>{st} day streak</Pill>
      </div>

      {next ? (
        <section className="relative mt-5 mb-3 overflow-hidden rounded-[28px] bg-[#E4EEE6] p-5">
          <Leaf className="pointer-events-none absolute -right-2 -top-1 h-24 w-24 opacity-60" />
          <span className="text-[13px] font-semibold text-[#3D6B52]">Up next · {taken} of {need} done today</span>
          <p className="mt-2 max-w-[240px] text-[22px] font-bold leading-tight">{next.title}</p>
          <p className="mt-1.5 max-w-[270px] text-sm leading-relaxed text-[#4A524C]">{next.hint}</p>
          {myProduct(s) && <p className="mt-1 text-xs font-semibold text-[#3D6B52]">Your product: {myProduct(s)}</p>}

          {missed ? (
            <div className="mt-4 rounded-2xl bg-white/80 p-4">
              <p className="text-sm leading-relaxed">{MISSED[next.drug].text}</p>
              <Source k={MISSED[next.drug].source} />
              <div className="mt-3 flex gap-2">
                <button onClick={() => update({ skipped: (ci?.skipped ?? 0) + 1 })} className={`${C.primary} h-11 flex-1 text-sm`}>Skip this one</button>
                <button onClick={() => update({ doses: taken + 1 })} className="h-11 rounded-full bg-white px-4 text-sm font-semibold">I’ve taken it now</button>
              </div>
            </div>
          ) : (
            <div className="mt-5 flex gap-2.5">
              <button onClick={() => update({ doses: taken + 1 })} className={`${C.primary} h-12 flex-1 text-[15px]`}>Mark as done</button>
              <button onClick={() => setMissed(true)} className="h-12 rounded-full bg-white/70 px-5 text-[15px] font-semibold">I missed it</button>
            </div>
          )}
        </section>
      ) : (
        <section className="mt-5 mb-3 rounded-[28px] bg-[#E4EEE6] p-5">
          <span className="text-[13px] font-semibold text-[#3D6B52]">{taken} of {need} done today</span>
          <p className="mt-2 text-[22px] font-bold leading-tight">{taken >= need ? "Nice — that’s everything for today." : "Today is handled."}</p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#4A524C]">See you tomorrow. Consistency is what makes these treatments work.</p>
        </section>
      )}
      <button onClick={() => go("log")} className="mb-4 ml-1 text-[13px] font-semibold text-[#2F5D46] underline-offset-2 hover:underline">
        Edit today’s log
      </button>

      {s.reviewDate && <ReviewCard s={s} go={go} />}
      <ExtrasCard s={s} go={go} />

      {DRUGS.filter((d) => uses(s.product!, d)).map((d) => <Journey key={d} drug={d} week={week} showName={s.product === "both"} />)}

      <div className="grid grid-cols-2 gap-2.5">
        <button onClick={() => go("help", "symptom")} className="flex min-h-[112px] flex-col justify-between rounded-3xl bg-[#FDEBDD] p-4 text-left">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#B5562A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z" /></svg>
          <span><span className="block text-[15px] font-bold">Noticed something?</span><span className="mt-0.5 block text-xs text-[#5C524A]">Itch, shedding, more</span></span>
        </button>
        <button onClick={() => go("stop")} className="flex min-h-[112px] flex-col justify-between rounded-3xl bg-[#EEF0FA] p-4 text-left">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#4A55A2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
          <span><span className="block text-[15px] font-bold">Thinking of stopping?</span><span className="mt-0.5 block text-xs text-[#52566E]">A 30-second check first</span></span>
        </button>
      </div>
    </>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full border border-[#ECE6DC] bg-white px-3 py-1.5 text-[13px] font-semibold">{children}</span>;
}

function Journey({ drug, week, showName }: { drug: Drug; week: number; showName: boolean }) {
  const stages = STAGES[drug];
  const cur = stageAt(stages, week);
  const firstResults = stages.find((st) => /first results/i.test(st.title)) ?? stages[1];
  const markMonth = Math.round(firstResults.fromWeek / 4.33);
  const monthsIn = week / 4.33;
  const weeksToGo = firstResults.fromWeek - week;
  const [open, setOpen] = useState(false);

  return (
    <Card>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[15px] font-bold">{showName ? `${drugName[drug]} journey` : "Your journey so far"}</span>
        <span className={`text-xs ${C.muted}`}>{cur.title}</span>
      </div>
      <div className="mt-4 grid grid-cols-12 gap-1" aria-label={`About ${Math.floor(monthsIn)} of 12 months`}>
        {Array.from({ length: 12 }, (_, i) => {
          const fill = Math.max(0, Math.min(1, monthsIn - i));
          return (
            <span
              key={i}
              className={`h-2 rounded ${i === markMonth - 1 && fill < 1 ? "ring-[1.5px] ring-inset ring-[#E8A57E]" : ""}`}
              style={{ background: fill >= 1 ? "#7FA88E" : fill > 0 ? `linear-gradient(90deg,#7FA88E ${fill * 100}%,#E6E0D6 ${fill * 100}%)` : "#E6E0D6" }}
            />
          );
        })}
      </div>
      <div className={`mt-2 flex justify-between text-[11px] ${C.muted}`}>
        <span>Start</span><span>Month {markMonth}: first changes can show</span><span>1 yr</span>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-[#3A423C]">
        {cur.expect}
        {weeksToGo > 0 && ` About ${weeksToGo} week${weeksToGo === 1 ? "" : "s"} to month ${markMonth}.`}
      </p>
      {open && <p className="mt-2 text-sm leading-relaxed text-[#3A423C]"><b>Tip:</b> {cur.tip}</p>}
      <div className="flex items-center justify-between">
        <Source k={cur.source} />
        <button onClick={() => setOpen(!open)} className="mt-2 text-xs font-semibold text-[#2F5D46]" aria-expanded={open}>{open ? "Hide tip" : "Show tip"}</button>
      </div>
    </Card>
  );
}

function streak(s: State) {
  const need = planOf(s).length;
  let n = 0;
  let d = today();
  // today only counts once it is complete; otherwise start from yesterday
  if (!((s.checkins[d]?.doses ?? 0) >= need)) d = addDays(d, -1);
  while ((s.checkins[d]?.doses ?? 0) >= need) { n++; d = addDays(d, -1); }
  return n;
}

/* ---------------- edit today's log ---------------- */

function LogView({ s, done }: { s: State; done: () => void }) {
  const t = today();
  const prev = s.checkins[t];
  const need = planOf(s).length;
  const [doses, setDoses] = useState(Math.min(prev?.doses ?? 0, need));
  const [note, setNote] = useState(prev?.note ?? "");

  const save = () => {
    const c: CheckIn = {
      doses, symptoms: prev?.symptoms ?? [],
      skipped: Math.min(prev?.skipped ?? 0, need - doses),
      ...(note.trim() ? { note: note.trim().slice(0, 280) } : {}),
    };
    actions.saveCheckIn(t, c);
    done();
  };

  return (
    <>
      <div className="mt-2 mb-4 flex items-center gap-3">
        <BackButton onClick={done} />
        <span className={`text-sm font-medium ${C.muted}`}>Today’s log</span>
      </div>
      <Card>
        <h3 className="text-[15px] font-bold">Doses taken today</h3>
        <p className={`text-xs ${C.muted}`}>
          {s.combo ? `Scalp solution ${need}×` : DRUGS.filter((d) => uses(s.product!, d)).map((d) => `${drugName[d]} ${ROUTINE[d].perDay}×`).join(" + ")} = {need} a day
        </p>
        <div className="mt-3 flex gap-2">
          {Array.from({ length: need + 1 }, (_, i) => (
            <button
              key={i}
              onClick={() => setDoses(i)}
              aria-pressed={doses === i}
              className={`h-12 flex-1 rounded-2xl text-base font-semibold ${doses === i ? "bg-[#1F2A24] text-white" : "border border-[#ECE6DC] bg-white"}`}
            >
              {i}
            </button>
          ))}
        </div>
      </Card>
      <Card>
        <label htmlFor="note" className="text-[15px] font-bold">Note to self (optional)</label>
        <p className={`text-xs ${C.muted}`}>Stays on this device. Please don’t write names or phone numbers.</p>
        <textarea
          id="note" value={note} maxLength={280} rows={2}
          onChange={(e) => setNote(e.target.value)}
          className="mt-2 w-full rounded-2xl border border-[#ECE6DC] bg-[#FAF7F2] p-3 text-sm"
          placeholder="e.g. forgot at night, was travelling"
        />
      </Card>
      <p className={`mb-4 px-1 text-xs ${C.muted}`}>To log a symptom, use <b>Help → What are you noticing?</b></p>
      <button onClick={save} className={`${C.primary} h-14 w-full text-base`}>Save</button>
    </>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label="Back" className="grid h-10 w-10 place-items-center rounded-full border border-[#ECE6DC] bg-white">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
    </button>
  );
}

/* ---------------- progress ---------------- */

/** Last-28-day numbers, counted from the later of the start date and the first check-in, so a
 *  backdated start date does not count the days before the app was used as missed. */
function recentStats(s: State) {
  const need = planOf(s).length;
  const t = today();
  const first = Object.keys(s.checkins).sort()[0];
  const from = first && first > s.startDate! ? first : s.startDate!;
  const span = Math.min(28, Math.max(daysBetween(from, t) + 1, 1));
  const days = Array.from({ length: 28 }, (_, i) => addDays(t, i - 27));
  const range = days.slice(28 - span);
  const doses = range.reduce((n, d) => n + Math.min(s.checkins[d]?.doses ?? 0, need), 0);
  const adherence = Math.round((doses / (span * need)) * 100);
  const week = Math.floor(daysBetween(s.startDate!, t) / 7) + 1;
  const counts = new Map<string, number>();
  range.forEach((d) => s.checkins[d]?.symptoms.forEach((x) => counts.set(x, (counts.get(x) ?? 0) + 1)));
  return { need, t, first, span, days, adherence, week, counts };
}

const treatmentName = (p: ProductId) => (p === "both" ? "Minoxidil + finasteride" : p === "minoxidil" ? "Minoxidil" : "Finasteride");
const fmtDate = (k: string, year = true) => fromKey(k).toLocaleDateString(undefined, { day: "numeric", month: "short", ...(year ? { year: "numeric" } : {}) });

function summaryText(s: State) {
  const { t, span, adherence, week, counts } = recentStats(s);
  const symList = symptomsFor(s.product!);
  return [
    `OnTrack summary (${fmtDate(t)})`,
    `Treatment: ${treatmentName(s.product!)}`,
    `Started: ${fmtDate(s.startDate!)} (week ${week})`,
    `Doses taken, last ${span} day${span === 1 ? "" : "s"}: ${adherence}%`,
    `Symptoms logged: ${counts.size ? [...counts].map(([id, n]) => `${symList.find((x) => x.id === id)?.label ?? id} ×${n}`).join(", ") : "none"}`,
    ...(s.reviewDate ? [`Planned review day: ${fmtDate(s.reviewDate)}`] : []),
    "Self-recorded in OnTrack. Not a medical record.",
  ].join("\n");
}

async function shareSummary(s: State): Promise<string | null> {
  const text = summaryText(s);
  try {
    if (navigator.share) { await navigator.share({ title: "OnTrack summary", text }); return "Shared"; }
    await navigator.clipboard.writeText(text);
    return "Summary copied — paste it to your doctor";
  } catch {
    return null; // user cancelled
  }
}

function Progress({ s, go }: { s: State; go: (v: View, f?: HelpFocus) => void }) {
  const { need, t, first, span, days, adherence, week, counts } = recentStats(s);
  const symList = symptomsFor(s.product!);
  const [confirm, setConfirm] = useState(false);
  const [shared, setShared] = useState<string | null>(null);
  const st = streak(s);
  const product = PRODUCTS.find((p) => p.id === s.product)?.label;
  const headline = !first ? "Your progress will show here" : adherence >= 80 ? "Steady and consistent" : "Building the habit";

  const share = async () => setShared(await shareSummary(s));

  return (
    <>
      <p className={`mt-2 text-sm font-medium ${C.muted}`}>{span === 1 ? "Today" : `Last ${span} days`}</p>
      <h1 className="mt-1 mb-5 text-[28px] font-bold leading-tight tracking-tight">{headline}</h1>

      <Card>
        <div className={`grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium ${C.muted}`}>
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <div key={i}>{d}</div>)}
        </div>
        <div className="mt-2 grid grid-cols-7 gap-1.5">
          {Array.from({ length: (fromKey(days[0]).getDay() + 6) % 7 }, (_, i) => <div key={`pad${i}`} />)}
          {days.map((d) => {
            const c = s.checkins[d];
            const before = d < s.startDate!;
            const frac = c ? Math.min(c.doses, need) / need : 0;
            const bg = before ? "border border-dashed border-[#E6E0D6]" : frac >= 1 ? "bg-[#7FA88E] text-white" : frac > 0 ? "bg-[#C6DBCB]" : "bg-[#EFEAE2]";
            return (
              <div key={d} title={d} className={`grid aspect-square place-items-center rounded-lg text-[10px] ${bg} ${d === t ? "ring-2 ring-[#1F2A24] ring-offset-2 ring-offset-white" : ""}`}>
                {fromKey(d).getDate()}
              </div>
            );
          })}
        </div>
        <div className={`mt-3 flex flex-wrap gap-3 text-[11px] ${C.muted}`}>
          <Legend c="bg-[#7FA88E]" l="All doses" /><Legend c="bg-[#C6DBCB]" l="Some" /><Legend c="bg-[#EFEAE2]" l="None logged" />
        </div>
      </Card>

      <div className="mb-3 grid grid-cols-3 gap-2.5">
        <Stat bg="bg-[#E4EEE6]" value={`${adherence}%`} label="doses taken" />
        <Stat bg="bg-[#FDEBDD]" value={`${st} day${st === 1 ? "" : "s"}`} label="current streak" />
        <Stat bg="bg-[#EEF0FA]" value={`Wk ${week}`} label="of treatment" />
      </div>

      <Card>
        <h3 className="text-[15px] font-bold">Things you logged</h3>
        {counts.size === 0 ? (
          <p className={`mt-1 text-sm ${C.muted}`}>Nothing logged in the last 4 weeks.</p>
        ) : (
          <ul className="mt-2 space-y-2 text-sm">
            {[...counts].sort((a, b) => b[1] - a[1]).map(([id, n]) => {
              const x = symList.find((y) => y.id === id);
              if (!x) return null;
              return (
                <li key={id} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${levelStyle[x.level].dot}`} />{x.label}</span>
                  <span className={`shrink-0 ${C.muted}`}>{n === 1 ? "once" : `${n} times`} · {levelStyle[x.level].label.toLowerCase()}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <button onClick={() => go("expect")} className={`${C.ghost} mb-2 w-full py-3.5 text-[15px]`}>What to realistically expect</button>
      <button onClick={() => go("report")} className={`${C.primary} mb-2 w-full py-3.5 text-[15px]`}>Month-by-month report</button>
      <button onClick={share} className={`${C.ghost} mb-2 w-full py-3.5 text-[15px]`}>Share summary with my doctor</button>
      {shared && <p className="mb-3 text-center text-xs font-semibold text-[#2F5D46]">{shared}</p>}

      <Card className="mt-3">
        <h3 className="text-[15px] font-bold">Your data</h3>
        <p className={`mt-1 text-xs ${C.muted}`}>Started {fromKey(s.startDate!).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })} · {product}</p>
        <div className="mt-3 flex gap-2">
          <button
            className="h-11 flex-1 rounded-full border border-[#ECE6DC] text-sm font-semibold"
            onClick={() => {
              const url = URL.createObjectURL(new Blob([actions.exportJson()], { type: "application/json" }));
              const a = document.createElement("a");
              a.href = url; a.download = "ontrack-data.json"; a.click();
              URL.revokeObjectURL(url);
            }}
          >
            Download my data
          </button>
          {confirm ? (
            <button className="h-11 flex-1 rounded-full bg-[#9B2C1F] text-sm font-semibold text-white" onClick={() => actions.reset()}>Yes, erase all</button>
          ) : (
            <button className="h-11 flex-1 rounded-full border border-[#F2C9C2] text-sm font-semibold text-[#9B2C1F]" onClick={() => setConfirm(true)}>Start over</button>
          )}
        </div>
      </Card>
    </>
  );
}

function Stat({ value, label, bg }: { value: string; label: string; bg: string }) {
  return (
    <div className={`rounded-3xl p-3.5 ${bg}`}>
      <div className="text-[22px] font-bold leading-tight">{value}</div>
      <div className="mt-0.5 text-[11px] leading-tight text-[#4A524C]">{label}</div>
    </div>
  );
}
const Legend = ({ c, l }: { c: string; l: string }) => <span className="flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-[3px] ${c}`} />{l}</span>;

/* ---------------- help ---------------- */

function Help({ s, focus }: { s: State; focus: HelpFocus }) {
  const t = today();
  const ci = s.checkins[t];
  const list = symptomsFor(s.product!);
  const qs = questionsFor(s.product!);
  const [pick, setPick] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [open, setOpen] = useState<string[]>(focus === "noresult" ? ["noresult", "stop"] : []);
  const sel = list.find((x) => x.id === pick);
  const logged = !!sel && !!ci?.symptoms.includes(sel.id);
  const ordered = focus === "noresult" ? [...qs].sort((a, b) => +["noresult", "stop"].includes(b.id) - +["noresult", "stop"].includes(a.id)) : qs;

  const toggleLog = () => {
    if (!sel) return;
    const base: CheckIn = ci ?? { doses: 0, symptoms: [] };
    const symptoms = logged ? base.symptoms.filter((x) => x !== sel.id) : [...base.symptoms, sel.id];
    actions.saveCheckIn(t, { ...base, symptoms });
  };

  const Chip = ({ id, label }: { id: string; label: string }) => (
    <button
      onClick={() => setPick(pick === id ? null : id)}
      aria-pressed={pick === id}
      className={`rounded-full px-4 py-2.5 text-sm transition ${pick === id ? "bg-[#1F2A24] font-semibold text-white" : "border border-[#E6E0D6] bg-white font-medium"}`}
    >
      {label}
    </button>
  );

  const answer = sel && (
    <div className={`mt-5 rounded-3xl p-5 ${levelStyle[sel.level].box}`}>
      <span className={`inline-flex rounded-full px-3 py-1 text-[13px] font-semibold ${levelStyle[sel.level].chip}`}>{levelStyle[sel.level].label}</span>
      <p className="mt-3 text-[15px] leading-relaxed">{sel.advice}</p>
      <Source k={sel.source} />
      <button onClick={toggleLog} className={`${logged ? "bg-white/80 text-[#1F2A24]" : "bg-[#1F2A24] text-white"} mt-4 h-12 w-full rounded-full text-[15px] font-bold`}>
        {logged ? "Logged today ✓ — tap to remove" : "Add to today’s log"}
      </button>
    </div>
  );

  const symptomBlock = (
    <section className="mb-6">
      <h1 className="mt-2 text-[26px] font-bold leading-tight tracking-tight">What are you noticing?</h1>
      <p className={`mt-1 text-sm ${C.muted}`}>Tap one. We’ll tell you what’s known about it.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {list.filter((x) => x.level === "ok").map((x) => <Chip key={x.id} id={x.id} label={x.label} />)}
      </div>
      {sel?.level === "ok" && answer}
      {more ? (
        <>
          <div className={`mt-5 mb-2 text-[11px] font-semibold uppercase tracking-wide ${C.muted}`}>Less common — worth checking</div>
          <div className="flex flex-wrap gap-2">
            {list.filter((x) => x.level !== "ok").map((x) => <Chip key={x.id} id={x.id} label={x.label} />)}
          </div>
          {sel && sel.level !== "ok" && answer}
        </>
      ) : (
        <button onClick={() => setMore(true)} className="mt-4 text-[13px] font-semibold text-[#2F5D46]">Something else? Show other symptoms</button>
      )}
    </section>
  );

  const questionBlock = (
    <section className="mb-6">
      <h2 className={focus === "noresult" ? "mt-2 text-[26px] font-bold leading-tight tracking-tight" : "text-lg font-bold"}>
        {focus === "noresult" ? "Before you stop" : "Common questions"}
      </h2>
      <p className={`mt-1 mb-3 text-sm ${C.muted}`}>
        Answered from public health sources. Where they don’t cover something, we say so and send you to a doctor.
      </p>
      {ordered.map((q) => {
        const isOpen = open.includes(q.id);
        return (
          <section key={q.id} className="mb-2 overflow-hidden rounded-3xl border border-[#F0EBE3] bg-white">
            <button
              className="flex w-full items-start justify-between gap-3 p-4 text-left"
              onClick={() => setOpen(isOpen ? open.filter((x) => x !== q.id) : [...open, q.id])}
              aria-expanded={isOpen}
            >
              <span className="text-sm font-semibold">{q.q}</span>
              <span className={`text-lg leading-none ${C.muted}`}>{isOpen ? "−" : "+"}</span>
            </button>
            {isOpen && (
              <div className="px-4 pb-4">
                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${levelStyle[q.level].box} ${levelStyle[q.level].chip.split(" ").find((c) => c.startsWith("text-"))}`}>{levelStyle[q.level].label}</span>
                <p className="mt-2 text-sm leading-relaxed text-[#3A423C]">{q.a}</p>
                <Source k={q.source} />
              </div>
            )}
          </section>
        );
      })}
    </section>
  );

  const ask = AI_ENABLED && <AskBox s={s} />;
  return focus === "noresult" ? <>{questionBlock}{ask}{symptomBlock}</> : <>{symptomBlock}{ask}{questionBlock}</>;
}

/* ---------------- ask (AI) ---------------- */

const AI_ENABLED = process.env.NEXT_PUBLIC_AI_ENABLED === "1";
const EXAMPLES = ["Can I apply minoxidil right after a haircut?", "Kya main gym ke baad laga sakta hoon?", "Is it okay if I skip one day?"];

function AskBox({ s }: { s: State }) {
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<AskAnswer | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const week = Math.floor(daysBetween(s.startDate!, today()) / 7) + 1;

  const send = async (text = q) => {
    const question = text.trim();
    if (question.length < 3 || busy) return;
    setQ(question); setBusy(true); setErr(null); setRes(null);
    try {
      const r = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, product: s.product, week, brandProduct: myProduct(s), combo: !!s.combo }),
      });
      const data = await r.json();
      if (!r.ok || data.error) setErr(data.error ?? "Something went wrong. Please try again.");
      else setRes(data as AskAnswer);
    } catch {
      setErr("Couldn’t reach the AI. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mb-6 rounded-3xl bg-[#EEF0FA] p-5">
      <div className="flex items-center gap-2">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4A55A2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l1.8 4.6L18 9.4l-4.2 1.8L12 16l-1.8-4.8L6 9.4l4.2-1.8z" /><path d="M19 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" /></svg>
        <h2 className="text-lg font-bold">Ask anything</h2>
      </div>
      <p className="mt-1 text-sm text-[#52566E]">In English, Hindi or Hinglish. AI answers only from the same health sources — and says so when they don’t cover it.</p>
      <form onSubmit={(e) => { e.preventDefault(); send(); }} className="mt-3">
        <label htmlFor="ask" className="sr-only">Your question</label>
        <textarea
          id="ask" value={q} maxLength={400} rows={2}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          placeholder="e.g. Can I use it after colouring my hair?"
          className="w-full resize-none rounded-2xl border border-[#DADDF0] bg-white p-3 text-sm"
        />
        <button type="submit" disabled={busy || q.trim().length < 3} className={`${C.primary} mt-2 h-11 w-full text-sm`}>
          {busy ? "Thinking…" : "Ask"}
        </button>
      </form>
      {!res && !err && !busy && (
        <div className="mt-3 flex flex-wrap gap-2">
          {EXAMPLES.map((x) => (
            <button key={x} onClick={() => send(x)} className="rounded-full bg-white/80 px-3 py-1.5 text-xs font-medium text-[#3B4377]">{x}</button>
          ))}
        </div>
      )}
      {err && <p role="alert" className="mt-3 rounded-2xl bg-white/80 p-3 text-sm text-[#5C524A]">{err}</p>}
      {res && (
        <div aria-live="polite" className={`mt-3 rounded-2xl p-4 ${levelStyle[res.level].box}`}>
          <span className={`inline-flex rounded-full px-3 py-1 text-[12px] font-semibold ${levelStyle[res.level].chip}`}>
            {res.by === "safety" ? "Get help now" : res.covered ? levelStyle[res.level].label : "Not in our sources"}
          </span>
          <p className="mt-2 text-[15px] leading-relaxed">{res.answer}</p>
          <Source k={res.sources.length ? res.sources : null} />
          <p className={`mt-1 text-[11px] ${C.muted}`}>
            {res.by === "safety" ? "Fixed safety answer, not AI." : `AI answer${res.provider ? ` (${res.provider})` : ""}, limited to the sources above. It can be wrong — check with your doctor.`}
          </p>
        </div>
      )}
      <p className={`mt-3 text-[11px] ${C.muted}`}>Don’t type your name, phone number or other personal details. Questions aren’t saved.</p>
    </section>
  );
}

/* ---------------- thinking of stopping? ---------------- */

/**
 * The first point where the sources say the treatment can fairly be judged:
 * minoxidil ~4 months (then 1 year), finasteride 3–6 months. Returns null if that point has passed.
 */
function reviewTarget(s: State): { date: string; label: string } | null {
  const weeksIn = Math.floor(daysBetween(s.startDate!, today()) / 7);
  const options: { week: number; label: string }[] =
    s.product === "minoxidil" ? [{ week: 16, label: "4 months" }, { week: 52, label: "1 year" }] : [{ week: 26, label: "6 months" }];
  const next = options.find((o) => o.week > weeksIn);
  return next ? { date: addDays(s.startDate!, next.week * 7), label: next.label } : null;
}

function Line({ children, src }: { children: React.ReactNode; src?: SourceKey | SourceKey[] }) {
  return (
    <div className="mt-3 text-[15px] leading-relaxed">
      {children}
      {src && <Source k={src} />}
    </div>
  );
}

type Reason = "noresult" | "side" | "hard" | "cost" | "other";
const REASONS: { id: Reason; label: string }[] = [
  { id: "noresult", label: "I don’t see any results" },
  { id: "side", label: "Side effects" },
  { id: "hard", label: "Hard to keep up every day" },
  { id: "cost", label: "The cost" },
  { id: "other", label: "Something else" },
];

function StopCheck({ s, go }: { s: State; go: (v: View, f?: HelpFocus) => void }) {
  const { week, adherence, first } = recentStats(s);
  const [reason, setReason] = useState<Reason | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const target = reviewTarget(s);
  const drugs = DRUGS.filter((d) => uses(s.product!, d));
  const tooEarly = !!target;
  const lowAdherence = !!first && adherence < 80;

  const commit = () => { if (target) actions.setReview(target.date); go("today"); };

  return (
    <>
      <div className="mt-2 mb-4 flex items-center gap-3">
        <BackButton onClick={() => go("today")} />
        <span className={`text-sm font-medium ${C.muted}`}>Before you decide</span>
      </div>
      <h1 className="text-[26px] font-bold leading-tight tracking-tight">Thinking of stopping?</h1>
      <p className={`mt-1 text-sm ${C.muted}`}>That’s okay to feel. Let’s look at where you actually are first.</p>

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <Stat bg="bg-[#EEF0FA]" value={`Week ${week}`} label={target ? `fair review at ${target.label}` : "past the review point"} />
        <Stat bg="bg-[#E4EEE6]" value={first ? `${adherence}%` : "—"} label="doses taken, last 4 weeks" />
      </div>

      <h2 className="mt-6 text-[15px] font-bold">What’s making you think about it?</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {REASONS.map((r) => (
          <button
            key={r.id}
            onClick={() => setReason(r.id)}
            aria-pressed={reason === r.id}
            className={`rounded-full px-4 py-2.5 text-sm ${reason === r.id ? "bg-[#1F2A24] font-semibold text-white" : "border border-[#E6E0D6] bg-white font-medium"}`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {reason && (
        <section className="mt-5 rounded-3xl bg-white p-5 border border-[#F0EBE3]" aria-live="polite">
          {reason === "noresult" && (
            tooEarly ? (
              <>
                <p className="text-lg font-bold">It’s too early to tell — not a sign it’s failing.</p>
                {drugs.map((d) => (
                  <Line key={d} src={stageAt(STAGES[d], week - 1).source}>
                    <b>{drugName[d]}:</b> {stageAt(STAGES[d], week - 1).expect}
                  </Line>
                ))}
                {lowAdherence && (
                  <Line>You’ve taken <b>{adherence}%</b> of your doses lately. Giving it a fair trial means using it as directed every day until your review.</Line>
                )}
              </>
            ) : (
              <>
                <p className="text-lg font-bold">You’ve reached the point the sources mention for a review.</p>
                <Line src={drugs.map((d) => stageAt(STAGES[d], week - 1).source)}>
                  {drugs.map((d) => stageAt(STAGES[d], week - 1).expect).join(" ")}
                </Line>
              </>
            )
          )}
          {reason === "side" && (
            <>
              <p className="text-lg font-bold">Check what you’re noticing first.</p>
              <Line>Many side effects are common and mild, and some need a doctor quickly. Look yours up, then talk to your doctor before stopping a prescribed medicine.</Line>
              <button onClick={() => go("help", "symptom")} className={`${C.ghost} mt-4 h-12 w-full text-[15px]`}>Check a symptom</button>
            </>
          )}
          {reason === "hard" && (
            <>
              <p className="text-lg font-bold">Let’s make it easier, not stop.</p>
              {drugs.map((d) => <Line key={d} src={STAGES[d][0].source}><b>{drugName[d]}:</b> {STAGES[d][0].tip}</Line>)}
              <Line src={drugs.map((d) => MISSED[d].source)}>Missing one isn’t a failure. {drugs.map((d) => MISSED[d].text).join(" ")}</Line>
            </>
          )}
          {reason === "cost" && (
            <>
              <p className="text-lg font-bold">Talk it through with your doctor first.</p>
              <Line>They can tell you which options fit your situation and budget. OnTrack doesn’t recommend products or prices.</Line>
            </>
          )}
          {reason === "other" && <p className="text-lg font-bold">Talk to your doctor before deciding.</p>}

          <Line src={["hairloss", "minoxidil"]}>
            <span className="rounded-2xl bg-[#FDEBDD] px-3 py-2 block">
              <b>Good to know:</b> treatments only work while you use them. With minoxidil, most new hair is lost within a few months of stopping. Talk to your doctor before stopping a prescribed medicine.
            </span>
          </Line>

          <div className="mt-5 flex flex-col gap-2">
            {target && reason !== "side" && (
              <>
              <button onClick={commit} className={`${C.primary} min-h-12 w-full px-4 py-3 text-[15px]`}>
                Set my review day: {fmtDate(target.date, false)}
              </button>
              <p className={`-mt-1 mb-1 text-center text-xs ${C.muted}`}>Keep going until then, then judge it with your doctor.</p>
              </>
            )}
            <button onClick={async () => setNote(await shareSummary(s))} className={`${C.ghost} h-12 w-full text-[15px]`}>Share my summary with my doctor</button>
            {note && <p className="text-center text-xs font-semibold text-[#2F5D46]">{note}</p>}
          </div>
        </section>
      )}
      <p className={`mt-4 text-[11px] ${C.muted}`}>Guidance from public health sources, not medical advice. The decision is yours and your doctor’s.</p>
    </>
  );
}

function ReviewCard({ s, go }: { s: State; go: (v: View, f?: HelpFocus) => void }) {
  const left = daysBetween(today(), s.reviewDate!);
  if (left > 0)
    return (
      <section className="mb-3 flex items-center gap-4 rounded-3xl border border-[#F0EBE3] bg-white p-4">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[#EEF0FA] text-center leading-tight">
          <span className="text-lg font-bold">{left}</span><span className="-mt-1 text-[10px] text-[#52566E]">day{left === 1 ? "" : "s"}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-bold">Review day · {fmtDate(s.reviewDate!, false)}</div>
          <div className={`text-xs ${C.muted}`}>Until then, no judging — just keep going.</div>
        </div>
        <button onClick={() => actions.setReview(null)} className={`text-xs font-semibold ${C.muted}`} aria-label="Remove review day">Remove</button>
      </section>
    );
  return (
    <section className="mb-3 rounded-3xl bg-[#EEF0FA] p-5">
      <div className="text-[15px] font-bold">It’s your review day</div>
      <p className="mt-1 text-sm leading-relaxed text-[#3B4377]">You gave it a fair trial. Look at your month-by-month report, then talk to your doctor about how it’s going.</p>
      <div className="mt-3 flex gap-2">
        <button onClick={() => go("report")} className={`${C.primary} h-11 flex-1 text-sm`}>See my report</button>
        <button onClick={() => actions.setReview(null)} className="h-11 rounded-full bg-white px-4 text-sm font-semibold">Done</button>
      </div>
    </section>
  );
}

/* ---------------- month-by-month report ---------------- */

function MonthlyReport({ s, back }: { s: State; back: () => void }) {
  const need = planOf(s).length;
  const t = today();
  const first = Object.keys(s.checkins).sort()[0];
  const total = daysBetween(s.startDate!, t) + 1;
  const blocks = Math.ceil(total / 28);
  const symList = symptomsFor(s.product!);

  const rows = Array.from({ length: blocks }, (_, i) => {
    const start = addDays(s.startDate!, i * 28);
    const endFull = addDays(start, 27);
    const end = endFull > t ? t : endFull;
    const days = Array.from({ length: daysBetween(start, end) + 1 }, (_, j) => addDays(start, j));
    const tracked = first ? days.filter((d) => d >= first) : [];
    const logged = tracked.filter((d) => s.checkins[d]);
    const doses = tracked.reduce((n, d) => n + Math.min(s.checkins[d]?.doses ?? 0, need), 0);
    const pct = tracked.length ? Math.round((doses / (tracked.length * need)) * 100) : null;
    const sym = new Map<string, number>();
    tracked.forEach((d) => s.checkins[d]?.symptoms.forEach((x) => sym.set(x, (sym.get(x) ?? 0) + 1)));
    return { i, start, end, pct, logged: logged.length, tracked: tracked.length, sym };
  }).reverse();

  return (
    <>
      <div className="no-print mt-2 mb-4 flex items-center gap-3">
        <BackButton onClick={back} />
        <span className={`text-sm font-medium ${C.muted}`}>Progress</span>
      </div>
      <h1 className="text-[26px] font-bold leading-tight tracking-tight">Month-by-month report</h1>
      <p className={`mt-1 text-sm ${C.muted}`}>
        {treatmentName(s.product!)} · started {fmtDate(s.startDate!)} · {blocks} month{blocks === 1 ? "" : "s"} so far
        {s.reviewDate && ` · review day ${fmtDate(s.reviewDate)}`}
      </p>

      <div className="mt-5 space-y-2.5">
        {rows.map((r) => (
          <section key={r.i} className="rounded-3xl border border-[#F0EBE3] bg-white p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[15px] font-bold">Month {r.i + 1}</span>
              <span className={`text-xs ${C.muted}`}>{fmtDate(r.start, false)} – {fmtDate(r.end, false)}</span>
            </div>
            {r.pct === null ? (
              <p className={`mt-1 text-sm ${C.muted}`}>Not tracked in OnTrack</p>
            ) : (
              <>
                <div className="mt-3 h-2 rounded-full bg-[#EFEAE2]"><div className="h-2 rounded-full bg-[#7FA88E]" style={{ width: `${r.pct}%` }} /></div>
                <div className="mt-2 flex justify-between text-sm">
                  <span><b>{r.pct}%</b> of doses</span>
                  <span className={C.muted}>{r.logged}/{r.tracked} days logged</span>
                </div>
                {r.sym.size > 0 && (
                  <p className={`mt-1.5 text-xs ${C.muted}`}>
                    Logged: {[...r.sym].map(([id, n]) => `${symList.find((x) => x.id === id)?.label ?? id} ×${n}`).join(", ")}
                  </p>
                )}
              </>
            )}
          </section>
        ))}
      </div>

      <button onClick={() => window.print()} className={`no-print ${C.primary} mt-5 h-12 w-full text-[15px]`}>Print or save as PDF</button>
      <p className={`mt-3 text-[11px] ${C.muted}`}>Self-recorded in OnTrack. Not a medical record. Months are 4-week blocks from your start date; days before you started using OnTrack show as not tracked.</p>
    </>
  );
}

/* ---------------- other products (simple reminders) ---------------- */

const freqLabel = (f: Extra["freq"]) => (f === "weekly" ? "Once a week" : f === 2 ? "Twice a day" : "Once a day");
const dueToday = (x: Extra) => x.freq !== "weekly" || fromKey(x.addedOn).getDay() === new Date().getDay();

function ExtrasCard({ s, go }: { s: State; go: (v: View) => void }) {
  const extras = s.extras ?? [];
  const log = s.extraLog?.[today()] ?? {};
  return (
    <section className={C.card} aria-label="Your other products">
      <div className="flex items-center justify-between">
        <h3 className="text-[15px] font-bold">Your other products</h3>
        <button onClick={() => go("extra")} className="text-sm font-semibold text-[#2F5D46]">+ Add</button>
      </div>
      {extras.length === 0 ? (
        <p className={`mt-1 text-sm ${C.muted}`}>Beard serum, shampoo, gummies, face wash… add them for a simple daily reminder.</p>
      ) : (
        <ul className="mt-2 divide-y divide-[#F0EBE3]">
          {extras.map((x) => {
            const need = x.freq === 2 ? 2 : 1;
            const done = log[x.id] ?? 0;
            const due = dueToday(x);
            return (
              <li key={x.id} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{x.name}</p>
                  <p className={`text-xs ${C.muted}`}>{freqLabel(x.freq)}{!due ? " · not today" : ""}</p>
                </div>
                {due && (
                  <button
                    onClick={() => actions.tickExtra(today(), x.id, done >= need ? 0 : done + 1)}
                    aria-label={`${x.name}: ${done} of ${need} done. Tap to update.`}
                    className={`h-10 min-w-[64px] rounded-full px-3 text-sm font-semibold ${done >= need ? "bg-[#E4EEE6] text-[#2F5D46]" : "border border-[#1F2A24]"}`}
                  >
                    {done >= need ? "Done ✓" : need === 2 ? `${done}/2` : "Mark"}
                  </button>
                )}
                <button onClick={() => actions.removeExtra(x.id)} aria-label={`Remove ${x.name}`} className={`text-xs ${C.muted}`}>✕</button>
              </li>
            );
          })}
        </ul>
      )}
      <p className={`mt-2 text-[11px] ${C.muted}`}>Reminders only. OnTrack’s health answers cover hair-loss treatments, not these products — follow the label.</p>
    </section>
  );
}

function AddExtra({ back }: { back: () => void }) {
  const [mode, setMode] = useState<Mode>(AI_ENABLED ? "photo" : "pick");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("Other");
  const [freq, setFreq] = useState<Extra["freq"] | null>(null);
  const [fromLabel, setFromLabel] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function identify(body: object) {
    setBusy(true); setErr(null);
    try {
      const r = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/identify`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, purpose: "extra" }),
      });
      const d = await r.json();
      if (!r.ok || d.error) { setErr(d.error ?? "Couldn’t recognise it. Pick from the list or type a name."); setMode("pick"); return; }
      setName(d.name); setCategory(d.category); setFreq(d.freq); setFromLabel(!!d.freq);
    } catch {
      setErr("No connection. Pick from the list."); setMode("pick");
    } finally {
      setBusy(false);
    }
  }

  const tabs: [Mode, string][] = AI_ENABLED ? [["photo", "Photo"], ["type", "Type it"], ["pick", "Pick"]] : [["pick", "Pick"]];
  const groups = [...new Set(BRAND_CATALOG.map((c) => c.category))];

  return (
    <>
      <div className="mt-2 mb-4 flex items-center gap-3">
        <BackButton onClick={back} />
        <span className={`text-sm font-medium ${C.muted}`}>Add a product</span>
      </div>
      <h1 className="text-2xl font-bold tracking-tight">Add another product</h1>
      <p className={`text-xs ${C.muted}`}>For a simple reminder. Photos are only used to read the label and aren’t saved.</p>

      {tabs.length > 1 && (
        <div role="tablist" className="mt-3 flex gap-1 rounded-full bg-[#EFEAE2] p-1">
          {tabs.map(([m, label]) => (
            <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setErr(null); }}
              className={`h-10 flex-1 rounded-full text-sm font-semibold ${mode === m ? "bg-white shadow-sm" : "text-[#6B706A]"}`}>{label}</button>
          ))}
        </div>
      )}

      <div className="mt-3">
        {mode === "photo" && (
          <label className={`flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#D9D2C6] bg-white p-5 text-center ${busy ? "opacity-60" : ""}`}>
            <span className="text-base font-bold">{busy ? "Reading the label…" : "Take or upload a photo"}</span>
            <span className={`mt-1 text-xs ${C.muted}`}>Include the directions if you can — we’ll read how often to use it.</span>
            <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={busy}
              onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; try { await identify(await shrinkPhoto(f)); } catch { setErr("That photo couldn’t be opened."); } }} />
          </label>
        )}
        {mode === "type" && (
          <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) identify({ text }); }}>
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={300}
              placeholder="e.g. Man Matters beard gummies, 2 a day"
              className="w-full rounded-2xl border border-[#ECE6DC] bg-white p-3.5 text-sm" />
            <button disabled={busy || !text.trim()} className={`${C.primary} mt-2 h-12 w-full text-sm`}>{busy ? "Finding it…" : "Find it"}</button>
          </form>
        )}
        {mode === "pick" && (
          <div className="space-y-3">
            {groups.map((g) => (
              <div key={g}>
                <p className={`text-xs font-semibold ${C.muted}`}>{g}</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {BRAND_CATALOG.filter((c) => c.category === g).map((c) => (
                    <button key={c.name} onClick={() => { setName(`${BRAND.name} ${c.name}`); setCategory(c.category); setFreq(null); setFromLabel(false); }}
                      aria-pressed={name === `${BRAND.name} ${c.name}`}
                      className={`rounded-full px-3.5 py-2 text-sm ${name === `${BRAND.name} ${c.name}` ? "bg-[#1F2A24] font-semibold text-white" : "border border-[#E6E0D6] bg-white font-medium"}`}>
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
        {err && <p role="alert" className="mt-2 text-sm text-[#9A4A2A]">{err}</p>}
      </div>

      {name && (
        <section className={`${C.card} mt-4`} aria-label="New reminder">
          <label className="text-xs font-semibold text-[#3D6B52]" htmlFor="xname">Product</label>
          <input id="xname" value={name} onChange={(e) => setName(e.target.value)} maxLength={80}
            className="mt-1 w-full rounded-xl border border-[#ECE6DC] p-2.5 text-sm font-semibold" />
          <p className="mt-4 text-sm font-bold">How often?</p>
          <p className={`text-xs ${C.muted}`}>{fromLabel ? "Read from the label — change it if your doctor said otherwise." : "As the label or your doctor says."}</p>
          <div className="mt-2 flex gap-2">
            {([1, 2, "weekly"] as const).map((f) => (
              <button key={f} onClick={() => setFreq(f)} aria-pressed={freq === f}
                className={`h-11 flex-1 rounded-full text-xs ${freq === f ? "bg-[#1F2A24] font-semibold text-white" : "border border-[#E6E0D6] bg-white font-medium"}`}>
                {freqLabel(f)}
              </button>
            ))}
          </div>
          <button disabled={!freq || !name.trim()} onClick={() => { actions.addExtra({ name: name.trim(), category, freq: freq! }); back(); }}
            className={`${C.primary} mt-4 h-12 w-full text-sm`}>Add reminder</button>
        </section>
      )}
    </>
  );
}

/* ---------------- what to realistically expect ---------------- */

type Bald = { temples: number; front: number; crown: number };
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

/** Fixed grid of hair "dots" inside the head outline, each with a stable pseudo-random threshold. */
const HAIR_DOTS = (() => {
  const dots: { x: number; y: number; r: number }[] = [];
  let seed = 7;
  const rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let y = 14; y <= 112; y += 3.2)
    for (let x = 10; x <= 90; x += 3.2) {
      const jx = x + (rand() - 0.5) * 2, jy = y + (rand() - 0.5) * 2;
      if (((jx - 50) / 39) ** 2 + ((jy - 64) / 48) ** 2 <= 1) dots.push({ x: jx, y: jy, r: rand() });
    }
  return dots;
})();

/** How bald the scalp is at a point: strongest in the middle of each area, fading at its edge. */
function baldAt(x: number, y: number, b: Bald) {
  const area = (cx: number, cy: number, rx: number, ry: number, v: number) => {
    const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
    return d >= 1 ? 0 : v * (1 - d ** 2);
  };
  return Math.max(
    area(26, 22, 13 + b.temples * 6, 13 + b.temples * 8, b.temples),
    area(74, 22, 13 + b.temples * 6, 13 + b.temples * 8, b.temples),
    area(50, 26, 10 + b.front * 26, 8 + b.front * 30, b.front),
    area(50, 76, 8 + b.crown * 22, 8 + b.crown * 22, b.crown),
  );
}

/** Top-down scalp drawing (front at the top). Clearly an illustration, not a photo. */
function ScalpMap({ b, label }: { b: Bald; label: string }) {
  return (
    <svg viewBox="0 0 100 120" role="img" aria-label={label} className="h-auto w-full">
      <ellipse cx="50" cy="63" rx="43" ry="53" fill="#EFD9C4" />
      {HAIR_DOTS.map((d, i) => (baldAt(d.x, d.y, b) * 1.08 < d.r ? <circle key={i} cx={d.x} cy={d.y} r="1.9" fill="#3A2E28" /> : null))}
      <text x="50" y="7" textAnchor="middle" fontSize="6" fill="#8A8F88">front</text>
    </svg>
  );
}

function Expect({ s, back }: { s: State; back: () => void }) {
  const stage = HAIR_STAGES.find((h) => h.id === s.hairStage) ?? null;
  const weeksIn = Math.max(0, Math.floor(daysBetween(s.startDate!, today()) / 7));
  const nowMonth = Math.min(12, Math.round(weeksIn / 4.3));
  const [month, setMonth] = useState(Math.max(4, Math.min(12, nowMonth || 6)));
  const usesFin = uses(s.product!, "finasteride");
  const usesMin = uses(s.product!, "minoxidil");
  const firstMonth = usesMin ? 4 : 6; // MedlinePlus: minoxidil ≥4 months; NHS: finasteride 3–6 months
  const rs = recentStats(s);
  const pct = rs.first && rs.span >= 7 ? rs.adherence : null;

  // How far along the effect is at this month (0 before the first point, 1 at 12 months).
  const t = clamp01((month - firstMonth + 1) / (12 - firstMonth + 1));
  const early = month < firstMonth;
  const advanced = stage?.id === 5;
  const base: Bald = stage ?? { temples: 0, front: 0, crown: 0 };
  const without: Bald = { temples: clamp01(base.temples + 0.12 * (month / 12)), front: clamp01(base.front + 0.1 * (month / 12)), crown: clamp01(base.crown + 0.12 * (month / 12)) };
  const common: Bald = { ...base, crown: clamp01(base.crown - (early ? 0 : 0.1 * t)) };
  const better: Bald = {
    temples: clamp01(base.temples - (early ? 0 : 0.05 * t)),
    front: clamp01(base.front - (early ? 0 : (advanced ? 0 : 0.08) * t)),
    crown: clamp01(base.crown - (early ? 0 : (advanced ? 0.08 : 0.4) * t)),
  };

  return (
    <>
      <div className="mt-2 mb-4 flex items-center gap-3">
        <BackButton onClick={back} />
        <span className={`text-sm font-medium ${C.muted}`}>Progress</span>
      </div>
      <h1 className="text-[26px] font-bold leading-tight tracking-tight">What to realistically expect</h1>
      <div className="mt-3 rounded-2xl bg-[#FBEFE3] p-3.5 text-sm leading-relaxed">
        <b>Not a promise, and not your hair.</b> These are drawings based on average results from clinical trials. Results differ a lot between people, and some see no regrowth at all.
      </div>

      <section className={`${C.card} mt-4`} aria-label="Your stage">
        <h3 className="text-[15px] font-bold">Which looks most like you now?</h3>
        <p className={`text-xs ${C.muted}`}>Seen from above, front at the top. Saved on this device only.</p>
        <div className="mt-3 grid grid-cols-5 gap-1.5">
          {HAIR_STAGES.map((h) => (
            <button key={h.id} onClick={() => actions.setHairStage(h.id)} aria-pressed={stage?.id === h.id}
              className={`rounded-xl p-1 ${stage?.id === h.id ? "bg-[#E4EEE6] ring-2 ring-[#1F2A24]" : "bg-[#F7F3EC]"}`}>
              <ScalpMap b={h} label={`${h.label}: ${h.hint}`} />
              <span className="block text-[10px] font-semibold leading-tight">{h.label}</span>
            </button>
          ))}
        </div>
        {stage && <p className={`mt-2 text-xs ${C.muted}`}>{stage.label}: {stage.hint}.</p>}
      </section>

      {stage && (
        <section className={C.card} aria-label="Outcomes">
          <div className="flex items-baseline justify-between">
            <h3 className="text-[15px] font-bold">At month {month}</h3>
            <span className={`text-xs ${C.muted}`}>You’re at month {nowMonth}</span>
          </div>
          <input type="range" min={1} max={12} value={month} onChange={(e) => setMonth(Number(e.target.value))}
            aria-label="Month" className="mt-2 w-full accent-[#1F2A24]" />
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            {[
              { b: without, title: "Without treatment", note: "Usually keeps slowly getting worse" },
              { b: common, title: "Most common", note: early ? "No change yet — expected" : "Loss slows or stops" },
              { b: better, title: "Better case", note: early ? "No change yet — expected" : advanced ? "Holds on to what’s left" : "Thicker, mostly at the crown" },
            ].map((o) => (
              <div key={o.title}>
                <div className="rounded-xl bg-[#F7F3EC] p-1.5"><ScalpMap b={o.b} label={`${o.title} at month ${month}: ${o.note}`} /></div>
                <p className="mt-1 text-xs font-bold">{o.title}</p>
                <p className={`text-[11px] leading-tight ${C.muted}`}>{o.note}</p>
              </div>
            ))}
          </div>

          <ul className="mt-4 space-y-2 text-sm leading-relaxed">
            {early && <li>Month {month} is before the first point the sources say changes can show ({usesMin ? "4 months for minoxidil" : "3–6 months for finasteride"}). Seeing nothing now is normal.</li>}
            <li><b>Keeping your hair is a win.</b> In the trials, men without treatment kept losing hair; holding steady is the most common good result.</li>
            {(stage.crown > 0.5) && <li>The crown is the area most likely to respond.</li>}
            {(stage.temples > 0.5 || stage.front > 0.3) && <li>A receded hairline rarely grows back much. The medicines mainly protect what’s there.</li>}
            {advanced && <li>At this stage, medicines mostly help keep the hair that’s left. A doctor can talk you through other options.</li>}
            {pct !== null && pct < 80 && <li>Trial results come from people using it every day. You’ve taken {pct}% of doses in the last 4 weeks.</li>}
          </ul>

          <div className="mt-4 space-y-1.5 border-t border-[#F0EBE3] pt-3">
            {[usesFin && EVIDENCE.finasteride, usesMin && EVIDENCE.minoxidil, EVIDENCE.where].filter(Boolean).map((e) => e && (
              <p key={e.url} className={`text-xs leading-relaxed ${C.muted}`}>
                {e.finding} Source: <a className="underline" href={e.url} target="_blank" rel="noreferrer">{e.name}</a>
              </p>
            ))}
            <p className={`text-xs ${C.muted}`}>The drawings show direction, not exact amounts. Talk to your doctor about what’s realistic for you.</p>
          </div>
        </section>
      )}
    </>
  );
}
