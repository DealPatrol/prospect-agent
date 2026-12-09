import Link from "next/link";

import { brand } from "@/config/brand";

const links = [
  { href: "/#how", label: "How it works" },
  { href: "/#uses", label: "Use cases" },
  { href: "/gig-bids", label: "Gig Bids" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#faq", label: "FAQ" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line/80 bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
        <Link href="/" className="flex items-center gap-2 font-serif text-xl tracking-tight">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-ink text-sm text-paper">P</span>
          {brand.name}
        </Link>
        <nav className="hidden items-center gap-6 text-sm text-ink-soft md:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-ink">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/login" className="btn btn-line hidden sm:inline-flex">
            Sign in
          </Link>
          <Link href="/workspace" className="btn btn-primary">
            Open workspace
          </Link>
        </div>
      </div>
      <nav className="flex gap-4 overflow-x-auto px-5 pb-3 text-sm text-ink-soft md:hidden">
        {links.map((link) => (
          <Link key={link.href} href={link.href}>
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-ink-soft sm:flex-row sm:items-center sm:justify-between">
        <p>
          {brand.name}. Built for {brand.owner}&apos;s outreach, and for anyone who sells the same way.
        </p>
        <div className="flex gap-4">
          <Link href="/gig-bids" className="hover:text-ink">
            Gig Bids
          </Link>
          <Link href="/privacy" className="hover:text-ink">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-ink">
            Terms
          </Link>
          <Link href="/#pricing" className="hover:text-ink">
            Pricing
          </Link>
        </div>
      </div>
    </footer>
  );
}

export function MarketingShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </>
  );
}
