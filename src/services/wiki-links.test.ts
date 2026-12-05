import { describe, expect, it } from "vitest";
import { extractWikiLinks } from "./wiki-links";

describe("extractWikiLinks", () => {
  it("finds links, trims and de-duplicates case-insensitively", () => {
    expect(extractWikiLinks("See [[Weekly review]] and [[ weekly Review ]] plus [[Gift list]].")).toEqual([
      "Weekly review",
      "Gift list",
    ]);
  });
  it("handles escaped brackets from the editor", () => {
    expect(extractWikiLinks("Pull from \\[\\[Q4 memo\\]\\]")).toEqual(["Q4 memo"]);
  });
  it("ignores empty, multi-line and ordinary links", () => {
    expect(extractWikiLinks("[[]] [a](b) [[one\ntwo]] [single]")).toEqual([]);
  });
});
