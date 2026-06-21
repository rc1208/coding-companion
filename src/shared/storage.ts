import type { ExtensionSettings } from "../types";

const SETTINGS_KEY = "leetcodeCoachSettings";

export const defaultSettings: ExtensionSettings = {
  provider: "openai",
  openAiApiKey: "",
  openAiModel: "gpt-4.1-mini"
};

export async function loadSettings(): Promise<ExtensionSettings> {
  const data = await chrome.storage.local.get(SETTINGS_KEY);
  return {
    ...defaultSettings,
    ...(data[SETTINGS_KEY] as Partial<ExtensionSettings> | undefined)
  };
}

export async function saveSettings(settings: ExtensionSettings): Promise<void> {
  await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
}
