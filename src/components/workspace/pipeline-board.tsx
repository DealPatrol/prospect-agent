"use client";

import Link from "next/link";

import { STAGE_META } from "@/lib/constants";
import type { Stage } from "@/lib/types";

import { useWorkspace } from "./workspace-provider";

export function PipelineBoard() {
  const { prospects, updateProspect } = useWorkspace();

  function onDrop(stage: Stage, event: React.DragEvent) {
    event.preventDefault();
    const id = event.dataTransfer.getData("text/plain");
    if (id) void updateProspect(id, { stage });
  }

  return (
    <div className="grid gap-5">
      <div>
        <p className="eyebrow">Pipeline</p>
        <h1 className="display mt-2 text-4xl">Where each conversation sits</h1>
        <p className="mt-2 text-ink-soft">Drag a card, or change the stage from the menu on the card.</p>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-4">
        {STAGE_META.map((stage) => {
          const cards = prospects.filter((prospect) => prospect.stage === stage.id);
          return (
            <section
              key={stage.id}
              className="card flex w-72 shrink-0 flex-col gap-3 p-3"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => onDrop(stage.id, event)}
            >
              <header>
                <h2 className="font-semibold">{stage.label}</h2>
                <p className="text-xs text-ink-soft">
                  {stage.hint} · {cards.length}
                </p>
              </header>
              {cards.map((prospect) => (
                <article
                  key={prospect.id}
                  draggable
                  onDragStart={(event) => event.dataTransfer.setData("text/plain", prospect.id)}
                  className="cursor-grab overflow-hidden rounded-2xl border border-line bg-paper p-3"
                >
                  <Link href={`/workspace/prospects/${prospect.id}`} className="block truncate font-semibold hover:underline">
                    {prospect.name || "Unnamed"}
                  </Link>
                  <p className="text-sm text-ink-soft">{prospect.company || "No company"}</p>
                  <label className="mt-2 grid gap-1 text-xs font-semibold">
                    Move
                    <select
                      className="field py-1 text-sm font-normal"
                      value={prospect.stage}
                      onChange={(event) => updateProspect(prospect.id, { stage: event.target.value as Stage })}
                    >
                      {STAGE_META.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </article>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}
