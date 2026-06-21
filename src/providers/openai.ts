import type { CoachTraceRequest, CoachTraceResponse, ExtensionSettings, HiddenReference } from "../types";
import { sanitizeHiddenReference, sanitizeTraceResponse } from "./guardrails";

const OPENAI_CHAT_URL = "https://api.openai.com/v1/chat/completions";

export async function createTraceWithOpenAi(
  settings: ExtensionSettings,
  request: CoachTraceRequest
): Promise<CoachTraceResponse> {
  if (!settings.openAiApiKey.trim()) {
    throw new Error("Add your OpenAI API key in settings before creating a trace.");
  }

  const reference = await createHiddenReference(settings, request);
  return createVisibleTrace(settings, request, reference);
}

async function createHiddenReference(
  settings: ExtensionSettings,
  request: CoachTraceRequest
): Promise<HiddenReference> {
  const response = await callOpenAiJson(settings, [
    {
      role: "system",
      content:
        "You are a private reference solver for a LeetCode coaching extension. Return only compact JSON. Do not include code."
    },
    {
      role: "user",
      content: JSON.stringify({
        task:
          "Derive a hidden reference strategy for this problem. Do not reveal implementation code or final answer.",
        problem: request.problem,
        outputShape: {
          approachSummary: "short hidden strategy summary",
          invariants: ["key correctness invariant"],
          complexity: "time and space, if clear"
        }
      })
    }
  ]);

  return sanitizeHiddenReference(response);
}

async function createVisibleTrace(
  settings: ExtensionSettings,
  request: CoachTraceRequest,
  reference: HiddenReference
): Promise<CoachTraceResponse> {
  const response = await callOpenAiJson(settings, [
    {
      role: "system",
      content:
        "You are a strict hint-first LeetCode coach. Never reveal full solution code, the final algorithm, or the hidden reference. Simulate only the user's pseudocode on the selected visible example and offer gentle nudges."
    },
    {
      role: "user",
      content: JSON.stringify({
        task:
          "Dry-run the user's pseudocode on the selected example. Use the hidden reference only to notice conceptual drift. Return JSON only.",
        strictNoReveal: request.strictNoReveal,
        hiddenReference: reference,
        problem: request.problem,
        selectedExample: request.selectedExample,
        pseudocode: request.pseudocode,
        outputShape: {
          summary: "one sentence about the dry run",
          steps: [
            {
              index: 1,
              pseudocodeRef: "line or phrase from the user's pseudocode",
              action: "what happens in this step",
              variables: { name: "value" },
              collections: [
                {
                  name: "array or string name",
                  values: ["item"],
                  activeIndices: [0]
                }
              ],
              outputSoFar: "optional partial output",
              note: "optional observation"
            }
          ],
          possibleMismatch: "optional mismatch between user's flow and expected result",
          hint: "one small next-step hint, no full solution",
          confidence: "low | medium | high"
        }
      })
    }
  ]);

  return sanitizeTraceResponse(response);
}

async function callOpenAiJson(
  settings: ExtensionSettings,
  messages: Array<{ role: "system" | "user"; content: string }>
): Promise<unknown> {
  const response = await fetch(OPENAI_CHAT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${settings.openAiApiKey}`
    },
    body: JSON.stringify({
      model: settings.openAiModel,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages
    })
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`OpenAI request failed (${response.status}): ${details.slice(0, 300)}`);
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = payload.choices?.[0]?.message?.content;
  if (!content) throw new Error("OpenAI returned an empty response.");

  try {
    return JSON.parse(content);
  } catch {
    throw new Error("OpenAI returned non-JSON content. Try again with a clearer pseudocode draft.");
  }
}
