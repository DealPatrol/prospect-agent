import { Suspense } from "react";

import { WorkspaceShell } from "@/components/workspace/shell";
import { WorkspaceProvider } from "@/components/workspace/workspace-provider";

export const metadata = {
  title: "Workspace",
  robots: { index: false, follow: false },
};

export default function WorkspaceLayout({ children }: LayoutProps<"/workspace">) {
  return (
    <Suspense fallback={<p className="p-8 text-ink-soft">Loading the workspace…</p>}>
      <WorkspaceProvider>
        <WorkspaceShell>{children}</WorkspaceShell>
      </WorkspaceProvider>
    </Suspense>
  );
}
