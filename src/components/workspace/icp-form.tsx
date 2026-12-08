"use client";

import { useState } from "react";

import { offerPresets } from "@/config/brand";
import type { Settings } from "@/lib/types";

import { useWorkspace } from "./workspace-provider";

export function IcpForm() {
  const { settings, saveSettings } = useWorkspace();
  const [form, setForm] = useState<Settings>(settings);
  const [saved, setSaved] = useState(false);

  function set<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSaved(false);
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    await saveSettings(form);
    setSaved(true);
  }

  return (
    <form onSubmit={onSubmit} className="grid max-w-2xl gap-5">
      <div>
        <p className="eyebrow">ICP</p>
        <h1 className="display mt-2 text-4xl">Who you sell to</h1>
        <p className="mt-2 text-ink-soft">
          These fields are the only facts the drafts are allowed to assume about you. Prospects still come
          from the list and the public page.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {offerPresets.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className="btn btn-line"
            onClick={() => {
              setSaved(false);
              setForm((current) => ({
                ...current,
                ...preset.settings,
                bookingUrl: current.bookingUrl,
              }));
            }}
          >
            Use {preset.label}
          </button>
        ))}
      </div>
      <label className="grid gap-1 text-sm font-semibold">
        Your name on the messages
        <input className="field font-normal" value={form.senderName} onChange={(event) => set("senderName", event.target.value)} />
      </label>
      <label className="grid gap-1 text-sm font-semibold">
        Offer
        <textarea className="field min-h-32 font-normal" value={form.offer} onChange={(event) => set("offer", event.target.value)} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-semibold">
          Industry
          <input className="field font-normal" value={form.industry} onChange={(event) => set("industry", event.target.value)} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Title
          <input className="field font-normal" value={form.title} onChange={(event) => set("title", event.target.value)} placeholder="Owner, managing partner" />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Location
          <input className="field font-normal" value={form.location} onChange={(event) => set("location", event.target.value)} />
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          Company size
          <input className="field font-normal" value={form.companySize} onChange={(event) => set("companySize", event.target.value)} />
        </label>
      </div>
      <div className="flex items-center gap-3">
        <button className="btn btn-clay" type="submit">
          Save ICP
        </button>
        {saved ? <p className="text-sm text-pine">Saved.</p> : null}
      </div>
    </form>
  );
}

export function IcpScreen() {
  return <IcpForm />;
}
