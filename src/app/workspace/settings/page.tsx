import type { Metadata } from "next";

import { SettingsScreen } from "@/components/workspace/settings-form";

export const metadata: Metadata = { title: "Booking" };

export default function SettingsPage() {
  return <SettingsScreen />;
}
