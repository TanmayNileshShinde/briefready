import { describe, expect, it } from "vitest";
import { findExactQuoteInSource, verifyAndNormalizeAnalysis } from "../src/lib/quoteVerifier";
import { buildDeterministicAnalysis } from "../src/lib/fallbackAnalyzer";
import { formatCleanBriefMarkdown, formatQuestionsMessage } from "../src/lib/briefSessionStore";

describe("BriefReady Quote Verification & Zero-Assumption Pipeline", () => {
  it("matches exact substrings and preserves original casing", () => {
    const source = "Need a Modern website with a Contact Form.";
    expect(findExactQuoteInSource(source, "modern website")).toBe("Modern website");
    expect(findExactQuoteInSource(source, "5-page website")).toBeNull();
  });

  it("downgrades hallucinated Confirmed/Unclear items to Missing", () => {
    const source = "Build a website for my bakery ASAP.";
    const verified = verifyAndNormalizeAnalysis(
      source,
      {
        confirmed: [
          { title: "Bakery website", detail: "Website for bakery", category: "deliverable", sourceQuote: "website for my bakery" },
          { title: "5 pages", detail: "Assumed 5 pages", category: "deliverable", sourceQuote: "5-page website" },
        ],
        unclear: [
          { title: "ASAP timeline", detail: "Urgent", category: "timeline", sourceQuote: "ASAP" },
        ],
        missing: [],
      },
      "gemini"
    );

    expect(verified.confirmed).toHaveLength(1);
    expect(verified.unclear).toHaveLength(1);
    expect(verified.verificationStats.verifiedQuotes).toBe(2);
    expect(verified.verificationStats.downgradedItems).toBe(1);
    expect(verified.missing.some((m) => m.downgradedFrom === "confirmed")).toBe(true);
  });

  it("deterministic fallback flags vague terms and missing decisions with To be confirmed", () => {
    const source = "Need a modern website for my bakery quickly.";
    const raw = buildDeterministicAnalysis(source);
    const verified = verifyAndNormalizeAnalysis(source, raw, "deterministic");

    expect(verified.unclear.length).toBeGreaterThanOrEqual(2);
    expect(verified.missing.length).toBeGreaterThanOrEqual(3);
    expect(verified.draftBrief.budgetAndHosting).toMatch(/To be confirmed|Partially/i);
    expect(verified.clientQuestions.length).toBeGreaterThanOrEqual(4);
  });

  it("formats Markdown brief and WhatsApp/email client questions with client context", () => {
    const raw = buildDeterministicAnalysis("Build a bakery website with menu page.");
    const verified = verifyAndNormalizeAnalysis(
      "Build a bakery website with menu page.",
      raw,
      "deterministic"
    );
    verified.clientName = "Sweet Crust Bakery";

    const md = formatCleanBriefMarkdown(verified);
    expect(md).toContain("**Client:** Sweet Crust Bakery");
    expect(md).toContain("## Deliverables Checklist");
    expect(md).toContain("To be confirmed");

    const msg = formatQuestionsMessage(verified);
    expect(msg).toContain("1. ");
    expect(msg).toContain("confirm a few quick points");
  });
});
