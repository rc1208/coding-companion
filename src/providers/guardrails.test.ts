import { describe, expect, it } from "vitest";
import { sanitizeTraceResponse } from "./guardrails";

describe("sanitizeTraceResponse", () => {
  it("normalizes a trace and removes forbidden top-level solution fields", () => {
    const trace = sanitizeTraceResponse({
      summary: "Loop over the array.",
      solution: "function twoSum() {}",
      answer: "[0,1]",
      confidence: "high",
      steps: [
        {
          index: 1,
          pseudocodeRef: "start map",
          action: "Initialize lookup",
          variables: { seen: {}, i: 0 },
          code: "const seen = new Map()"
        }
      ]
    });

    expect(trace).toEqual({
      summary: "Loop over the array.",
      confidence: "high",
      steps: [
        {
          index: 1,
          pseudocodeRef: "start map",
          action: "Initialize lookup",
          variables: { seen: "{}", i: "0" },
          collections: undefined,
          outputSoFar: undefined,
          note: undefined
        }
      ],
      possibleMismatch: undefined,
      hint: undefined
    });
    expect(JSON.stringify(trace)).not.toContain("twoSum");
  });

  it("creates safe defaults for malformed responses", () => {
    const trace = sanitizeTraceResponse({ steps: "oops", confidence: "certain" });

    expect(trace.summary).toContain("dry run");
    expect(trace.steps).toEqual([]);
    expect(trace.confidence).toBe("medium");
  });
});
