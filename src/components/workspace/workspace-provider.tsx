"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { STORAGE_KEY } from "@/lib/constants";
import { createProspect, emptySettings, sanitizeProspect, sanitizeSettings } from "@/lib/prospects";
import type { AppStatus, DraftProspect, Enrichment, OutreachMessages, Prospect, Settings } from "@/lib/types";

type WorkspaceValue = {
  ready: boolean;
  status: AppStatus | null;
  settings: Settings;
  prospects: Prospect[];
  error: string | null;
  clearError: () => void;
  saveSettings: (next: Settings) => Promise<void>;
  addProspects: (drafts: DraftProspect[]) => Promise<Prospect[]>;
  updateProspect: (id: string, patch: Partial<Prospect>) => Promise<Prospect | null>;
  updateMessage: (id: string, key: keyof OutreachMessages, value: string) => Promise<Prospect | null>;
  removeProspect: (id: string) => Promise<void>;
  enrichProspect: (id: string) => Promise<Prospect | null>;
  writeMessagesFor: (id: string) => Promise<Prospect | null>;
  suggestReplyFor: (id: string, reply: string) => Promise<{ prospect: Prospect | null; notice: string }>;
};

const WorkspaceContext = createContext<WorkspaceValue | null>(null);

function loadLocal(): { settings: Settings; prospects: Prospect[] } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { settings: emptySettings(), prospects: [] };
    const parsed = JSON.parse(raw) as { settings?: unknown; prospects?: unknown };
    const prospects = Array.isArray(parsed.prospects)
      ? parsed.prospects
          .map((item) => sanitizeProspect(item))
          .filter((item): item is Prospect => item !== null)
      : [];
    return { settings: sanitizeSettings(parsed.settings), prospects };
  } catch {
    return { settings: emptySettings(), prospects: [] };
  }
}

function persistLocal(settings: Settings, prospects: Prospect[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, settings, prospects }));
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<AppStatus | null>(null);
  const [settings, setSettings] = useState<Settings>(emptySettings());
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [error, setError] = useState<string | null>(null);
  const settingsRef = useRef(settings);
  const prospectsRef = useRef(prospects);
  const persistenceRef = useRef<AppStatus["persistence"]>("local");

  const remember = useCallback((nextSettings: Settings, nextProspects: Prospect[]) => {
    settingsRef.current = nextSettings;
    prospectsRef.current = nextProspects;
    setSettings(nextSettings);
    setProspects(nextProspects);
    if (persistenceRef.current === "local") persistLocal(nextSettings, nextProspects);
  }, []);

  useEffect(() => {
    let cancel = false;
    (async () => {
      try {
        const response = await fetch("/api/status");
        const next = (await response.json()) as AppStatus;
        if (cancel) return;
        persistenceRef.current = next.persistence;
        setStatus(next);
        if (next.persistence === "local") {
          const local = loadLocal();
          settingsRef.current = local.settings;
          prospectsRef.current = local.prospects;
          setSettings(local.settings);
          setProspects(local.prospects);
          setReady(true);
          return;
        }
        if (!next.user) {
          window.location.replace("/login");
          return;
        }
        const [workspaceRes, prospectRes] = await Promise.all([
          fetch("/api/workspace"),
          fetch("/api/prospects"),
        ]);
        if (workspaceRes.status === 401 || prospectRes.status === 401) {
          window.location.replace("/login");
          return;
        }
        if (!workspaceRes.ok || !prospectRes.ok) throw new Error("Could not load the workspace.");
        const workspace = (await workspaceRes.json()) as { settings: Settings };
        const listed = (await prospectRes.json()) as { prospects: Prospect[] };
        if (cancel) return;
        const loadedSettings = sanitizeSettings(workspace.settings);
        const loadedProspects = listed.prospects ?? [];
        settingsRef.current = loadedSettings;
        prospectsRef.current = loadedProspects;
        setSettings(loadedSettings);
        setProspects(loadedProspects);
        setReady(true);
      } catch (caught) {
        if (cancel) return;
        setError(caught instanceof Error ? caught.message : "Could not load the workspace.");
        setReady(true);
      }
    })();
    return () => {
      cancel = true;
    };
  }, []);

  const saveSettings = useCallback(
    async (next: Settings) => {
      const clean = sanitizeSettings(next);
      remember(clean, prospectsRef.current);
      if (persistenceRef.current === "local") return;
      const response = await fetch("/api/workspace", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ settings: clean }),
      });
      const data = (await response.json()) as { settings?: Settings; error?: string };
      if (!response.ok || !data.settings) {
        setError(data.error || "Could not save settings.");
        return;
      }
      remember(sanitizeSettings(data.settings), prospectsRef.current);
    },
    [remember],
  );

  const updateProspect = useCallback(
    async (id: string, patch: Partial<Prospect>) => {
      const current = prospectsRef.current.find((item) => item.id === id);
      if (!current) return null;
      const optimistic = { ...current, ...patch, updatedAt: new Date().toISOString() };
      remember(
        settingsRef.current,
        prospectsRef.current.map((item) => (item.id === id ? optimistic : item)),
      );
      if (persistenceRef.current === "local") return optimistic;
      const response = await fetch(`/api/prospects/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = (await response.json()) as { prospect?: Prospect; error?: string };
      if (!response.ok || !data.prospect) {
        setError(data.error || "Could not save that prospect.");
        return optimistic;
      }
      remember(
        settingsRef.current,
        prospectsRef.current.map((item) => (item.id === id ? data.prospect! : item)),
      );
      return data.prospect;
    },
    [remember],
  );

  const addProspects = useCallback(
    async (drafts: DraftProspect[]) => {
      const created = drafts.map((draft) => createProspect(draft));
      if (persistenceRef.current === "local") {
        remember(settingsRef.current, [...created, ...prospectsRef.current]);
        return created;
      }
      const response = await fetch("/api/prospects", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ prospects: created }),
      });
      const data = (await response.json()) as { prospects?: Prospect[]; error?: string };
      if (!response.ok || !data.prospects) {
        setError(data.error || "Could not save prospects.");
        return [];
      }
      remember(settingsRef.current, [...data.prospects, ...prospectsRef.current]);
      return data.prospects;
    },
    [remember],
  );

  const updateMessage = useCallback(
    async (id: string, key: keyof OutreachMessages, value: string) => {
      const current = prospectsRef.current.find((item) => item.id === id);
      if (!current?.messages) return null;
      return updateProspect(id, { messages: { ...current.messages, [key]: value } });
    },
    [updateProspect],
  );

  const removeProspect = useCallback(
    async (id: string) => {
      remember(
        settingsRef.current,
        prospectsRef.current.filter((item) => item.id !== id),
      );
      if (persistenceRef.current === "local") return;
      const response = await fetch(`/api/prospects/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        setError(data.error || "Could not delete that prospect.");
      }
    },
    [remember],
  );

  const enrichProspect = useCallback(
    async (id: string) => {
      const prospect = prospectsRef.current.find((item) => item.id === id);
      if (!prospect) return null;
      const response = await fetch("/api/enrich", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ prospect }),
      });
      const data = (await response.json()) as {
        enrichment?: Enrichment;
        guessedName?: string;
        error?: string;
      };
      if (!response.ok || !data.enrichment) {
        setError(data.error || "Could not read that page.");
        return prospect;
      }
      return updateProspect(id, {
        enrichment: data.enrichment,
        name: prospect.name || data.guessedName || "",
        company: prospect.company || data.enrichment.businessName || "",
        location: prospect.location || data.enrichment.location || "",
      });
    },
    [updateProspect],
  );

  const writeMessagesFor = useCallback(
    async (id: string) => {
      const prospect = prospectsRef.current.find((item) => item.id === id);
      if (!prospect) return null;
      const response = await fetch("/api/messages", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ prospect, settings: settingsRef.current }),
      });
      const data = (await response.json()) as { messages?: OutreachMessages; error?: string };
      if (!response.ok || !data.messages) {
        setError(data.error || "Could not write messages.");
        return prospect;
      }
      return updateProspect(id, { messages: data.messages });
    },
    [updateProspect],
  );

  const suggestReplyFor = useCallback(
    async (id: string, reply: string) => {
      const prospect = prospectsRef.current.find((item) => item.id === id);
      if (!prospect) return { prospect: null, notice: "" };
      const response = await fetch("/api/reply", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ prospect, settings: settingsRef.current, reply }),
      });
      const data = (await response.json()) as {
        suggestedReply?: string;
        notice?: string;
        error?: string;
      };
      if (!response.ok || !data.suggestedReply) {
        setError(data.error || "Could not suggest a reply.");
        return { prospect, notice: "" };
      }
      const saved = await updateProspect(id, { lastReply: reply, suggestedReply: data.suggestedReply });
      return { prospect: saved, notice: data.notice || "" };
    },
    [updateProspect],
  );

  const value = useMemo<WorkspaceValue>(
    () => ({
      ready,
      status,
      settings,
      prospects,
      error,
      clearError: () => setError(null),
      saveSettings,
      addProspects,
      updateProspect,
      updateMessage,
      removeProspect,
      enrichProspect,
      writeMessagesFor,
      suggestReplyFor,
    }),
    [
      ready,
      status,
      settings,
      prospects,
      error,
      saveSettings,
      addProspects,
      updateProspect,
      updateMessage,
      removeProspect,
      enrichProspect,
      writeMessagesFor,
      suggestReplyFor,
    ],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return value;
}
