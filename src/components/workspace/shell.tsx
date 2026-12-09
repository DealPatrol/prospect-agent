"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense } from "react";

import { brand } from "@/config/brand";
import { AI_MISSING_NOTICE } from "@/lib/constants";

import { useWorkspace } from "./workspace-provider";

const links = [
  { href: "/workspace", label: "Desk" },
  { href: "/workspace/icp", label: "ICP" },
  { href: "/workspace/prospects", label: "Prospects" },
  { href: "/workspace/pipeline", label: "Pipeline" },
  { href: "/workspace/gig-bids", label: "Gig Bids" },
  { href: "/workspace/settings", label: "Booking" },
];

function isCurrent(pathname: string, href: string) {
  if (href === "/workspace") return pathname === "/workspace";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks() {
  const pathname = usePathname();
  return (
    <>
      {links.map((link) => {
        const current = isCurrent(pathname, link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={current ? "page" : undefined}
            className={`rounded-full px-3 py-2 text-sm font-semibold ${
              current ? "bg-ink text-paper" : "text-ink-soft hover:bg-white hover:text-ink"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </>
  );
}

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const { ready, status, error, clearError } = useWorkspace();
  const router = useRouter();

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  }

  return (
    <div className="min-h-full">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-5 md:grid-cols-[200px_minmax(0,1fr)] md:px-6">
        <aside className="flex min-w-0 flex-col gap-5">
          <Link href="/" className="font-serif text-2xl tracking-tight">
            {brand.name}
          </Link>
          <nav className="flex min-w-0 gap-2 overflow-x-auto md:flex-col">
            <Suspense fallback={links.map((link) => (
              <span key={link.href} className="px-3 py-2 text-sm text-ink-soft">
                {link.label}
              </span>
            ))}>
              <NavLinks />
            </Suspense>
          </nav>
          <div className="mt-auto hidden text-xs leading-5 text-ink-soft md:block">
            <p>{status?.persistence === "database" ? "Saved in Neon" : "Saved in this browser"}</p>
            <p>{status?.aiConfigured ? "AI Gateway connected" : "Templates until the AI key is set"}</p>
            {status?.user ? (
              <button type="button" className="mt-2 underline" onClick={logout}>
                Sign out {status.user.name}
              </button>
            ) : null}
          </div>
        </aside>
        <div className="min-w-0">
          {!ready ? <p className="text-ink-soft">Loading the workspace…</p> : null}
          {status && !status.aiConfigured ? (
            <p className="mb-4 rounded-2xl bg-warn-soft px-4 py-3 text-sm leading-6 text-brass">{AI_MISSING_NOTICE}</p>
          ) : null}
          {status?.persistence === "local" ? (
            <p className="mb-4 rounded-2xl bg-pine-soft px-4 py-3 text-sm leading-6 text-pine">
              This demo keeps the workspace in this browser. Set DATABASE_URL to a Neon Postgres connection
              string to turn on email and password accounts.
            </p>
          ) : null}
          {error ? (
            <p className="mb-4 flex items-start justify-between gap-3 rounded-2xl bg-[#fde8e1] px-4 py-3 text-sm text-clay-deep">
              {error}
              <button type="button" onClick={clearError} className="font-semibold">
                Dismiss
              </button>
            </p>
          ) : null}
          {ready ? children : null}
        </div>
      </div>
    </div>
  );
}
