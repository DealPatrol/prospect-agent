"use client";

import { useState } from "react";

import { bookingKind } from "@/lib/booking";
import type { Settings } from "@/lib/types";

import { useWorkspace } from "./workspace-provider";

export function SettingsForm() {
  const { settings, saveSettings } = useWorkspace();
  const [form, setForm] = useState<Settings>(settings);
  const [saved, setSaved] = useState(false);
  const [localError, setLocalError] = useState("");
  const kind = bookingKind(form.bookingUrl);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (kind === "invalid") {
      setLocalError("Use an https link, preferably Calendly or Cal.com.");
      return;
    }
    setLocalError("");
    await saveSettings(form);
    setSaved(true);
  }

  return (
    <form onSubmit={onSubmit} className="grid max-w-2xl gap-5">
      <div>
        <p className="eyebrow">Booking</p>
        <h1 className="display mt-2 text-4xl">Where the call goes</h1>
        <p className="mt-2 text-ink-soft">
          Calendly and Cal.com links are inserted in the first message, the last follow-up, and suggested
          replies. You still send them.
        </p>
      </div>
      <label className="grid gap-1 text-sm font-semibold">
        Booking link
        <input
          className="field font-normal"
          inputMode="url"
          placeholder="https://cal.com/you/intro"
          value={form.bookingUrl}
          onChange={(event) => {
            setSaved(false);
            setForm({ ...form, bookingUrl: event.target.value });
          }}
        />
      </label>
      {kind === "calendly" ? <p className="text-sm text-pine">Recognized as Calendly.</p> : null}
      {kind === "cal.com" ? <p className="text-sm text-pine">Recognized as Cal.com.</p> : null}
      {kind === "other" ? (
        <p className="text-sm text-ink-soft">
          This is not Calendly or Cal.com. It will still be inserted because it is a valid https link.
        </p>
      ) : null}
      {localError ? <p className="text-sm text-clay-deep">{localError}</p> : null}
      <label className="grid gap-1 text-sm font-semibold">
        Name on the messages
        <input
          className="field font-normal"
          value={form.senderName}
          onChange={(event) => {
            setSaved(false);
            setForm({ ...form, senderName: event.target.value });
          }}
        />
      </label>
      <div className="flex items-center gap-3">
        <button className="btn btn-clay" type="submit">
          Save booking link
        </button>
        {saved ? <p className="text-sm text-pine">Saved.</p> : null}
      </div>
    </form>
  );
}

export function SettingsScreen() {
  return <SettingsForm />;
}
