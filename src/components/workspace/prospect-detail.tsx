"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { insertBookingLink } from "@/lib/booking";
import { CONNECTION_NOTE_MAX, STAGE_META } from "@/lib/constants";
import type { Stage } from "@/lib/types";

import { useWorkspace } from "./workspace-provider";

function MessageCard({
  label,
  initial,
  max,
  bookingUrl,
  onSave,
  onNotice,
}: {
  label: string;
  initial: string;
  max?: number;
  bookingUrl: string;
  onSave: (value: string) => Promise<void>;
  onNotice: (value: string) => void;
}) {
  const [value, setValue] = useState(initial);

  return (
    <article className="card p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">{label}</h2>
        {max ? (
          <span className={value.length > max ? "text-clay" : "text-xs text-ink-soft"}>
            {value.length}/{max}
          </span>
        ) : null}
      </div>
      <textarea
        className="field mt-2 min-h-28 font-normal"
        value={value}
        maxLength={max}
        onChange={(event) => setValue(max ? event.target.value.slice(0, max) : event.target.value)}
        onBlur={() => {
          if (value !== initial) void onSave(value);
        }}
      />
      <div className="mt-3 flex flex-wrap gap-2">
        <CopyButton value={value} label="Copy" />
        <button
          type="button"
          className="btn btn-line"
          onClick={() => {
            if (!bookingUrl) {
              onNotice("Add a booking link in settings first.");
              return;
            }
            const next = insertBookingLink(value, bookingUrl, max);
            if (next === value && max) {
              onNotice("The booking link does not fit in the 300-character note. It belongs in the first message.");
              return;
            }
            setValue(next);
            void onSave(next);
          }}
        >
          Insert booking link
        </button>
      </div>
    </article>
  );
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn btn-primary"
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? "Copied" : label}
    </button>
  );
}

export function ProspectDetail({ id }: { id: string }) {
  const {
    prospects,
    settings,
    updateProspect,
    updateMessage,
    removeProspect,
    enrichProspect,
    writeMessagesFor,
    suggestReplyFor,
  } = useWorkspace();
  const prospect = prospects.find((item) => item.id === id);
  const [reply, setReply] = useState(prospect?.lastReply ?? "");
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const router = useRouter();

  if (!prospect) {
    return (
      <div>
        <p>That prospect is not on this desk.</p>
        <Link href="/workspace/prospects" className="btn btn-line mt-4">
          Back to prospects
        </Link>
      </div>
    );
  }

  const messages: { key: "connectionNote" | "firstMessage" | "followUp1" | "followUp2"; label: string; max?: number }[] =
    [
      { key: "connectionNote", label: "Connection note", max: CONNECTION_NOTE_MAX },
      { key: "firstMessage", label: "First message" },
      { key: "followUp1", label: "Follow-up 1" },
      { key: "followUp2", label: "Follow-up 2" },
    ];

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/workspace/prospects" className="text-sm text-ink-soft hover:text-ink">
            Prospects
          </Link>
          <h1 className="display mt-2 text-4xl">{prospect.name || "Unnamed prospect"}</h1>
          <p className="text-ink-soft">
            {[prospect.title, prospect.company, prospect.location].filter(Boolean).join(" · ") || "No company yet"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {prospect.linkedinUrl ? (
            <a className="btn btn-line" href={prospect.linkedinUrl} target="_blank" rel="noreferrer noopener">
              Open profile
            </a>
          ) : null}
          <button
            type="button"
            className="btn btn-pine"
            onClick={() => updateProspect(prospect.id, { stage: "contacted" })}
          >
            Mark sent
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
        <section className="card grid h-fit content-start gap-3 self-start p-5">
          <h2 className="font-serif text-2xl">Public page</h2>
          <label className="grid gap-1 text-sm font-semibold">
            Stage
            <select
              className="field font-normal"
              value={prospect.stage}
              onChange={(event) => updateProspect(prospect.id, { stage: event.target.value as Stage })}
            >
              {STAGE_META.map((stage) => (
                <option key={stage.id} value={stage.id}>
                  {stage.label}
                </option>
              ))}
            </select>
          </label>
          {prospect.enrichment ? (
            <>
              <p className="text-sm text-ink-soft">Read as {prospect.enrichment.method.replaceAll("_", " ")}</p>
              <p className="font-semibold">{prospect.enrichment.businessName || prospect.company || "Unknown business"}</p>
              <p className="text-sm leading-6">{prospect.enrichment.whatTheyDo || "No description on the page."}</p>
              <p className="text-sm">{prospect.enrichment.location || "No location on the page."}</p>
              <ul className="flex flex-wrap gap-2">
                {prospect.enrichment.signals.map((signal) => (
                  <li key={signal} className="rounded-full bg-paper-deep px-3 py-1 text-xs">
                    {signal}
                  </li>
                ))}
              </ul>
              {prospect.enrichment.note ? <p className="text-sm text-brass">{prospect.enrichment.note}</p> : null}
            </>
          ) : (
            <p className="text-sm text-ink-soft">Not enriched yet.</p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn btn-line"
              onClick={async () => {
                setBusy("Reading the public page…");
                await enrichProspect(prospect.id);
                setBusy("");
              }}
            >
              Enrich again
            </button>
            <button
              type="button"
              className="btn btn-clay"
              onClick={async () => {
                setBusy("Writing messages…");
                const updated = await writeMessagesFor(prospect.id);
                setNotice(updated?.messages?.notice || "");
                setBusy("");
              }}
            >
              Write messages
            </button>
          </div>
          {busy ? <p className="text-sm text-pine">{busy}</p> : null}
          {prospect.website ? (
            <a className="text-sm underline" href={prospect.website} target="_blank" rel="noreferrer noopener">
              {prospect.website}
            </a>
          ) : null}
        </section>

        <section className="grid gap-3">
          {prospect.messages?.notice || notice ? (
            <p className="rounded-2xl bg-warn-soft px-4 py-3 text-sm leading-6 text-brass">
              {prospect.messages?.notice || notice}
            </p>
          ) : null}
          {messages.map((message) => (
            <MessageCard
              key={`${message.key}-${prospect.messages?.generatedAt ?? "empty"}`}
              label={message.label}
              max={message.max}
              initial={prospect.messages?.[message.key] ?? ""}
              bookingUrl={settings.bookingUrl}
              onNotice={setNotice}
              onSave={async (value) => {
                await updateMessage(prospect.id, message.key, value);
              }}
            />
          ))}
        </section>
      </div>

      <section className="card grid gap-3 p-5">
        <h2 className="font-serif text-2xl">Reply helper</h2>
        <p className="text-sm text-ink-soft">
          Paste what they wrote. You get a suggested response, and you can drop the booking link in if it is
          not already there.
        </p>
        <textarea
          className="field min-h-28"
          value={reply}
          onChange={(event) => setReply(event.target.value)}
          placeholder="Paste their reply"
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-clay"
            onClick={async () => {
              setBusy("Reading their reply…");
              const result = await suggestReplyFor(prospect.id, reply);
              setNotice(result.notice);
              setBusy("");
            }}
          >
            Suggest a response
          </button>
          {prospect.suggestedReply ? <CopyButton value={prospect.suggestedReply} label="Copy response" /> : null}
          {prospect.suggestedReply ? (
            <button
              type="button"
              className="btn btn-line"
              onClick={() => {
                if (!settings.bookingUrl) return;
                void updateProspect(prospect.id, {
                  suggestedReply: insertBookingLink(prospect.suggestedReply, settings.bookingUrl),
                });
              }}
            >
              Insert booking link
            </button>
          ) : null}
        </div>
        {prospect.suggestedReply ? (
          <p className="whitespace-pre-wrap rounded-2xl bg-paper px-4 py-3 text-sm leading-6">{prospect.suggestedReply}</p>
        ) : null}
      </section>

      <button
        type="button"
        className="w-fit text-sm text-clay-deep underline"
        onClick={async () => {
          await removeProspect(prospect.id);
          router.push("/workspace/prospects");
        }}
      >
        Remove this prospect
      </button>
    </div>
  );
}
