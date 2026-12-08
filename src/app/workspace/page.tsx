import type { Metadata } from "next";

import { Dashboard } from "@/components/workspace/dashboard";

export const metadata: Metadata = { title: "Desk" };

export default function WorkspaceHomePage() {
  return <Dashboard />;
}
