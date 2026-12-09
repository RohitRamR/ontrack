/* eslint-disable @next/next/no-img-element */
import { CHECK_PRODUCTS } from "@/lib/check";

export const metadata = { title: "QR labels · OnTrack", robots: { index: false } };
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Printable mock pack stickers. Each QR holds only the product's checker address — no personal data. */
export default function QrLabels() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-6 text-[#3A423C] print:p-0">
      <div className="print:hidden">
        <h1 className="text-xl font-bold">QR pack labels (mock-up)</h1>
        <p className="mt-1 max-w-2xl text-sm text-[#6B706A]">
          A sticker for each product. Scanning opens that product&apos;s “Can I use this?” check. Print with your browser (Ctrl/Cmd + P).
          These are generic mock labels for a student project — not real packaging and not affiliated with Man Matters or Mosaic Wellness.
        </p>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2 print:mt-0 print:grid-cols-2">
        {CHECK_PRODUCTS.map((p) => (
          <figure key={p.id} className="flex items-center gap-4 rounded-2xl border-2 border-dashed border-[#C9C2B6] bg-white p-4 break-inside-avoid">
            <img src={`${BASE}/qr/${p.id}.svg`} alt={`QR code for ${p.name}`} width={120} height={120} className="h-[120px] w-[120px] shrink-0" />
            <figcaption className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wide text-[#2F5D46]">Scan before you start</p>
              <p className="mt-0.5 text-base font-bold leading-tight">Can I use this?</p>
              <p className="mt-1 text-xs leading-snug text-[#6B706A]">{p.name} · {p.contains}</p>
              <p className="mt-1 text-[11px] leading-snug text-[#6B706A]">Quick questions checked against the official label. Answers stay on your phone. Not medical advice.</p>
              <p className="mt-1 font-mono text-[10px] text-[#9A9F98]">ontrack-rho.vercel.app/check/{p.id}</p>
            </figcaption>
          </figure>
        ))}
      </div>
    </main>
  );
}
