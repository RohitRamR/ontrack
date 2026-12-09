import Link from "next/link";
import type { Metadata } from "next";
import { CHECK_PRODUCTS, checkProduct } from "@/lib/check";
import { Checker } from "@/components/checker";

export const dynamicParams = false;
export function generateStaticParams() {
  return CHECK_PRODUCTS.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const p = checkProduct((await params).id);
  return { title: p ? `Can I use ${p.name}? · OnTrack` : "Label check · OnTrack", robots: { index: false } };
}

export default async function CheckPage({ params }: { params: Promise<{ id: string }> }) {
  const p = checkProduct((await params).id);
  if (!p) {
    return (
      <main className="mx-auto max-w-md px-4 py-10 text-[#3A423C]">
        <h1 className="text-xl font-bold">No verified information for this product</h1>
        <p className="mt-2 text-sm">We only check products whose official label we have read. Please ask a doctor or pharmacist before using it.</p>
        <Link href="/check" className="mt-4 inline-block underline">See products we can check</Link>
      </main>
    );
  }
  return <main><Checker product={p} /></main>;
}
