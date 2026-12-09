import Link from "next/link";
import { CHECK_PRODUCTS } from "@/lib/check";

export const metadata = { title: "Can I use this? · OnTrack" };

export default function CheckIndex() {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-6 text-[#3A423C]">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#6B706A]">Can I use this? · label check</p>
      <h1 className="mt-1 text-xl font-bold">Scan the QR on your pack — or pick it here</h1>
      <p className="mt-2 text-sm">A few questions, checked against the official label. Your answers never leave your phone.</p>
      <ul className="mt-4 space-y-2">
        {CHECK_PRODUCTS.map((p) => (
          <li key={p.id}>
            <Link href={`/check/${p.id}`} className="block rounded-2xl bg-white p-4 shadow-sm hover:bg-[#F7F3EC]">
              <span className="font-semibold">{p.name}</span>
              <span className="block text-sm text-[#6B706A]">{p.contains}{p.prescription ? " · prescription" : ""}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-xs text-[#6B706A]">Not medical advice. Independent student project — not affiliated with Man Matters or Mosaic Wellness.</p>
    </main>
  );
}
