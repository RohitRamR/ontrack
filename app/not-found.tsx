import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-10 text-[#3A423C]">
      <h1 className="text-xl font-bold">Page not found</h1>
      <p className="mt-2 text-sm">If you scanned a product QR code: we have no verified label information for that product. Please ask a doctor or pharmacist before using it.</p>
      <p className="mt-4 flex gap-4 text-sm"><Link href="/check" className="underline">Products we can check</Link><Link href="/" className="underline">Open OnTrack</Link></p>
    </main>
  );
}
