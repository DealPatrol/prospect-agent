import {
  canonicalLinkedInUrl,
  isLinkedInUrl,
  nameFromLinkedInUrl,
  normalizeUrlCandidate,
} from "./linkedin";
import type { DraftProspect, ProspectSource } from "./types";

const HEADER_ALIASES: Record<string, keyof DraftProspect | "firstName" | "lastName"> = {
  name: "name",
  "full name": "name",
  fullname: "name",
  "first name": "firstName",
  firstname: "firstName",
  first: "firstName",
  "last name": "lastName",
  lastname: "lastName",
  last: "lastName",
  title: "title",
  "job title": "title",
  position: "title",
  role: "title",
  company: "company",
  "company name": "company",
  organization: "company",
  organisation: "company",
  website: "website",
  url: "website",
  domain: "website",
  "company website": "website",
  "web site": "website",
  linkedin: "linkedinUrl",
  "linkedin url": "linkedinUrl",
  "linkedin profile": "linkedinUrl",
  "profile url": "linkedinUrl",
  location: "location",
  city: "location",
  email: "email",
  "email address": "email",
};

function detectDelimiter(text: string): "," | "\t" {
  const line = text.split(/\r?\n/, 1)[0] ?? "";
  const commas = (line.match(/,/g) || []).length;
  const tabs = (line.match(/\t/g) || []).length;
  return tabs > commas ? "\t" : ",";
}

export function parseTable(text: string, delimiter = detectDelimiter(text)): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const source = text.replace(/^\uFEFF/, "");

  for (let i = 0; i < source.length; i += 1) {
    const char = source[i];
    if (quoted) {
      if (char === '"') {
        if (source[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        cell += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === delimiter) {
      row.push(cell.trim());
      cell = "";
    } else if (char === "\n") {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = "";
    } else if (char !== "\r") {
      cell += char;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }

  return rows.filter((entry) => entry.some((value) => value.length > 0));
}

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function looksLikeUrl(value: string): boolean {
  const candidate = normalizeUrlCandidate(value);
  try {
    const url = new URL(candidate);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function emptyDraft(source: ProspectSource): DraftProspect {
  return {
    name: "",
    title: "",
    company: "",
    website: "",
    linkedinUrl: "",
    location: "",
    email: "",
    source,
  };
}

function applyUrl(draft: DraftProspect, value: string) {
  const normalized = normalizeUrlCandidate(value);
  if (isLinkedInUrl(normalized)) {
    draft.linkedinUrl = canonicalLinkedInUrl(normalized);
    if (!draft.name) draft.name = nameFromLinkedInUrl(normalized);
    return;
  }
  try {
    const url = new URL(normalized);
    if (url.protocol === "http:" || url.protocol === "https:") {
      draft.website = url.toString();
    }
  } catch {
    /* ignore cells that are not urls */
  }
}

function sourceFor(draft: DraftProspect, fallback: ProspectSource): ProspectSource {
  if (fallback === "csv") return "csv";
  if (draft.linkedinUrl && !draft.website) return "linkedin_url";
  if (draft.website && !draft.linkedinUrl) return "website";
  return fallback;
}

function guessRow(cells: string[], fallback: ProspectSource): DraftProspect | null {
  const draft = emptyDraft(fallback);
  const notes: string[] = [];
  for (const cell of cells) {
    if (!cell) continue;
    if (isEmail(cell)) {
      draft.email = cell;
    } else if (looksLikeUrl(cell) || isLinkedInUrl(cell)) {
      applyUrl(draft, cell);
    } else {
      notes.push(cell);
    }
  }
  if (!draft.name && notes[0]) draft.name = notes.shift() ?? "";
  if (!draft.company && notes[0]) draft.company = notes.shift() ?? "";
  if (!draft.title && notes[0]) draft.title = notes.shift() ?? "";
  if (!draft.location && notes[0]) draft.location = notes.shift() ?? "";
  draft.source = sourceFor(draft, fallback);
  if (!draft.name && !draft.company && !draft.website && !draft.linkedinUrl && !draft.email) {
    return null;
  }
  return draft;
}

function headerIndex(row: string[]): Map<string, number> | null {
  const map = new Map<string, number>();
  let matches = 0;
  row.forEach((cell, index) => {
    const key = HEADER_ALIASES[cell.trim().toLowerCase()];
    if (key) {
      map.set(key, index);
      matches += 1;
    }
  });
  return matches > 0 ? map : null;
}

export function parseProspectInput(text: string): DraftProspect[] {
  const rows = parseTable(text);
  if (!rows.length) return [];
  const headers = headerIndex(rows[0]);
  if (!headers) {
    return rows
      .map((row) => guessRow(row, "manual"))
      .filter((row): row is DraftProspect => row !== null)
      .map((row) => ({ ...row, source: sourceFor(row, row.source) }));
  }

  const body = rows.slice(1);
  return body
    .map((row) => {
      const draft = emptyDraft("csv");
      const read = (key: string) => {
        const index = headers.get(key);
        return index === undefined ? "" : (row[index] ?? "").trim();
      };
      const explicitName = read("name");
      const combined = [read("firstName"), read("lastName")].filter(Boolean).join(" ");
      draft.name = explicitName || combined;
      draft.title = read("title");
      draft.company = read("company");
      draft.location = read("location");
      draft.email = read("email");
      const website = read("website");
      const linkedin = read("linkedinUrl");
      if (website) applyUrl(draft, website);
      if (linkedin) applyUrl(draft, linkedin);
      if (looksLikeUrl(draft.name) || isLinkedInUrl(draft.name)) {
        applyUrl(draft, draft.name);
        draft.name = "";
      }
      if (!draft.name && draft.linkedinUrl) draft.name = nameFromLinkedInUrl(draft.linkedinUrl);
      draft.source = "csv";
      if (!draft.name && !draft.company && !draft.website && !draft.linkedinUrl && !draft.email) {
        return null;
      }
      return draft;
    })
    .filter((row): row is DraftProspect => row !== null);
}
