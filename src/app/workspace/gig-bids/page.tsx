import type { Metadata } from "next";

import { GigBidsDesk } from "@/components/workspace/gig-bids-desk";

export const metadata: Metadata = { title: "Gig Bids" };

export default function GigBidsWorkspacePage() {
  return <GigBidsDesk />;
}
