"use client";

import { useState } from "react";
import {
  MISSED, PRODUCTS, ROUTINE, SOURCES, STAGES, questionsFor, symptomsFor, uses,
  type Level, type ProductId, type SourceKey, type Stage,
} from "@/lib/content";
import { actions, addDays, daysBetween, fromKey, today, useAppState, type CheckIn, type State } from "@/lib/store";

type Tab = "today" | "checkin" | "progress" | "ask";
const DRUGS = ["minoxidil", "finasteride"] as const;
type Drug = (typeof DRUGS)[number];

const perDay = (p: ProductId) => DRUGS.filter((d) => uses(p, d)).reduce((n, d) => n + ROUTINE[d].perDay, 0);
const drugName: Record<Drug, string> = { minoxidil: "Minoxidil", finasteride: "Finasteride" };

export default function OnTrack() {
  const state = useAppState();
  const [tab, setTab] = useState<Tab>("today");

  if (!state) return <Shell><div className="p-8 text-center text-sm text-stone-500">Loading…</div></Shell>;
  if (!state.product || !state.startDate) return <Shell><Onboarding /></Shell>;

  return (
    <Shell tab={tab} onTab={setTab}>
      {tab === "today" && <Today s={state} go={setTab} />}
      {tab === "checkin" && <CheckInView s={state} done={() => setTab("today")} />}
      {tab === "progress" && <Progress s={state} />}
      {tab === "ask" && <Ask s={state} />}
    </Shell>
  );
}

/* ---------------- layout ---------------- */

function Shell({ children, tab, onTab }: { children: React.ReactNode; tab?: Tab; onTab?: (t: Tab) => void }) {
  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "today", label: "Today", icon: "◉" },
    { id: "checkin", label: "Check in", icon: "✓" },
    { id: "progress", label: "Progress", icon: "▦" },
    { id: "ask", label: "Is this normal?", icon: "?" },
  ];
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-stone-50">
      <header className="flex items-center justify-between px-5 pt-5 pb-3">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-teal-700 text-sm font-bold text-white">OT</span>
          <div>
            <div className="text-base font-semibold leading-tight text-stone-900">OnTrack</div>
            <div className="text-[11px] leading-tight text-stone-500">Your hair-treatment companion</div>
          </div>
        </div>
        <span className="rounded-full bg-stone-200 px-2 py-0.5 text-[10px] text-stone-600">Saved on this device only</span>
      </header>
      <main className="flex-1 px-4 pb-28">{children}</main>
      <footer className="px-5 pb-28 text-[11px] leading-relaxed text-stone-500">
        Not medical advice. OnTrack shows general information from public health sources (linked on each answer) and
        does not replace your doctor. An independent student project, not affiliated with or endorsed by any brand.
      </footer>
      {tab && onTab && (
        <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-stone-200 bg-white/95 backdrop-blur">
          <div className="mx-auto grid max-w-md grid-cols-4">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => { onTab(t.id); window.scrollTo({ top: 0 }); }}
                className={`flex flex-col items-center gap-0.5 py-2.5 text-[11px] ${tab === t.id ? "font-semibold text-teal-700" : "text-stone-500"}`}
                aria-current={tab === t.id ? "page" : undefined}
              >
                <span className="text-lg leading-none">{t.icon}</span>
                {t.label}
              </button>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`mb-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm ${className}`}>{children}</section>;
}

function Source({ k }: { k: SourceKey | SourceKey[] | null }) {
  if (!k) return <p className="mt-2 text-[11px] text-stone-400">Not covered by our sources — ask a doctor.</p>;
  const keys = Array.isArray(k) ? k : [k];
  return (
    <p className="mt-2 text-[11px] text-stone-400">
      Source:{" "}
      {keys.map((x, i) => (
        <span key={x}>
          {i > 0 && " · "}
          <a className="underline hover:text-teal-700" href={SOURCES[x].url} target="_blank" rel="noreferrer">{SOURCES[x].name}</a>
        </span>
      ))}
    </p>
  );
}

const levelStyle: Record<Level, { chip: string; label: string; box: string }> = {
  ok: { chip: "bg-emerald-100 text-emerald-800", label: "Common / expected", box: "border-emerald-200 bg-emerald-50" },
  doctor: { chip: "bg-amber-100 text-amber-800", label: "Talk to a doctor", box: "border-amber-200 bg-amber-50" },
  urgent: { chip: "bg-red-100 text-red-800", label: "Get help now", box: "border-red-300 bg-red-50" },
};

/* ---------------- onboarding ---------------- */

function Onboarding() {
  const [product, setProduct] = useState<ProductId | null>(null);
  const [start, setStart] = useState(today());
  const [step, setStep] = useState(0);
  const max = today();

  if (step === 0)
    return (
      <div className="pt-6">
        <h1 className="text-2xl font-semibold leading-snug text-stone-900">Hair treatments are slow. Not knowing what’s normal makes people quit.</h1>
        <p className="mt-3 text-sm leading-relaxed text-stone-600">
          OnTrack tells you where you are on your treatment timeline, what to expect this week, and which side effects are
          common versus a reason to call a doctor — all from public health sources.
        </p>
        <ul className="mt-5 space-y-2 text-sm text-stone-700">
          <li>◉ Your week-by-week timeline</li>
          <li>✓ A 10-second daily check-in</li>
          <li>? Straight answers to “is this normal?”</li>
          <li>🔒 No sign-up. Nothing leaves your phone.</li>
        </ul>
        <button onClick={() => setStep(1)} className="mt-8 w-full rounded-xl bg-teal-700 py-3 font-semibold text-white">Get started</button>
      </div>
    );

  return (
    <div className="pt-4">
      <h2 className="text-lg font-semibold text-stone-900">What are you using?</h2>
      <div className="mt-3 space-y-2">
        {PRODUCTS.map((p) => (
          <button
            key={p.id}
            onClick={() => setProduct(p.id)}
            className={`w-full rounded-xl border p-3 text-left ${product === p.id ? "border-teal-600 bg-teal-50 ring-1 ring-teal-600" : "border-stone-200 bg-white"}`}
          >
            <div className="text-sm font-medium text-stone-900">{p.label}</div>
            <div className="text-xs text-stone-500">{p.hint}</div>
          </button>
        ))}
      </div>
      <label className="mt-6 block text-lg font-semibold text-stone-900" htmlFor="start">When did you start?</label>
      <p className="text-xs text-stone-500">Pick today if you are starting now. An estimate is fine.</p>
      <input
        id="start" type="date" value={start} max={max}
        onChange={(e) => setStart(e.target.value)}
        className="mt-2 w-full rounded-xl border border-stone-300 bg-white p-3 text-stone-900"
      />
      <button
        disabled={!product || !start || start > max}
        onClick={() => product && actions.setup(product, start)}
        className="mt-8 w-full rounded-xl bg-teal-700 py-3 font-semibold text-white disabled:opacity-40"
      >
        Show my timeline
      </button>
    </div>
  );
}

/* ---------------- today ---------------- */

function stageAt(stages: Stage[], week: number) {
  return stages.find((s) => week >= s.fromWeek && (s.toWeek === null || week < s.toWeek)) ?? stages[stages.length - 1];
}

function Today({ s, go }: { s: State; go: (t: Tab) => void }) {
  const t = today();
  const day = daysBetween(s.startDate!, t) + 1;
  const week = Math.floor((day - 1) / 7);
  const ci = s.checkins[t];
  const need = perDay(s.product!);
  const urgent = ci?.symptoms.map((id) => symptomsFor(s.product!).find((x) => x.id === id)).filter((x) => x?.level === "urgent") ?? [];

  return (
    <>
      {urgent.length > 0 && (
        <Card className="border-red-300 bg-red-50">
          <div className="text-sm font-semibold text-red-800">You logged a symptom that needs a doctor now</div>
          <p className="mt-1 text-sm text-red-800">{urgent[0]!.advice}</p>
        </Card>
      )}

      <Card className="bg-gradient-to-br from-teal-700 to-teal-900 text-white">
        <div className="text-xs uppercase tracking-wide text-teal-100">Your journey</div>
        <div className="mt-1 text-3xl font-semibold">Week {week + 1}</div>
        <div className="text-sm text-teal-100">Day {day} since you started · {streak(s)} day streak</div>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-stone-900">Today’s routine</h3>
          <span className="text-xs text-stone-500">{ci ? `${Math.min(ci.doses, need)}/${need} done` : `0/${need} done`}</span>
        </div>
        {DRUGS.filter((d) => uses(s.product!, d)).map((d) => (
          <p key={d} className="mt-2 text-sm text-stone-700"><b>{drugName[d]}:</b> {ROUTINE[d].text}</p>
        ))}
        <button onClick={() => go("checkin")} className="mt-3 w-full rounded-xl bg-teal-700 py-2.5 text-sm font-semibold text-white">
          {ci ? "Update today’s check-in" : "Check in for today"}
        </button>
      </Card>

      {DRUGS.filter((d) => uses(s.product!, d)).map((d) => <Timeline key={d} drug={d} week={week} />)}

      <Card>
        <h3 className="font-semibold text-stone-900">Missed a dose?</h3>
        {DRUGS.filter((d) => uses(s.product!, d)).map((d) => (
          <div key={d} className="mt-2 text-sm text-stone-700">
            <b>{drugName[d]}:</b> {MISSED[d].text}
            <Source k={MISSED[d].source} />
          </div>
        ))}
      </Card>
    </>
  );
}

function Timeline({ drug, week }: { drug: Drug; week: number }) {
  const stages = STAGES[drug];
  const cur = stageAt(stages, week);
  const lastWeek = stages[stages.length - 1].fromWeek + 8;
  const pct = Math.min(100, (week / lastWeek) * 100);
  return (
    <Card>
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-stone-900">{drugName[drug]} timeline</h3>
        <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-800">{cur.title}</span>
      </div>
      <div className="relative mt-4 h-2 rounded-full bg-stone-200">
        <div className="h-2 rounded-full bg-teal-600" style={{ width: `${pct}%` }} />
        {stages.slice(1).map((st) => (
          <span key={st.fromWeek} className="absolute top-[-3px] h-3.5 w-0.5 bg-stone-400" style={{ left: `${(st.fromWeek / lastWeek) * 100}%` }} />
        ))}
      </div>
      <div className="relative mt-1 h-4 text-[10px] text-stone-500">
        {stages.filter((st, i) => i === 0 || st.fromWeek / lastWeek >= 0.15).map((st) => (
          <span key={st.fromWeek} className="absolute -translate-x-1/2 first:translate-x-0" style={{ left: `${(st.fromWeek / lastWeek) * 100}%` }}>
            {st.fromWeek === 0 ? "Start" : st.fromWeek % 52 === 0 ? `${st.fromWeek / 52} yr` : `${Math.round(st.fromWeek / 4.33)} mo`}
          </span>
        ))}
      </div>
      <p className="mt-3 text-sm text-stone-800"><b>What to expect now:</b> {cur.expect}</p>
      <p className="mt-2 text-sm text-stone-700"><b>Tip:</b> {cur.tip}</p>
      <Source k={cur.source} />
    </Card>
  );
}

function streak(s: State) {
  const need = perDay(s.product!);
  let n = 0;
  let d = today();
  // today only counts once it is complete; otherwise start from yesterday
  if (!((s.checkins[d]?.doses ?? 0) >= need)) d = addDays(d, -1);
  while ((s.checkins[d]?.doses ?? 0) >= need) { n++; d = addDays(d, -1); }
  return n;
}

/* ---------------- check-in ---------------- */

function CheckInView({ s, done }: { s: State; done: () => void }) {
  const t = today();
  const prev = s.checkins[t];
  const need = perDay(s.product!);
  const [doses, setDoses] = useState(prev?.doses ?? 0);
  const [sym, setSym] = useState<string[]>(prev?.symptoms ?? []);
  const [note, setNote] = useState(prev?.note ?? "");
  const [saved, setSaved] = useState(false);
  const list = symptomsFor(s.product!);
  const picked = list.filter((x) => sym.includes(x.id));
  const worst: Level | null = picked.some((x) => x.level === "urgent") ? "urgent" : picked.some((x) => x.level === "doctor") ? "doctor" : picked.length ? "ok" : null;

  const toggle = (id: string) => { setSaved(false); setSym((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id])); };
  const save = () => {
    const c: CheckIn = { doses, symptoms: sym, ...(note.trim() ? { note: note.trim().slice(0, 280) } : {}) };
    actions.saveCheckIn(t, c);
    setSaved(true);
  };

  return (
    <>
      <Card>
        <h3 className="font-semibold text-stone-900">How many doses today?</h3>
        <p className="text-xs text-stone-500">
          {DRUGS.filter((d) => uses(s.product!, d)).map((d) => `${drugName[d]} ${ROUTINE[d].perDay}×`).join(" + ")} = {need} a day
        </p>
        <div className="mt-3 flex gap-2">
          {Array.from({ length: need + 1 }, (_, i) => (
            <button
              key={i}
              onClick={() => { setDoses(i); setSaved(false); }}
              className={`h-11 flex-1 rounded-xl border text-sm font-semibold ${doses === i ? "border-teal-600 bg-teal-600 text-white" : "border-stone-200 bg-white text-stone-700"}`}
            >
              {i}
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <h3 className="font-semibold text-stone-900">Noticed anything?</h3>
        <p className="text-xs text-stone-500">Tap any that apply. Leave empty if you feel fine.</p>
        {[
          { title: "Common with treatment", items: list.filter((x) => x.level === "ok") },
          { title: "Warning signs", items: list.filter((x) => x.level !== "ok") },
        ].filter((g) => g.items.length).map((g) => (
          <div key={g.title} className="mt-3">
            <div className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-stone-400">{g.title}</div>
            <div className="flex flex-wrap gap-2">
              {g.items.map((x) => (
                <button
                  key={x.id}
                  onClick={() => toggle(x.id)}
                  aria-pressed={sym.includes(x.id)}
                  className={`rounded-full border px-3 py-1.5 text-xs ${sym.includes(x.id) ? "border-teal-600 bg-teal-50 font-medium text-teal-800" : "border-stone-200 bg-white text-stone-700"}`}
                >
                  {x.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </Card>

      {worst && (
        <Card className={levelStyle[worst].box}>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${levelStyle[worst].chip}`}>{levelStyle[worst].label}</span>
          {picked
            .sort((a, b) => rank(b.level) - rank(a.level))
            .map((x) => (
              <div key={x.id} className="mt-3 text-sm text-stone-800">
                <b>{x.label}.</b> {x.advice}
                <Source k={x.source} />
              </div>
            ))}
        </Card>
      )}

      <Card>
        <label htmlFor="note" className="font-semibold text-stone-900">Note to self (optional)</label>
        <p className="text-xs text-stone-500">Stays on this device. Please don’t write names or phone numbers.</p>
        <textarea
          id="note" value={note} maxLength={280} rows={2}
          onChange={(e) => { setNote(e.target.value); setSaved(false); }}
          className="mt-2 w-full rounded-xl border border-stone-300 p-2 text-sm text-stone-900"
          placeholder="e.g. forgot at night, was travelling"
        />
      </Card>

      <button onClick={save} className="w-full rounded-xl bg-teal-700 py-3 font-semibold text-white">{prev ? "Update check-in" : "Save check-in"}</button>
      {saved && (
        <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-center text-sm text-emerald-800">
          Saved. {doses >= need ? "Full routine done today — nice." : `${need - doses} dose${need - doses === 1 ? "" : "s"} left today.`}{" "}
          <button className="font-semibold underline" onClick={done}>Back to Today</button>
        </div>
      )}
    </>
  );
}
const rank = (l: Level) => (l === "urgent" ? 2 : l === "doctor" ? 1 : 0);

/* ---------------- progress ---------------- */

function Progress({ s }: { s: State }) {
  const need = perDay(s.product!);
  const t = today();
  // Count from the later of the start date and the first check-in, so a backdated start date
  // does not count the days before the app was used as missed.
  const first = Object.keys(s.checkins).sort()[0];
  const from = first && first > s.startDate! ? first : s.startDate!;
  const span = Math.min(28, Math.max(daysBetween(from, t) + 1, 1));
  const days = Array.from({ length: 28 }, (_, i) => addDays(t, i - 27));
  const range = days.slice(28 - span);
  const logged = range.filter((d) => s.checkins[d]);
  const doses = range.reduce((n, d) => n + Math.min(s.checkins[d]?.doses ?? 0, need), 0);
  const adherence = Math.round((doses / (span * need)) * 100);
  const counts = new Map<string, number>();
  range.forEach((d) => s.checkins[d]?.symptoms.forEach((x) => counts.set(x, (counts.get(x) ?? 0) + 1)));
  const symList = symptomsFor(s.product!);
  const [confirm, setConfirm] = useState(false);

  return (
    <>
      <div className="mb-3 grid grid-cols-3 gap-2">
        <Stat value={`${adherence}%`} label={span === 1 ? "doses taken today" : `doses taken (last ${span} days)`} />
        <Stat value={`${streak(s)}`} label="day streak" />
        <Stat value={`${logged.length}/${span}`} label="days checked in" />
      </div>

      <Card>
        <h3 className="font-semibold text-stone-900">Last 4 weeks</h3>
        <div className="mt-3 grid grid-cols-7 gap-1.5">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <div key={i} className="text-center text-[10px] text-stone-400">{d}</div>)}
          {Array.from({ length: (fromKey(days[0]).getDay() + 6) % 7 }, (_, i) => <div key={`pad${i}`} />)}
          {days.map((d) => {
            const c = s.checkins[d];
            const before = d < s.startDate!;
            const frac = c ? Math.min(c.doses, need) / need : 0;
            const color = before ? "bg-stone-100" : !c ? "bg-stone-200" : frac >= 1 ? "bg-teal-600" : frac > 0 ? "bg-teal-300" : "bg-rose-200";
            return (
              <div key={d} title={d} className={`grid aspect-square place-items-center rounded-md text-[10px] ${color} ${frac >= 1 ? "text-white" : "text-stone-600"} ${d === t ? "ring-2 ring-stone-800" : ""}`}>
                {fromKey(d).getDate()}
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-3 text-[10px] text-stone-500">
          <Legend c="bg-teal-600" l="All doses" /><Legend c="bg-teal-300" l="Some" /><Legend c="bg-rose-200" l="None taken" /><Legend c="bg-stone-200" l="No check-in" />
        </div>
      </Card>

      <Card>
        <h3 className="font-semibold text-stone-900">Symptoms logged</h3>
        {counts.size === 0 ? (
          <p className="mt-1 text-sm text-stone-500">Nothing logged in the last 4 weeks.</p>
        ) : (
          <ul className="mt-2 space-y-1.5 text-sm">
            {[...counts].sort((a, b) => b[1] - a[1]).map(([id, n]) => {
              const x = symList.find((y) => y.id === id);
              if (!x) return null;
              return (
                <li key={id} className="flex items-center justify-between">
                  <span className="text-stone-800">{x.label}</span>
                  <span className="flex items-center gap-2">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] ${levelStyle[x.level].chip}`}>{levelStyle[x.level].label}</span>
                    <span className="text-stone-500">{n}×</span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-3 text-xs text-stone-500">Seeing a doctor? Show them this screen — it is a quick record of your routine and symptoms.</p>
      </Card>

      <Card>
        <h3 className="font-semibold text-stone-900">Your data</h3>
        <p className="mt-1 text-xs text-stone-500">Started {fromKey(s.startDate!).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })} · {PRODUCTS.find((p) => p.id === s.product)?.label}</p>
        <div className="mt-3 flex gap-2">
          <button
            className="flex-1 rounded-xl border border-stone-300 py-2 text-sm text-stone-700"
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
            <button className="flex-1 rounded-xl bg-red-600 py-2 text-sm font-semibold text-white" onClick={() => actions.reset()}>Yes, erase all</button>
          ) : (
            <button className="flex-1 rounded-xl border border-red-200 py-2 text-sm text-red-700" onClick={() => setConfirm(true)}>Start over</button>
          )}
        </div>
      </Card>
    </>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-3 text-center shadow-sm">
      <div className="text-xl font-semibold text-teal-800">{value}</div>
      <div className="text-[10px] leading-tight text-stone-500">{label}</div>
    </div>
  );
}
const Legend = ({ c, l }: { c: string; l: string }) => <span className="flex items-center gap-1"><span className={`h-2.5 w-2.5 rounded-sm ${c}`} />{l}</span>;

/* ---------------- ask ---------------- */

function Ask({ s }: { s: State }) {
  const qs = questionsFor(s.product!);
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      <h2 className="mb-1 px-1 text-lg font-semibold text-stone-900">Is this normal?</h2>
      <p className="mb-3 px-1 text-xs text-stone-500">The questions people most often ask about hair-loss treatments, answered from public health sources. Where the sources don’t cover something, we say so and send you to a doctor.</p>
      {qs.map((q) => (
        <Card key={q.id} className="p-0">
          <button className="flex w-full items-start justify-between gap-3 p-4 text-left" onClick={() => setOpen(open === q.id ? null : q.id)} aria-expanded={open === q.id}>
            <span className="text-sm font-medium text-stone-900">{q.q}</span>
            <span className="text-stone-400">{open === q.id ? "−" : "+"}</span>
          </button>
          {open === q.id && (
            <div className="border-t border-stone-100 px-4 pb-4 pt-3">
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${levelStyle[q.level].chip}`}>{levelStyle[q.level].label}</span>
              <p className="mt-2 text-sm leading-relaxed text-stone-800">{q.a}</p>
              <Source k={q.source} />
            </div>
          )}
        </Card>
      ))}
    </>
  );
}
