import type { Metadata } from "next";
import { Suspense } from "react";

import { ProspectRoute } from "@/components/workspace/prospect-route";

export const metadata: Metadata = { title: "Prospect" };

export default function ProspectPage() {
  return (
    <Suspense fallback={<p className="text-ink-soft">Loading prospect…</p>}>
      <ProspectRoute />
    </Suspense>
  );
}
