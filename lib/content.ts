/**
 * All treatment-specific content lives here, so the app can be pointed at another problem
 * (e.g. a women's-health or kids'-nutrition journey) by swapping this file.
 * Every medical statement below is taken from the cited public source. Nothing here is advice
 * from the app's author; anything the sources do not cover is routed to a doctor.
 */

export const SOURCES = {
  minoxidil: { name: "MedlinePlus — Minoxidil Topical", url: "https://medlineplus.gov/druginfo/meds/a689003.html" },
  finasteride: { name: "NHS — Finasteride", url: "https://www.nhs.uk/medicines/finasteride/" },
  hairloss: { name: "NHS — Hair loss", url: "https://www.nhs.uk/conditions/hair-loss/" },
} as const;
export type SourceKey = keyof typeof SOURCES;

export type ProductId = "minoxidil" | "finasteride" | "both";

export const PRODUCTS: { id: ProductId; label: string; hint: string }[] = [
  { id: "minoxidil", label: "Minoxidil (applied on the scalp)", hint: "A serum, solution or foam you apply to the scalp" },
  { id: "finasteride", label: "Finasteride (tablet)", hint: "A prescription tablet taken once a day" },
  { id: "both", label: "Both", hint: "Minoxidil on the scalp and a finasteride tablet" },
];

export const uses = (p: ProductId, drug: "minoxidil" | "finasteride") => p === drug || p === "both";

/** How often each treatment is used, per its source. */
export const ROUTINE: Record<"minoxidil" | "finasteride", { perDay: number; text: string; source: SourceKey }> = {
  minoxidil: { perDay: 2, text: "Twice a day, on a dry scalp and dry hair. Wash your fingertips afterwards.", source: "minoxidil" },
  finasteride: { perDay: 1, text: "One tablet a day, at about the same time each day.", source: "finasteride" },
};

export type Stage = { fromWeek: number; toWeek: number | null; title: string; expect: string; tip: string; source: SourceKey };

/** Week-by-week stages. Timings are the ones the sources give. */
export const STAGES: Record<"minoxidil" | "finasteride", Stage[]> = {
  minoxidil: [
    {
      fromWeek: 0, toWeek: 4, title: "Building the habit",
      expect: "No visible change yet, and that is expected. Minoxidil takes at least 4 months, and possibly up to a year, before you see any effect.",
      tip: "Pick two fixed moments (for example after brushing your teeth, morning and night) and apply on a dry scalp.",
      source: "minoxidil",
    },
    {
      fromWeek: 4, toWeek: 16, title: "The quiet months",
      expect: "Still too early to judge. Most people see nothing in this stretch; the sources put the first effect at 4 months or later.",
      tip: "Using more, or more often, does not make it work faster. Stick to the usual amount.",
      source: "minoxidil",
    },
    {
      fromWeek: 16, toWeek: 52, title: "Watching for first results",
      expect: "This is when an effect can start to show — or it may still take until about a year.",
      tip: "Keep going consistently. Most new hair is lost within a few months after minoxidil is stopped.",
      source: "minoxidil",
    },
    {
      fromWeek: 52, toWeek: null, title: "Time to review",
      expect: "You have reached the one-year mark the sources mention. If you have seen no effect, it is a good moment to review the treatment with a doctor.",
      tip: "Treatments only work for as long as they are used, so talk to a doctor before stopping.",
      source: "hairloss",
    },
  ],
  finasteride: [
    {
      fromWeek: 0, toWeek: 12, title: "Building the habit",
      expect: "No change yet, and that is expected. Finasteride usually takes 3 to 6 months before symptoms improve.",
      tip: "Take it at the same time every day so it becomes automatic.",
      source: "finasteride",
    },
    {
      fromWeek: 12, toWeek: 26, title: "Watching for first results",
      expect: "Between 3 and 6 months is when improvement usually starts.",
      tip: "Keep taking it every day. It only works for as long as it is used.",
      source: "finasteride",
    },
    {
      fromWeek: 26, toWeek: null, title: "Keep going, review with your doctor",
      expect: "You are past the 6-month mark. If you have noticed no improvement, talk to the doctor who prescribed it.",
      tip: "Do not stop or change the dose without speaking to your doctor.",
      source: "finasteride",
    },
  ],
};

/** Missed-dose rules, per source. */
export const MISSED: Record<"minoxidil" | "finasteride", { text: string; source: SourceKey }> = {
  minoxidil: { text: "Skip the missed application and carry on with your usual schedule. Do not apply extra to make up for it.", source: "minoxidil" },
  finasteride: { text: "Take it as soon as you remember, unless it is nearly time for the next one — then skip it. Never take 2 doses at once.", source: "finasteride" },
};

export type Level = "ok" | "doctor" | "urgent";

/** Symptoms the user can log. Level decides what the app says. */
export type Symptom = { id: string; label: string; level: Level; drug: "minoxidil" | "finasteride" | "any"; advice: string; source: SourceKey };

export const SYMPTOMS: Symptom[] = [
  // Common, usually mild (minoxidil)
  { id: "itch", label: "Itchy scalp", level: "ok", drug: "minoxidil", advice: "Itching is one of the common side effects listed for minoxidil. Tell your doctor if it is severe or does not go away.", source: "minoxidil" },
  { id: "dry", label: "Dry, flaky or scaly scalp", level: "ok", drug: "minoxidil", advice: "Dryness, scaling and flaking are listed as common side effects. Tell your doctor if they are severe or do not go away.", source: "minoxidil" },
  { id: "burn", label: "Burning or irritation where applied", level: "ok", drug: "minoxidil", advice: "Burning and irritation at the application site are listed as common side effects. Do not apply on an irritated or sunburned scalp; tell your doctor if it continues.", source: "minoxidil" },
  // Urgent (minoxidil)
  { id: "chest", label: "Chest pain", level: "urgent", drug: "any", advice: "Stop and get medical help now. Chest pain is a serious side effect that needs a doctor straight away.", source: "minoxidil" },
  { id: "heart", label: "Fast or pounding heartbeat", level: "urgent", drug: "any", advice: "Get medical help now. A rapid heartbeat is listed as a serious side effect for minoxidil; palpitations are a serious side effect listed for finasteride.", source: "minoxidil" },
  { id: "breath", label: "Difficulty breathing", level: "urgent", drug: "any", advice: "Get emergency medical help now.", source: "minoxidil" },
  { id: "swell", label: "Swelling of the face, hands, ankles or stomach", level: "urgent", drug: "any", advice: "Call a doctor straight away. Swelling is listed as a serious side effect.", source: "minoxidil" },
  { id: "dizzy", label: "Feeling light-headed or faint", level: "urgent", drug: "minoxidil", advice: "Call a doctor straight away. Light-headedness is listed as a serious side effect of minoxidil.", source: "minoxidil" },
  { id: "weight", label: "Sudden, unexplained weight gain", level: "urgent", drug: "minoxidil", advice: "Call a doctor straight away. Weight gain is listed as a serious side effect of minoxidil.", source: "minoxidil" },
  // Finasteride
  { id: "sexual", label: "Erection, libido or ejaculation problems", level: "doctor", drug: "finasteride", advice: "These are listed side effects of finasteride. Talk to your doctor — do not just stop on your own.", source: "finasteride" },
  { id: "mood", label: "Low mood, depression or thoughts of self-harm", level: "urgent", drug: "finasteride", advice: "Speak to a doctor straight away. Depression and suicidal thoughts are listed as serious side effects of finasteride. If you are in danger, call emergency services (112 in India).", source: "finasteride" },
  { id: "breast", label: "Breast lumps, pain or nipple discharge", level: "doctor", drug: "finasteride", advice: "See a doctor. Breast changes are listed as a serious side effect of finasteride that needs checking.", source: "finasteride" },
  { id: "semen", label: "Blood in semen", level: "doctor", drug: "finasteride", advice: "See a doctor. This is listed as a side effect of finasteride that needs checking.", source: "finasteride" },
];

export const symptomsFor = (p: ProductId) => SYMPTOMS.filter((s) => s.drug === "any" || uses(p, s.drug));

/** "Is this normal?" — common worries, answered only where the sources answer them. */
export type Question = { id: string; q: string; a: string; level: Level; drug: "minoxidil" | "finasteride" | "any"; source: SourceKey | SourceKey[] | null };

export const QUESTIONS: Question[] = [
  { id: "shower", q: "I see hair on my pillow and in the shower. Is it getting worse?", level: "ok", drug: "any",
    a: "Losing some hair every day is normal: most people lose between 50 and 100 hairs a day. If you are worried about how much you are losing, see a doctor.", source: "hairloss" },
  { id: "noresult", q: "It has been a couple of months and nothing has changed. Is it working?", level: "ok", drug: "any",
    a: "That is expected. Minoxidil takes at least 4 months and can take up to a year to show any effect; finasteride usually takes 3 to 6 months. Your Today screen shows where you are on that timeline.", source: ["minoxidil", "finasteride"] },
  { id: "more", q: "Can I apply more, or more often, to get results faster?", level: "ok", drug: "minoxidil",
    a: "No. Using more minoxidil, or applying it more often, does not make it work faster or better. Stick to twice a day.", source: "minoxidil" },
  { id: "missed", q: "I missed a dose. What now?", level: "ok", drug: "any",
    a: "Minoxidil: skip it and carry on as normal — do not double up. Finasteride: take it when you remember unless the next dose is close, and never take 2 at once.", source: ["minoxidil", "finasteride"] },
  { id: "stop", q: "What happens if I stop?", level: "doctor", drug: "any",
    a: "Hair-loss treatments only work for as long as they are used. With minoxidil, most new hair is lost within a few months of stopping. Talk to your doctor before stopping a prescribed medicine.", source: ["hairloss", "minoxidil"] },
  { id: "itchy", q: "My scalp is itchy or flaky since I started.", level: "ok", drug: "minoxidil",
    a: "Itching, dryness, scaling and flaking are listed as common side effects of minoxidil. Tell your doctor if they are severe or do not go away. Do not apply on an irritated or sunburned scalp.", source: "minoxidil" },
  { id: "shed", q: "My hair fall seems to have increased since I started treatment.", level: "doctor", drug: "any",
    a: "The sources this app uses do not cover this, so we will not guess. Please ask your doctor or the brand's doctor before changing or stopping anything.", source: null },
  { id: "receding", q: "Will minoxidil fix my receding hairline?", level: "ok", drug: "minoxidil",
    a: "MedlinePlus says minoxidil has no effect on receding hairlines, and works best for people under 40 whose hair loss is recent. A doctor can tell you what fits your pattern.", source: "minoxidil" },
  { id: "women", q: "Can women take finasteride?", level: "doctor", drug: "finasteride",
    a: "No. Finasteride is not prescribed for women. Women who are or may be pregnant should not touch crushed or broken tablets.", source: "finasteride" },
  { id: "partner", q: "My partner is pregnant. Is that a problem?", level: "doctor", drug: "finasteride",
    a: "The NHS advises using condoms if your partner is or could be pregnant while you take finasteride, and that she should not handle crushed or broken tablets.", source: "finasteride" },
  { id: "safe", q: "Is it safe for me with my other health conditions?", level: "doctor", drug: "any",
    a: "Check with a doctor first if you have heart, kidney or liver disease, a scalp condition, or are pregnant or breastfeeding. Only a doctor who knows your history can answer this for you.", source: "minoxidil" },
  { id: "cause", q: "Could something else be causing my hair loss?", level: "doctor", drug: "any",
    a: "Yes, it can be temporary — caused by illness, stress, weight loss or iron deficiency, for example. See a doctor if you are worried about your hair loss.", source: "hairloss" },
];

export const questionsFor = (p: ProductId) => QUESTIONS.filter((q) => q.drug === "any" || uses(p, q.drug));

/**
 * Brand-aware mode. OnTrack is an independent project; product names are used only so people can
 * say what THEY already use. The app never recommends, compares or sells products.
 * Fill BRAND_PRODUCTS only from the brand's own public product pages (names and what each contains).
 * While the list is empty, the product picker is hidden.
 */
export const BRAND = {
  name: "Man Matters",
  /** The brand's own doctor-consultation page, if confirmed from its site; null hides the link. */
  consultUrl: null as string | null,
};

/**
 * form: "topical" = minoxidil on the scalp; "tablet" = finasteride by mouth;
 * "topical-combo" = minoxidil + finasteride in one scalp solution (how often to apply comes from the
 * user's doctor or label, which the user confirms in setup; our sources don't give it).
 * Names and strengths from public pharmacy listings (Clinikally, PharmEasy, 1mg), checked Dec 2026.
 */
export type BrandProduct = { id: string; name: string; contains: ProductId; form: "topical" | "tablet" | "topical-combo"; strength: string };
export const BRAND_PRODUCTS: BrandProduct[] = [
  { id: "mm-growmax-5", name: "Man Matters Growmax 5% Hair Topical Solution", contains: "minoxidil", form: "topical", strength: "Minoxidil 5%" },
  { id: "mm-minoxifin", name: "Man Matters Minoxifin Hair Topical Solution", contains: "both", form: "topical-combo", strength: "Minoxidil 5% + Finasteride 0.1%" },
  { id: "mm-minoxifin-advance", name: "Man Matters Minoxifin Advance Hair Topical Solution", contains: "both", form: "topical-combo", strength: "Minoxidil 5% + Finasteride 0.1%" },
  { id: "mm-growmax-plus", name: "Man Matters Growmax+ Hair Topical Solution", contains: "both", form: "topical-combo", strength: "Minoxidil 10% + Finasteride 0.1%" },
];
/** Brand products to offer after the user picks a treatment type. Combos are scalp products, so they show under minoxidil too. */
export const brandProductsFor = (p: ProductId) =>
  BRAND_PRODUCTS.filter((x) => (p === "minoxidil" ? x.form !== "tablet" : p === "finasteride" ? x.form === "tablet" : true));

/**
 * Other Man Matters products people can add as simple reminders (no health advice is given about them).
 * Names from public retailer listings (Nykaa, Flipkart, 1mg, BigBasket, Clinikally), checked Dec 2026.
 * The photo and text options can also recognise products that aren't in this list.
 */
export type CatalogItem = { name: string; category: "Beard" | "Hair care" | "Skin" | "Body" | "Supplement" };
export const BRAND_CATALOG: CatalogItem[] = [
  { name: "Beardmax Growth Serum (Minoxidil 5%)", category: "Beard" },
  { name: "BeardGro Beard Growth Tonic", category: "Beard" },
  { name: "Beard Gummies", category: "Supplement" },
  { name: "Derma Roller 0.5 mm", category: "Beard" },
  { name: "Hair Growth Gummies", category: "Supplement" },
  { name: "Advanced Hair Growth Tonic", category: "Hair care" },
  { name: "Anti-Dandruff Shampoo (Ketoconazole)", category: "Hair care" },
  { name: "Anti-Hair Fall Shampoo", category: "Hair care" },
  { name: "Oil Control Face Wash (Salicylic Acid)", category: "Skin" },
  { name: "Niacinamide Face Serum", category: "Skin" },
  { name: "Charcoal Body Wash", category: "Body" },
  { name: "Magnesium Gummies", category: "Supplement" },
  { name: "Shilajit Gummies", category: "Supplement" },
  { name: "Multivitamin Gummies", category: "Supplement" },
];

/* ---------- "What to realistically expect" (illustration, not a prediction) ---------- */

/** Clinical evidence behind the outcome illustration. Average trial results only. */
export const EVIDENCE = {
  finasteride: {
    name: "Kaufman et al. 1998, J Am Acad Dermatol (finasteride 1 mg, 1,553 men, 2 years)",
    url: "https://pubmed.ncbi.nlm.nih.gov/9777765/",
    finding: "Finasteride slowed hair loss and increased hair counts over 2 years; men on placebo kept losing hair.",
  },
  minoxidil: {
    name: "Olsen et al. 2002, J Am Acad Dermatol (minoxidil 5%, 393 men, 48 weeks)",
    url: "https://pubmed.ncbi.nlm.nih.gov/12196747/",
    finding: "On average 18.6 extra hairs in a small test area of the crown with 5% minoxidil, versus 3.9 with placebo.",
  },
  where: {
    name: "American Family Physician 1999 review — Medical treatments for balding in men",
    url: "https://pubmed.ncbi.nlm.nih.gov/10221304/",
    finding: "The crown is the area most likely to respond; there is little regrowth at the front hairline. Finasteride's biggest benefit may be stopping further loss in the early stages.",
  },
} as const;

/** Simplified hair-loss stages (based on the Norwood scale). Values are how bald each area is, 0–1. */
export type HairStage = { id: number; label: string; hint: string; temples: number; front: number; crown: number };
export const HAIR_STAGES: HairStage[] = [
  { id: 1, label: "Early", hint: "Hairline slightly higher at the temples", temples: 0.45, front: 0, crown: 0 },
  { id: 2, label: "Receding", hint: "Clear M-shape at the temples", temples: 0.9, front: 0.25, crown: 0 },
  { id: 3, label: "Crown thinning", hint: "Thin spot at the back of the top", temples: 0.35, front: 0, crown: 0.7 },
  { id: 4, label: "Both", hint: "Receding front and a thin crown", temples: 0.9, front: 0.5, crown: 0.8 },
  { id: 5, label: "Advanced", hint: "Most of the top is bald", temples: 1, front: 1, crown: 1 },
];
