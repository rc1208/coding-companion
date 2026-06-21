import { extractProblemSnapshot } from "./content/extractLeetCode";

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!isProblemSnapshotMessage(message)) {
    return false;
  }

  try {
    sendResponse({
      ok: true,
      problem: extractProblemSnapshot(document, window.location.href)
    });
  } catch (error) {
    sendResponse({
      ok: false,
      error: error instanceof Error ? error.message : "Unable to extract the LeetCode problem."
    });
  }

  return true;
});

function isProblemSnapshotMessage(value: unknown): value is { type: "GET_PROBLEM_SNAPSHOT" } {
  return (
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    value.type === "GET_PROBLEM_SNAPSHOT"
  );
}
