import { createTraceWithOpenAi } from "./providers/openai";
import { isExtensionMessage } from "./shared/messages";
import { loadSettings } from "./shared/storage";

chrome.runtime.onInstalled.addListener(() => {
  void chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

chrome.action.onClicked.addListener(async (tab) => {
  if (tab.windowId !== undefined) {
    await chrome.sidePanel.open({ windowId: tab.windowId });
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!isExtensionMessage(message)) return false;

  void (async () => {
    try {
      if (message.type === "GET_PROBLEM_SNAPSHOT") {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab.id) throw new Error("Open a LeetCode problem tab before loading the coach.");
        if (!isLeetCodeProblemUrl(tab.url)) {
          throw new Error("Open a LeetCode problem page, then refresh the coach.");
        }

        const response = await sendProblemSnapshotMessage(tab.id, message);
        sendResponse(response);
        return;
      }

      const settings = await loadSettings();
      const trace = await createTraceWithOpenAi(settings, message.payload);
      sendResponse({ ok: true, trace });
    } catch (error) {
      sendResponse({
        ok: false,
        error: error instanceof Error ? error.message : "Something went wrong."
      });
    }
  })();

  return true;
});

function isLeetCodeProblemUrl(url: string | undefined): boolean {
  if (!url) return false;

  try {
    const parsed = new URL(url);
    return (
      (parsed.hostname === "leetcode.com" || parsed.hostname === "www.leetcode.com") &&
      parsed.pathname.startsWith("/problems/")
    );
  } catch {
    return false;
  }
}

async function sendProblemSnapshotMessage(
  tabId: number,
  message: { type: "GET_PROBLEM_SNAPSHOT" }
): Promise<unknown> {
  try {
    return await chrome.tabs.sendMessage(tabId, message);
  } catch (error) {
    if (!isMissingReceiverError(error)) throw error;

    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["contentScript.js"]
    });

    return chrome.tabs.sendMessage(tabId, message);
  }
}

function isMissingReceiverError(error: unknown): boolean {
  return (
    error instanceof Error &&
    /Receiving end does not exist|Could not establish connection/i.test(error.message)
  );
}
