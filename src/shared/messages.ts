import type { CoachTraceRequest, CoachTraceResponse, ProblemSnapshot } from "../types";

export type ExtensionMessage =
  | { type: "GET_PROBLEM_SNAPSHOT" }
  | { type: "CREATE_TRACE"; payload: CoachTraceRequest };

export type ExtensionResponse =
  | { ok: true; problem: ProblemSnapshot }
  | { ok: true; trace: CoachTraceResponse }
  | { ok: false; error: string };

export function isExtensionMessage(value: unknown): value is ExtensionMessage {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    (value.type === "GET_PROBLEM_SNAPSHOT" || value.type === "CREATE_TRACE")
  );
}
