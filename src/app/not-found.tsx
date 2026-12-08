import Link from "next/link";

import { MarketingShell } from "@/components/marketing/chrome";

export default function NotFound() {
  return (
    <MarketingShell>
      <div className="mx-auto max-w-xl px-5 py-20">
        <p className="eyebrow">404</p>
        <h1 className="display mt-3 text-5xl">That page is not on the desk.</h1>
        <Link href="/" className="btn btn-primary mt-6">
          Back home
        </Link>
      </div>
    </MarketingShell>
  );
}
