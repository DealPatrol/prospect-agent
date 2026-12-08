"use client";

import Link from "next/link";
import { useState } from "react";

import { IMPORT_LIMIT } from "@/lib/constants";
import { parseProspectInput } from "@/lib/csv";
import type { DraftProspect } from "@/lib/types";

import { useWorkspace } from "./workspace-provider";

const sampleSheet = `name,title,company,website,linkedin,location
Mara Ellison,Owner,Ellison Roofing,https://example.com,https://www.linkedin.com/in/mara-ellison,Huntsville AL
Jordan Hale,Office Manager,Hale and Birch,https://example.org,,Decatur AL
https://www.linkedin.com/in/sam-patel-8a1`;

export function ProspectsView() {
  const { prospects, addProspects, enrichProspect, writeMessagesFor } = useWorkspace();
  const [text, setText] = useState("");
  const [progress, setProgress] = useState("");
  const [localError, setLocalError] = useState("");
  const [manual, setManual] = useState<DraftProspect>({
    name: "",
    title: "",
    company: "",
    website: "",
    linkedinUrl: "",
    location: "",
    email: "",
    source: "manual",
  });

  async function runImport(drafts: DraftProspect[]) {
    setLocalError("");
    const slice = drafts.slice(0, IMPORT_LIMIT);
    if (!slice.length) {
      setLocalError("Nothing to import. Paste a CSV, website, or LinkedIn profile URL.");
      return;
    }
    if (drafts.length > IMPORT_LIMIT) {
      setLocalError(`Imported the first ${IMPORT_LIMIT}. Add the rest in another pass.`);
    }
    setProgress(`Saving ${slice.length}…`);
    const created = await addProspects(slice);
    for (let index = 0; index < created.length; index += 1) {
      setProgress(`Reading public pages ${index + 1} of ${created.length}…`);
      await enrichProspect(created[index].id);
      setProgress(`Writing messages ${index + 1} of ${created.length}…`);
      await writeMessagesFor(created[index].id);
    }
    setProgress("");
    setText("");
  }

  return (
    <div className="grid gap-6">
      <div>
        <p className="eyebrow">Prospects</p>
        <h1 className="display mt-2 text-4xl">Find people to write</h1>
        <p className="mt-2 max-w-2xl text-ink-soft">
          Paste a CSV, upload a file, or paste LinkedIn profile URLs and public company websites. Company
          sites are fetched. LinkedIn URLs are saved and never requested.
        </p>
      </div>

      <section className="card grid gap-3 p-5">
        <label className="grid gap-1 text-sm font-semibold" htmlFor="import-box">
          Paste a list
          <textarea
            id="import-box"
            className="field min-h-36 font-mono text-sm font-normal"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={"name,title,company,website,linkedin\nhttps://example.com\nhttps://www.linkedin.com/in/jane-doe"}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-clay" onClick={() => runImport(parseProspectInput(text))} disabled={Boolean(progress)}>
            Import and write
          </button>
          <button type="button" className="btn btn-line" onClick={() => setText(sampleSheet)}>
            Load a sample sheet
          </button>
          <label className="btn btn-line cursor-pointer">
            Upload CSV
            <input
              type="file"
              accept=".csv,text/csv,text/plain"
              className="sr-only"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const contents = await file.text();
                setText(contents);
                await runImport(parseProspectInput(contents));
                event.target.value = "";
              }}
            />
          </label>
        </div>
        {progress ? <p className="text-sm text-pine">{progress}</p> : null}
        {localError ? <p className="text-sm text-clay-deep">{localError}</p> : null}
      </section>

      <details className="card p-5">
        <summary className="cursor-pointer font-semibold">Add one person</summary>
        <form
          className="mt-4 grid gap-3 sm:grid-cols-2"
          onSubmit={async (event) => {
            event.preventDefault();
            await runImport([manual]);
            setManual({
              name: "",
              title: "",
              company: "",
              website: "",
              linkedinUrl: "",
              location: "",
              email: "",
              source: "manual",
            });
          }}
        >
          {(
            [
              ["name", "Name"],
              ["title", "Title"],
              ["company", "Company"],
              ["website", "Company website"],
              ["linkedinUrl", "LinkedIn profile URL"],
              ["location", "Location"],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="grid gap-1 text-sm font-semibold">
              {label}
              <input
                className="field font-normal"
                value={manual[key]}
                onChange={(event) => setManual({ ...manual, [key]: event.target.value })}
              />
            </label>
          ))}
          <button className="btn btn-primary sm:col-span-2 w-fit" type="submit" disabled={Boolean(progress)}>
            Add and write
          </button>
        </form>
      </details>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-ink-soft">
            <tr>
              <th className="py-2 font-semibold">Prospect</th>
              <th className="py-2 font-semibold">Company</th>
              <th className="py-2 font-semibold">Stage</th>
              <th className="py-2 font-semibold">Draft</th>
            </tr>
          </thead>
          <tbody>
            {prospects.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6 text-ink-soft">
                  The desk is empty.
                </td>
              </tr>
            ) : (
              prospects.map((prospect) => (
                <tr key={prospect.id} className="border-t border-line">
                  <td className="py-3">
                    <Link href={`/workspace/prospects/${prospect.id}`} className="font-semibold hover:underline">
                      {prospect.name || "Unnamed"}
                    </Link>
                    <div className="text-ink-soft">{prospect.title}</div>
                  </td>
                  <td className="py-3">{prospect.company || "—"}</td>
                  <td className="py-3 capitalize">{prospect.stage.replaceAll("_", " ")}</td>
                  <td className="py-3">{prospect.messages ? prospect.messages.method : "Waiting"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
