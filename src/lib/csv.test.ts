import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseProspectInput, parseTable } from "./csv";
import { nameFromLinkedInUrl } from "./linkedin";

describe("parseTable", () => {
  it("keeps commas inside quotes", () => {
    const rows = parseTable('name,company\n"Doe, Jane","Acme, Inc"\n');
    assert.deepEqual(rows, [
      ["name", "company"],
      ["Doe, Jane", "Acme, Inc"],
    ]);
  });
});

describe("parseProspectInput", () => {
  it("maps a header row", () => {
    const rows = parseProspectInput(
      "name,title,company,website,linkedin,location\nMara Ellison,Owner,Ellison Roofing,https://example.com,https://www.linkedin.com/in/mara-ellison,Huntsville",
    );
    assert.equal(rows.length, 1);
    assert.equal(rows[0].name, "Mara Ellison");
    assert.equal(rows[0].title, "Owner");
    assert.equal(rows[0].company, "Ellison Roofing");
    assert.equal(rows[0].website, "https://example.com/");
    assert.equal(rows[0].linkedinUrl, "https://www.linkedin.com/in/mara-ellison");
    assert.equal(rows[0].location, "Huntsville");
    assert.equal(rows[0].source, "csv");
  });

  it("reads a bare LinkedIn URL without fetching it", () => {
    const rows = parseProspectInput("https://www.linkedin.com/in/sam-patel-8a1\n");
    assert.equal(rows.length, 1);
    assert.equal(rows[0].source, "linkedin_url");
    assert.equal(rows[0].name, "Sam Patel");
    assert.equal(rows[0].website, "");
  });

  it("treats a URL sitting in the name column as a profile link", () => {
    const rows = parseProspectInput(
      "name,title,company,website,linkedin,location\nhttps://www.linkedin.com/in/sam-patel-8a1,,,,,",
    );
    assert.equal(rows[0].name, "Sam Patel");
    assert.match(rows[0].linkedinUrl, /sam-patel/);
  });

  it("reads a company website pasted on its own", () => {
    const rows = parseProspectInput("example.com\n");
    assert.equal(rows[0].website, "https://example.com/");
    assert.equal(rows[0].source, "website");
  });
});

describe("nameFromLinkedInUrl", () => {
  it("drops numeric slug noise", () => {
    assert.equal(nameFromLinkedInUrl("https://www.linkedin.com/in/alex-morgan-12345"), "Alex Morgan");
  });
});
