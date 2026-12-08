import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { CONNECTION_NOTE_MAX } from "./constants";
import { draftMessages, draftReply, isRefusal } from "./messages-template";
import { emptySettings } from "./prospects";
import type { Prospect } from "./types";

function prospect(overrides: Partial<Prospect> = {}): Prospect {
  return {
    id: "p1",
    name: "Mara Ellison",
    title: "Owner",
    company: "Ellison Roofing",
    website: "https://example.com",
    linkedinUrl: "https://www.linkedin.com/in/mara-ellison",
    location: "Huntsville",
    email: "",
    source: "csv",
    stage: "new",
    enrichment: {
      businessName: "Ellison Roofing",
      whatTheyDo: "Residential roofing in North Alabama",
      location: "Huntsville, Alabama",
      signals: ["Mentions emergency service"],
      sourceUrl: "https://example.com",
      method: "page",
      note: "",
      fetchedAt: "2026-12-08T00:00:00.000Z",
    },
    messages: null,
    lastReply: "",
    suggestedReply: "",
    createdAt: "2026-12-08T00:00:00.000Z",
    updatedAt: "2026-12-08T00:00:00.000Z",
    ...overrides,
  };
}

describe("draftMessages", () => {
  it("keeps the connection note within 300 characters", () => {
    const settings = {
      ...emptySettings(),
      offer: "A".repeat(2000),
      industry: "Home services ".repeat(20),
      title: "Owner",
      senderName: "Cole",
      bookingUrl: "https://cal.com/cole/intro",
    };
    const copy = draftMessages(prospect(), settings);
    assert.ok(copy.connectionNote.length <= CONNECTION_NOTE_MAX);
    assert.ok(copy.connectionNote.length > 20);
    assert.equal(copy.connectionNote.includes("https://"), false);
    assert.match(copy.firstMessage, /cal\.com/);
    assert.match(copy.followUp2, /cal\.com/);
  });
});

describe("draftReply", () => {
  it("does not push a booking link after a refusal", () => {
    assert.equal(isRefusal("No thanks, not interested"), true);
    const reply = draftReply(
      prospect(),
      "No thanks, not interested",
      { ...emptySettings(), bookingUrl: "https://calendly.com/cole/15" },
    );
    assert.equal(reply.includes("calendly.com"), false);
    assert.match(reply, /won't follow up/i);
  });
});
