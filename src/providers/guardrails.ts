import type { CoachTraceResponse, HiddenReference, TraceStep } from "../types";

const FORBIDDEN_KEYS = new Set(["solution", "code", "finalAnswer", "answer", "referenceSolution"]);

export function sanitizeTraceResponse(value: unknown): CoachTraceResponse {
  const source = scrubForbiddenFields(asObject(value));
  const steps = Array.isArray(source.steps) ? source.steps.map(normalizeStep) : [];

  return {
    summary: safeString(source.summary, "Here is a dry run of your pseudocode on the selected example."),
    steps,
    possibleMismatch: optionalString(source.possibleMismatch),
    hint: optionalString(source.hint),
    confidence: source.confidence === "high" || source.confidence === "low" ? source.confidence : "medium"
  };
}

export function sanitizeHiddenReference(value: unknown): HiddenReference {
  const source = scrubForbiddenFields(asObject(value));
  const invariants = Array.isArray(source.invariants)
    ? source.invariants.map((item) => String(item)).filter(Boolean)
    : [];

  return {
    approachSummary: safeString(source.approachSummary, "Reference strategy prepared."),
    invariants,
    complexity: optionalString(source.complexity)
  };
}

function normalizeStep(value: unknown, index: number): TraceStep {
  const source = scrubForbiddenFields(asObject(value));
  const variables =
    source.variables && typeof source.variables === "object" && !Array.isArray(source.variables)
      ? Object.fromEntries(
          Object.entries(source.variables).map(([key, item]) => [key, renderValue(item)])
        )
      : {};

  return {
    index: Number.isFinite(Number(source.index)) ? Number(source.index) : index + 1,
    pseudocodeRef: safeString(source.pseudocodeRef, `Step ${index + 1}`),
    action: safeString(source.action, "Advance the dry run."),
    variables,
    collections: Array.isArray(source.collections)
      ? source.collections.map((collection) => {
          const record = asObject(collection);
          return {
            name: safeString(record.name, "collection"),
            values: Array.isArray(record.values) ? record.values.map(renderValue) : [],
            activeIndices: Array.isArray(record.activeIndices)
              ? record.activeIndices.map(Number).filter(Number.isFinite)
              : undefined
          };
        })
      : undefined,
    outputSoFar: optionalString(source.outputSoFar),
    note: optionalString(source.note)
  };
}

function scrubForbiddenFields<T extends Record<string, unknown>>(source: T): T {
  return Object.fromEntries(
    Object.entries(source).filter(([key]) => !FORBIDDEN_KEYS.has(key))
  ) as T;
}

function asObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function renderValue(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (value === null || value === undefined) return "";
  return JSON.stringify(value);
}

function safeString(value: unknown, fallback: string): string {
  const text = optionalString(value);
  return text || fallback;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}
