# OnTrack — a hair-treatment companion

A free, phone-first web app that helps people stay on minoxidil and/or finasteride long enough for the treatment to work. It tells you the one thing to do next, where you are on the timeline, and whether what you're noticing is common or a reason to call a doctor.

Built for the **Mosaic Wellness Fellowship Builder Challenge** (Part 2) by Rohit Ram R.
An independent student project, **not affiliated with or endorsed by Mosaic Wellness or any of its brands. Not medical advice.**

- **Research tool behind it:** https://github.com/RohitRamR/insightlab
- **Live app (with AI):** https://ontrack-rho.vercel.app
- **Backup copy (static, no AI):** https://rohitramr.github.io/ontrack/

---

## Contents

1. [The problem](#1-the-problem)
2. [How I got here: the research system](#2-how-i-got-here-the-research-system)
3. [What the app does](#3-what-the-app-does)
4. [The AI feature and how it's kept safe](#4-the-ai-feature-and-how-its-kept-safe)
5. [Design process](#5-design-process)
6. [Privacy](#6-privacy)
7. [How it's built](#7-how-its-built)
8. [Run and deploy](#8-run-and-deploy)
9. [Limitations and what's next](#9-limitations-and-whats-next)

---

## 1. The problem

Hair-loss treatments are slow. The sources this app uses say minoxidil takes **at least 4 months, and up to a year**, before any effect shows, and finasteride usually takes **3 to 6 months**. During those months people see nothing change and hit side effects like an itchy or flaky scalp. They also can't easily tell what's normal, so many quit early. Quitting matters because these treatments only work while they're being used.

The recurring questions are:

- "Is this normal?" (itching, shedding, a missed dose)
- "How long until it works? Is it working?"
- "What happens if I stop?"
- "Is this side effect dangerous?"

OnTrack answers those questions when they come up, from trusted public sources, and makes the daily routine easy to keep.

> Part 1 of the challenge (customer interviews) is documented separately. The problem statement above is checked against those interviews.

## 2. How I got here: the research system

Before building, I made a separate tool, **InsightLab**, to find a problem worth solving:

- **Collect:** it gathered public customer feedback about Mosaic brands (App Store reviews and YouTube comments, about 5,800 records), using only sources that allow it.
- **Tag:** it tagged each record by topic (results, side effects, delivery, support, authenticity…) and by severity, using a rule-based lexicon in English and Hinglish. *No LLM was used for this tagging.*
- **Group:** it grouped records into problem clusters linked to their evidence.
- **Rank:** it scored opportunities as `0.30·Frequency + 0.25·Severity + 0.20·Impact + 0.15·Market + 0.10·Confidence`.

The highest-scoring opportunities were *result expectations*, *delivery alerts* and *a treatment companion that answers unanswered questions*. OnTrack combines the first and third.

InsightLab's code is public at **[RohitRamR/insightlab](https://github.com/RohitRamR/insightlab)**. The collected reviews and comments aren't published, only the tool and clearly-labelled synthetic sample data. Screenshots of the real run are in the Part 1 document and the demo video.

## 3. What the app does

There are three tabs, built around what someone on treatment does each day.

### Today
- **Up next:** a single card with the next dose (morning minoxidil → finasteride → night minoxidil, depending on the treatment).
  - **Mark as done** ticks it off.
  - **I missed it** shows the sourced missed-dose rule ("skip it, don't double up" for minoxidil; "take it when you remember unless the next dose is close" for finasteride), with **Skip this one** or **I've taken it now**.
- **Your journey:** a 12-month bar for each treatment. It marks when first changes can show and says how many weeks are left ("About 6 weeks to month 4"), plus what's normal at this stage.
- **Shortcuts for the two moments people quit:** *Noticed something?* and *Thinking of stopping?*
- **Edit today's log:** correct the dose count or add a private note.

### Add your treatment: photo, type it, or pick
Setup takes one step. The user can:
- **Take or upload a photo** of the bottle, box or strip. Gemini reads the label and works out whether it's minoxidil, finasteride or both. The photo is shrunk in the browser, sent only for that one request, and never stored.
- **Type it** in any language, e.g. "Minoxidil 5% serum" or "main roz ek finasteride goli leta hoon".
- **Pick** from the list (always available, and the only option on the no-AI copy).

OnTrack then **builds the plan automatically**: the daily doses, the review day at the first fair point to judge it (minoxidil 4 months, finasteride 6 months), and the stage timeline. The plan always comes from the sourced rules in `lib/content.ts`, never from the AI. The AI only identifies which treatment it is. Unrecognised products (shampoo, biotin, an unreadable photo) fall back to Pick.

**Brand-aware, never selling.** Products from the brand list (`BRAND_PRODUCTS` in `lib/content.ts`, filled only from the brand's own public product pages) are shown by name in the plan and in AI answers. Other brands are recognised by ingredient but never named, and the AI is told never to recommend, compare or suggest buying any product.

### Man Matters products, built in
- **Hair-loss medicines** (from public pharmacy listings, Dec 2026): Growmax 5% (minoxidil 5%), Minoxifin and Minoxifin Advance (minoxidil 5% + finasteride 0.1% in one scalp solution), Growmax+ (minoxidil 10% + finasteride 0.1%). Combined scalp solutions get their own plan: the user confirms once or twice a day from their doctor or label, because the NHS and MedlinePlus sources don't cover them. The AI is told it's topical finasteride, not a tablet.
- **Everything else** (beard serum, gummies, shampoo, face wash, derma roller…): *Your other products* on Today. Add by photo, typing or picking from the catalogue; the photo reads how often to use it from the label's directions, and the user confirms. These are reminders only: no health answers are given about them.

### Thinking of stopping? (the moment most apps miss)
Other hair-care apps and trackers focus on reminders, photos or reordering. OnTrack steps in at the moment people actually quit:
- Shows **where you really are**: your week, the point where the sources say the treatment can fairly be judged (minoxidil 4 months, then 1 year; finasteride 6 months), and your own dose % over the last 4 weeks.
- Asks **why**: no results, side effects, hard to keep up, cost, or something else. Then it answers that reason from the sources: "too early to tell" with the timeline, a symptom check, habit tips and the missed-dose rule, or "talk it through with your doctor".
- Always explains what stopping means (the treatment only works while used), and never tells anyone to stop or change a dose.
- **Set my review day:** a commitment to keep going until a fair review date. Today then shows a countdown ("107 days · until then, no judging"). On the day, it says *It's your review day* and opens the report.

### What to realistically expect (hair-stage preview)
The user picks the drawing closest to their hair now (five simplified stages based on the Norwood scale) and moves a slider from month 1 to 12. Three drawings show **without treatment**, the **most common** result and a **better case**:
- Built only from published average results: Kaufman 1998 (finasteride, 1,553 men, 2 years), Olsen 2002 (minoxidil 5%, 48 weeks) and a 1999 American Family Physician review (the crown responds best, the hairline least, finasteride helps most early on).
- Before month 4 (minoxidil) or 6 (finasteride) all drawings stay the same, because that's when the sources say changes can first show.
- It never edits a photo of the user. A generated "after" photo would read as a promise. The drawings are clearly illustrations, labelled *Not a promise, and not your hair*, with the sources linked under them.
- If the user's recent doses are under 80%, it notes that trial results come from people using it every day.

### Month-by-month report
A printable record (Print or save as PDF) of each 4-week block since starting: dose %, days logged, and symptoms logged. Days before the user started using OnTrack show as not tracked rather than missed. It's made for the review-day conversation with a doctor, so the decision is based on the user's own data, not a feeling.

### Help
- **What are you noticing?** Tap a symptom to get a sourced answer, labelled *Common*, *Mention to your doctor* or *Get help now*, then **Add to today's log**. Less common warning signs sit behind "Show other symptoms", so the screen doesn't feel alarming.
- **Ask anything (AI):** see [section 4](#4-the-ai-feature-and-how-its-kept-safe).
- **Common questions:** 12 answers from the sources. Anything the sources don't cover says so and points to a doctor.

### Progress
- A 4-week calendar of doses taken, adherence %, current streak and week of treatment.
- The symptoms you logged, each marked with how common it is.
- **Share summary with my doctor:** a short text summary via the phone's share sheet, or copied to the clipboard.
- **Download my data** or **Start over** (erases everything).

### "Can I use this?" — QR label check

- **How it works:** every product gets a QR sticker (mock labels at [`/qr`](https://ontrack-rho.vercel.app/qr)). Scanning it opens [`/check/<product>`](https://ontrack-rho.vercel.app/check). The page asks 4–11 yes / no / not sure questions and gives one of three results:
  - **The label says this product is not for you**
  - **Check with a doctor first**
  - **No label warning matches your answers** — it never says "safe"

  The result comes with the label's directions and its "stop and see a doctor if…" signs.
- **Why:** in InsightLab's comment data, "Is it safe for me?" comes out as the most common customer question: about 21% of Mosaic's questions and 34% of competitors'. These are model predictions from a classifier trained on AI-made labels, not verified counts.
- **Rules, not AI:** the verdict comes only from fixed rules written from official label text, and each reason links to its source:
  - [minoxidil 5% Drug Facts](https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=9a8528df-3cd3-4c85-b7e9-0a0e761d6cbd)
  - [finasteride 1 mg prescribing information](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=00e934bb-c15b-490a-a852-839689a1231a)
  - [ketoconazole 1% shampoo Drug Facts](https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=a17b7424-ee7e-4fcc-b6b3-0904932ae319)

  These are US labels on DailyMed. Each page says which label it uses, and that the pack's own leaflet comes first.
- **Prescription products** (anything with finasteride, and Growmax+ with 10% minoxidil) always end at "a doctor decides". The checker gives no dose, start or stop advice for them.
- **Unknown products** get "no verified information — ask a doctor or pharmacist". The checker never guesses.
- **Private by design:** the QR holds only the product's address. Answers stay in the page's memory, never in the URL, storage or any network request. It also works on the static GitHub Pages copy.
- **Code:**
  - `lib/check.ts`: the knowledge base and rule engine; every rule was case-tested.
  - `components/checker.tsx`: the page.
  - `scripts/make-qr.cjs`: generates the QR SVGs, decoded and checked in Chrome.

## 4. The AI feature and how it's kept safe

**Ask anything** lets people type a question in their own words, in English, Hindi, Hinglish or other languages, for example *"Can I apply minoxidil right after a haircut?"* or *"Kya main gym ke baad laga sakta hoon?"*. The AI (Google Gemini by default, or Claude) answers in the same language.

Health questions are risky to put in front of an AI, so it has firm limits:

| Safeguard | How it works | Where |
|---|---|---|
| **Emergencies never go to the AI** | Questions mentioning chest pain, a racing heart, breathing trouble, swelling, fainting or self-harm (English and Hinglish) get a fixed, sourced "get help now" answer. This works even if the AI is down. | `lib/ask.ts` → `redFlag()` |
| **Only answers from the sources** | The model gets a knowledge pack built from the same `lib/content.ts` facts (MedlinePlus, NHS) and is told not to add medical facts of its own. | `lib/ask.ts` → `knowledgePack()` |
| **Says when it doesn't know** | If the sources don't cover a question, the answer is labelled *Not in our sources* and points to a doctor. | `covered` field |
| **No dosing advice** | It never tells anyone to start, stop or change a dose, and never gives a finasteride dose. | system prompt |
| **Answer format is enforced** | The answer comes back as structured JSON (`answer`, `level`, `sources`, `covered`), checked against a schema and validated again on the server. Source links come from the app's own list, so the model can't invent a URL. | `ANSWER_SCHEMA`, `app/api/ask/route.ts` |
| **The key stays on the server** | The API key lives only in the server environment and never reaches the browser. | `app/api/ask/route.ts` |
| **Abuse and cost limits** | Questions are capped at 400 characters, with 20 per hour per IP (best effort). | route |
| **Privacy** | Only the question, the treatment and the week number are sent. Questions aren't stored or logged. Users are told not to type personal details. | route + UI |
| **Clearly labelled** | Every AI answer says it's an AI answer limited to the listed sources, that it can be wrong, and to check with a doctor. | UI |

**Models:** the server uses whichever key it has.
- `GEMINI_API_KEY`: Google Gemini (`gemini-3.5-flash-lite` by default; change it with `GEMINI_MODEL`). Called through Google's Interactions API with `store: false`, so Google doesn't keep the conversation. Works on the free tier, but on that tier Google may use requests to improve its products.
- `ANTHROPIC_API_KEY`: Claude (`claude-opus-5-5` by default; change it with `ONTRACK_MODEL`).
- If both keys are set, `AI_PROVIDER=gemini|claude` chooses (default: Gemini).

## 5. Design process

The UI went through three rounds on a design canvas before any code changed:

1. **A — playful:** bright blue and lime with a mascot. Rejected as too childish for a health topic.
2. **B — warm habit tracker:** a cream and orange study, used for reference.
3. **C — calm and grown-up (shipped):** an off-white background, soft sage, peach and lavender cards, and the Plus Jakarta Sans font. A first version with a dark green panel felt too clinical ("too scary"), so it was softened: encouraging wording ("You're right on track", "It's normal not to see a difference yet"), no heavy dark blocks, and warning signs hidden until asked for.

The main design rule is one clear next action per screen, with reassurance before warnings and warnings still one tap away.

## 6. Privacy

- There are no accounts, sign-up, analytics or photos.
- Doses, symptoms and notes are stored only in the browser's `localStorage`, under the key `ontrack:v1`.
- The only thing that ever leaves the phone is an **Ask anything** question (plus the treatment and week number), sent to the AI and not stored.
- Users can download or erase their data at any time.
- The app contains no customer names or phone numbers.

## 7. How it's built

- **Next.js 16** (App Router), **React 19**, **Tailwind CSS v4**, TypeScript.
- One AI route: Google Gemini over REST, or Claude through **@anthropic-ai/sdk**.

```
app/
  page.tsx            → renders <OnTrack />
  layout.tsx          → font, metadata
  api/ask/route.ts    → POST /api/ask: safety check → Gemini or Claude → validated answer
components/
  ontrack.tsx         → the whole UI: Today, Help (+ Ask), Progress, onboarding
lib/
  content.ts          → every medical fact, with its source (the single source of truth)
  ask.ts              → red-flag rules, knowledge pack, system prompt, answer schema
  store.ts            → localStorage state (useSyncExternalStore) and date helpers
.github/workflows/pages.yml → static build for GitHub Pages (AI route removed)
```

All treatment content lives in [`lib/content.ts`](lib/content.ts). To point the app at another long, uncertain treatment journey (for example a skin or women's-health routine), change that one file. The UI and the AI's knowledge pack follow it.

**Sources:**
- MedlinePlus, Minoxidil Topical: https://medlineplus.gov/druginfo/meds/a689003.html
- NHS, Finasteride: https://www.nhs.uk/medicines/finasteride/
- NHS, Hair loss: https://www.nhs.uk/conditions/hair-loss/

## 8. Run and deploy

### Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. Without an API key, everything works except **Ask anything**, which explains that AI isn't switched on. Emergency questions still get the safety answer.

To try the AI locally, put `GEMINI_API_KEY=...` (free from aistudio.google.com) or `ANTHROPIC_API_KEY=...` in `.env.local`. That file is git-ignored, so never commit it.

### Deploy with AI on Vercel

1. Import this repo at vercel.com/new. The defaults are fine, with no build settings to change.
2. In **Settings → Environment Variables**, add `GEMINI_API_KEY` (a free key from aistudio.google.com → Get API key). Or add `ANTHROPIC_API_KEY` to use Claude.
3. Deploy. The app and `/api/ask` run together.

Optional: `GEMINI_MODEL` or `ONTRACK_MODEL` change the model.

### GitHub Pages (static, no AI)

Every push to `main` runs `.github/workflows/pages.yml`. It removes the API route and builds with `STATIC_EXPORT=1`, so the Ask box is hidden and everything else works. One-time setup: under **Settings → Pages**, set Source to "GitHub Actions".

## 9. Limitations and what's next

- **Not a medical device.** It shows general information from three public sources. Anything outside them goes to a doctor.
- The red-flag check is keyword-based. It's a safety net, not a diagnosis, and the AI is also told to treat these signs as urgent.
- The rate limit is in-memory, so it's best effort. A real launch would need a shared store.
- **Next:**
  - Reminders (notifications) at the user's own dose times.
  - Monthly progress photos kept on the device, to compare month 1 with month 4.
  - More languages in the fixed content.
  - A check-in with a doctor at the 4-month and 12-month marks.
