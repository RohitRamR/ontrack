# OnTrack — a hair-treatment journey companion

An independent student project for the Mosaic Wellness Fellowship challenge (Part 2). Not affiliated with or endorsed by Mosaic Wellness or any of its brands. **Not medical advice.**

## The problem it tackles

In ~5,800 public App Store reviews and YouTube comments about Mosaic brands (collected with InsightLab, see `../insightlab`), a recurring theme is uncertainty during slow treatments: "is this normal?", "how long until it works?", "what if I stop?", "is it safe for me?". Hair-loss treatments take months to show any effect, and people who can't tell whether they're on track tend to quit early. *(The final problem statement will be confirmed against the 5 customer interviews.)*

## What it does

- **Timeline:** shows your current week and what's normal at that stage, for minoxidil, finasteride or both. Timings come from MedlinePlus and the NHS.
- **10-second daily check-in:** doses taken plus any symptoms. Symptoms are sorted into *common / talk to a doctor / get help now*, with the reason and a source link.
- **Progress:** dose adherence, streak, a 4-week calendar, and a symptom log you can show a doctor.
- **Is this normal?:** answers to the most common worries, from public health sources only. Anything the sources don't cover goes to a doctor.

## Privacy

There's no account, server or analytics. Data is stored only in the browser's `localStorage` and never leaves the device. The app asks for no names, phone numbers or photos. Users can download or erase their data from the Progress tab.

## Content

All treatment-specific content (stages, symptoms, questions and their sources) lives in [`lib/content.ts`](lib/content.ts). The app can be adapted to another journey, such as Be Bodywise or Little Joys, by changing that one file.

Sources:
- MedlinePlus, Minoxidil Topical: https://medlineplus.gov/druginfo/meds/a689003.html
- NHS, Finasteride: https://www.nhs.uk/medicines/finasteride/
- NHS, Hair loss: https://www.nhs.uk/conditions/hair-loss/

## Run locally

```bash
npm install
npm run dev
```

## Deploy (static)

`npx next build` writes a static site to `out/`.

- **GitHub Pages:** push to a public repo, then under Settings → Pages set Source to "GitHub Actions". `.github/workflows/pages.yml` builds and publishes on every push to `main`.
- **Vercel or Netlify:** import the repo; no extra settings are needed.
