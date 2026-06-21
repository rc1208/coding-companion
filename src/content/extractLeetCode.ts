import type { ExampleCase, ProblemSnapshot } from "../types";

const MAX_STATEMENT_CHARS = 12000;

export function extractProblemSnapshot(documentRef: Document, url: string): ProblemSnapshot {
  const title = extractTitle(documentRef);
  const mainText = extractMainProblemText(documentRef);
  const examples = extractExamples(mainText);

  return {
    title,
    slug: extractSlug(url),
    url,
    statement: trimToLimit(stripChromeNoise(mainText), MAX_STATEMENT_CHARS),
    constraints: extractConstraints(mainText),
    examples
  };
}

function extractTitle(documentRef: Document): string {
  const headingCandidates = [
    "[data-cy='question-title']",
    "div.text-title-large",
    "a[href^='/problems/']",
    "h1"
  ];

  for (const selector of headingCandidates) {
    const text = documentRef.querySelector(selector)?.textContent?.trim();
    if (text && /[a-z]/i.test(text)) return text.replace(/^\d+\.\s*/, "");
  }

  const pageTitle = documentRef.title.replace(/ - LeetCode.*$/i, "").trim();
  return pageTitle || "Untitled LeetCode Problem";
}

function extractMainProblemText(documentRef: Document): string {
  const candidateSelectors = [
    "[data-track-load='description_content']",
    "div[data-cy='question-content']",
    "div.elfjS",
    "main"
  ];

  for (const selector of candidateSelectors) {
    const element = documentRef.querySelector(selector);
    const text = normalizeText(element?.textContent ?? "");
    if (text.length > 200 && /Example\s+\d+/i.test(text)) return text;
  }

  return normalizeText(documentRef.body?.innerText ?? documentRef.body?.textContent ?? "");
}

function extractExamples(text: string): ExampleCase[] {
  const examples: ExampleCase[] = [];
  const exampleRegex = /Example\s+(\d+):([\s\S]*?)(?=Example\s+\d+:|Constraints:|Follow-up:|$)/gi;
  let match: RegExpExecArray | null;

  while ((match = exampleRegex.exec(text)) !== null) {
    const label = `Example ${match[1]}`;
    const body = match[2].trim();
    const input = extractField(body, "Input") || body.split(/\n/)[0]?.trim() || "";
    const expectedOutput = extractField(body, "Output");
    const explanation = extractField(body, "Explanation");

    examples.push({
      id: `example-${match[1]}`,
      label,
      input,
      expectedOutput,
      explanation: explanation || undefined
    });
  }

  return examples.length > 0
    ? examples
    : [
        {
          id: "manual-example",
          label: "Visible example",
          input: "",
          expectedOutput: "",
          explanation: "No structured example was detected on the page."
        }
      ];
}

function extractField(body: string, fieldName: "Input" | "Output" | "Explanation"): string {
  const fieldRegex = new RegExp(
    `${fieldName}:\\s*([\\s\\S]*?)(?=\\n\\s*(?:Input|Output|Explanation):|$)`,
    "i"
  );
  return normalizeText(fieldRegex.exec(body)?.[1] ?? "");
}

function extractConstraints(text: string): string {
  const match = /Constraints:\s*([\s\S]*?)(?=Follow-up:|$)/i.exec(text);
  return trimToLimit(normalizeText(match?.[1] ?? ""), 2500);
}

function extractSlug(url: string): string {
  try {
    const [, slug = ""] = new URL(url).pathname.match(/\/problems\/([^/]+)/) ?? [];
    return slug;
  } catch {
    return "";
  }
}

function stripChromeNoise(text: string): string {
  return text
    .replace(/\bAccepted\b[\s\S]*?\bSubmissions\b/gi, "")
    .replace(/\bEditorial\b|\bSolutions\b|\bSubmissions\b/gi, "")
    .trim();
}

function normalizeText(text: string): string {
  return text
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function trimToLimit(text: string, limit: number): string {
  return text.length > limit ? `${text.slice(0, limit)}...` : text;
}
