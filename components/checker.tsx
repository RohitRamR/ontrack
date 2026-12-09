"use client";

import { useState } from "react";
import { type Answer, type CheckProduct, type QuestionId, SOURCES, evaluate, visibleQuestions } from "@/lib/check";

const OPTS: { v: Answer; label: string }[] = [
  { v: "yes", label: "Yes" }, { v: "no", label: "No" }, { v: "unsure", label: "Not sure" },
];

const HEAD = {
  stop: { bg: "bg-[#FBE4DF]", fg: "text-[#9B2C1F]", title: "The label says this product is not for you", body: "Don't start it. Speak to a doctor about other options." },
  doctor: { bg: "bg-[#FBEFE3]", fg: "text-[#8A4B12]", title: "Check with a doctor before using it", body: "" },
  clear: { bg: "bg-[#E4EEE6]", fg: "text-[#2F5D46]", title: "No label warning matches your answers", body: "That isn't a guarantee it's right for you — it means nothing you told us conflicts with the label. Follow the directions below." },
};

export function Checker({ product }: { product: CheckProduct }) {
  // Answers stay in this component's memory only: never in the URL, storage or any network request.
  const [a, setA] = useState<Partial<Record<QuestionId, Answer>>>({});
  const [done, setDone] = useState(false);
  const qs = visibleQuestions(product, a);
  const answered = qs.every((q) => a[q.id]);
  const v = evaluate(product, a);
  // Prescription medicines: state the label fact and defer to the doctor — no start/stop instructions.
  const head = v.level === "stop" && product.prescription
    ? { ...HEAD.stop, title: "The label says this medicine is not for you", body: "Speak to your doctor about it." }
    : HEAD[v.level];

  return (
    <div className="mx-auto w-full max-w-md px-4 py-6 text-[#3A423C]">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#6B706A]">Can I use this? · label check</p>
      <h1 className="mt-1 text-xl font-bold leading-snug">{product.name}</h1>
      <p className="mt-1 text-sm text-[#6B706A]">{product.contains}{product.prescription ? " · prescription medicine" : ""}</p>

      {!done ? (
        <section className="mt-5 space-y-3">
          <p className="text-sm">Answer {qs.length} quick questions. Your answers stay on this phone — nothing is saved or sent.</p>
          {qs.map((q, i) => (
            <fieldset key={q.id} className="rounded-2xl bg-white p-4 shadow-sm">
              <legend className="sr-only">{q.text}</legend>
              <p className="text-[15px] font-medium leading-snug"><span className="text-[#6B706A]">{i + 1}. </span>{q.text}</p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {OPTS.map((o) => (
                  <button key={o.v} type="button" aria-pressed={a[q.id] === o.v} onClick={() => setA((x) => ({ ...x, [q.id]: o.v }))}
                    className={`rounded-xl px-2 py-2.5 text-sm font-semibold transition ${a[q.id] === o.v ? "bg-[#2F5D46] text-white" : "bg-[#F7F3EC] text-[#3A423C] hover:bg-[#EFEAE2]"}`}>
                    {o.label}
                  </button>
                ))}
              </div>
            </fieldset>
          ))}
          <button type="button" disabled={!answered} onClick={() => { setDone(true); window.scrollTo({ top: 0 }); }}
            className="w-full rounded-2xl bg-[#2F5D46] py-3.5 text-base font-bold text-white disabled:opacity-40">
            {answered ? "See my result" : `Answer all ${qs.length} to continue`}
          </button>
        </section>
      ) : (
        <section className="mt-5 space-y-4">
          <div className={`rounded-[24px] p-5 ${head.bg}`} role="status">
            <h2 className={`text-lg font-bold leading-snug ${head.fg}`}>{head.title}</h2>
            {v.level === "doctor" && (
              <p className="mt-1 text-sm">{product.prescription ? "This is a prescription medicine: a doctor decides whether you should use it, how much and for how long." : "Something in your answers needs a doctor's view first."}</p>
            )}
            {head.body && <p className="mt-1 text-sm">{head.body}</p>}
          </div>

          {(v.findings.length > 0 || v.unsure.length > 0) && (
            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <h3 className="text-sm font-bold">Why</h3>
              <ul className="mt-2 space-y-2 text-sm">
                {v.findings.map((f) => (
                  <li key={f.say} className="flex gap-2"><span aria-hidden className={f.outcome === "stop" ? "text-[#9B2C1F]" : "text-[#8A4B12]"}>●</span>
                    <span>{f.say} <a className="underline decoration-dotted" href={f.src.url} target="_blank" rel="noreferrer">Source</a></span></li>
                ))}
                {v.unsure.length > 0 && (
                  <li className="flex gap-2"><span aria-hidden className="text-[#8A4B12]">●</span>
                    <span>You weren&apos;t sure about {v.unsure.length === 1 ? "one question" : `${v.unsure.length} questions`} the label cares about — a doctor can check those for you.</span></li>
                )}
              </ul>
            </div>
          )}

          {v.level !== "stop" && (
            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <h3 className="text-sm font-bold">How to use it{v.level === "doctor" ? " (once a doctor says yes)" : ""}</h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">{product.directions.map((d) => <li key={d}>{d}</li>)}</ul>
            </div>
          )}

          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <h3 className="text-sm font-bold text-[#9B2C1F]">{product.prescription ? "Tell your doctor if you get" : "Stop and see a doctor if you get"}</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">{product.stopIf.map((d) => <li key={d}>{d}</li>)}</ul>
            {product.notes?.map((n) => <p key={n} className="mt-3 rounded-xl bg-[#FBEFE3] p-3 text-sm">{n}</p>)}
          </div>

          <button type="button" onClick={() => { setDone(false); setA({}); }} className="w-full rounded-2xl bg-[#EFEAE2] py-3 text-sm font-semibold">Start again</button>
        </section>
      )}

      <footer className="mt-6 space-y-2 text-xs leading-relaxed text-[#6B706A]">
        <p><b>Not medical advice.</b> This checks your answers against the product label only. It can&apos;t know your full health history — when in doubt, ask a doctor or pharmacist. In an emergency, call 112.</p>
        <p>{product.basis}</p>
        <p>Sources: {product.sources.map((k, i) => <span key={k}>{i ? " · " : ""}<a className="underline" href={SOURCES[k].url} target="_blank" rel="noreferrer">{SOURCES[k].name}</a></span>)}</p>
        <p>Independent student project — not made by or affiliated with Man Matters or Mosaic Wellness.</p>
      </footer>
    </div>
  );
}
