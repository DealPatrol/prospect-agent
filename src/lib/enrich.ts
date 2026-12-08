import { structurePage } from "./ai";
import { businessNameFrom, extractPage, locationFrom, signalsFrom, summaryFrom } from "./html";
import { nameFromLinkedInUrl, isLinkedInUrl } from "./linkedin";
import { fetchPublicPage } from "./ssrf";
import type { Enrichment, Prospect } from "./types";

type EnrichInput = Pick<Prospect, "name" | "company" | "website" | "linkedinUrl" | "location">;

export async function enrichFromPublicWeb(prospect: EnrichInput): Promise<{
  enrichment: Enrichment;
  guessedName: string;
}> {
  const fetchedAt = new Date().toISOString();
  const guessedName =
    prospect.name.trim() || (prospect.linkedinUrl ? nameFromLinkedInUrl(prospect.linkedinUrl) : "");

  if (prospect.website.trim()) {
    const page = await fetchPublicPage(prospect.website);
    if ("skipped" in page) {
      return {
        guessedName,
        enrichment: {
          businessName: prospect.company,
          whatTheyDo: "",
          location: prospect.location,
          signals: [],
          sourceUrl: prospect.website,
          method: "skipped",
          note: page.skipped,
          fetchedAt,
        },
      };
    }

    const extracted = extractPage(page.html);
    const heuristicName = businessNameFrom(extracted) || prospect.company;
    const heuristicWhat = summaryFrom(extracted);
    const heuristicLocation = locationFrom(extracted) || prospect.location;
    const heuristicSignals = signalsFrom(extracted);
    const structured = await structurePage({
      pageText: extracted.text,
      title: extracted.title,
      description: extracted.description,
      fallbackName: heuristicName,
    });

    if (structured) {
      return {
        guessedName,
        enrichment: {
          businessName: structured.businessName || heuristicName,
          whatTheyDo: structured.whatTheyDo || heuristicWhat,
          location: structured.location || heuristicLocation,
          signals: structured.signals.length ? structured.signals : heuristicSignals,
          sourceUrl: page.finalUrl,
          method: "ai",
          note: "",
          fetchedAt,
        },
      };
    }

    return {
      guessedName,
      enrichment: {
        businessName: heuristicName,
        whatTheyDo: heuristicWhat.slice(0, 600),
        location: heuristicLocation,
        signals: heuristicSignals,
        sourceUrl: page.finalUrl,
        method: "page",
        note: "",
        fetchedAt,
      },
    };
  }

  if (prospect.linkedinUrl && isLinkedInUrl(prospect.linkedinUrl)) {
    return {
      guessedName,
      enrichment: {
        businessName: prospect.company,
        whatTheyDo: "",
        location: prospect.location,
        signals: [],
        sourceUrl: prospect.linkedinUrl,
        method: "url_only",
        note: "LinkedIn was not opened or scraped. Any name shown is only a guess from the public profile URL. Add a company website to read a public page, then open this profile yourself when you send.",
        fetchedAt,
      },
    };
  }

  return {
    guessedName,
    enrichment: {
      businessName: prospect.company,
      whatTheyDo: "",
      location: prospect.location,
      signals: [],
      sourceUrl: "",
      method: "skipped",
      note: "Add a public company website to enrich this prospect. LinkedIn profiles are never fetched.",
      fetchedAt,
    },
  };
}
