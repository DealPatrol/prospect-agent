import type { Metadata } from "next";

import { IcpScreen } from "@/components/workspace/icp-form";

export const metadata: Metadata = { title: "ICP" };

export default function IcpPage() {
  return <IcpScreen />;
}
