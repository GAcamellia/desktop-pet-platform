import { create } from "zustand";
import { aiDialogueConfig } from "../aiDialogue/aiDialogueConfig";
import type { AiDialogueSettings } from "../aiDialogue/types";

type AiDialogueSettingsStore = AiDialogueSettings & {
  updateSettings: (settings: Partial<AiDialogueSettings>) => void;
  resetSettings: () => void;
  hydrateFromStorage: () => void;
};

const storageKey = "desktop-pet-platform:ai-dialogue-settings";
const localEventName = "desktop-pet-ai-dialogue-settings-updated";
const channelName = "desktop-pet-ai-dialogue-settings";

export const defaultAiDialogueSettings: AiDialogueSettings = {
  enabled: false,
  baseUrl: aiDialogueConfig.defaultBaseUrl,
  model: aiDialogueConfig.defaultModel,
  apiKey: "",
  temperature: aiDialogueConfig.defaultTemperature,
  useLocalFallback: true
};

const isBrowser = () => typeof window !== "undefined";

const clampTemperature = (temperature: number): number =>
  Math.min(
    aiDialogueConfig.maxTemperature,
    Math.max(aiDialogueConfig.minTemperature, temperature)
  );

const normalizeSettings = (
  settings: Partial<AiDialogueSettings>
): AiDialogueSettings => ({
  ...defaultAiDialogueSettings,
  ...settings,
  enabled: Boolean(settings.enabled),
  baseUrl: settings.baseUrl?.trim() || defaultAiDialogueSettings.baseUrl,
  model: settings.model?.trim() || defaultAiDialogueSettings.model,
  apiKey: settings.apiKey ?? defaultAiDialogueSettings.apiKey,
  temperature: Number.isFinite(settings.temperature)
    ? clampTemperature(Number(settings.temperature))
    : defaultAiDialogueSettings.temperature,
  useLocalFallback: settings.useLocalFallback ?? defaultAiDialogueSettings.useLocalFallback
});

const readStoredSettings = (): AiDialogueSettings => {
  if (!isBrowser()) {
    return defaultAiDialogueSettings;
  }

  const rawValue = window.localStorage.getItem(storageKey);
  if (!rawValue) {
    return defaultAiDialogueSettings;
  }

  try {
    return normalizeSettings(JSON.parse(rawValue) as Partial<AiDialogueSettings>);
  } catch {
    return defaultAiDialogueSettings;
  }
};

const postSettingsUpdate = (): void => {
  if (!isBrowser()) {
    return;
  }

  window.dispatchEvent(new CustomEvent(localEventName));

  if ("BroadcastChannel" in window) {
    const channel = new BroadcastChannel(channelName);
    channel.postMessage({ type: "updated" });
    channel.close();
  }
};

const writeSettings = (settings: AiDialogueSettings): void => {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(storageKey, JSON.stringify(settings));
  postSettingsUpdate();
};

export const aiDialogueSettingsEvents = {
  storageKey,
  localEventName,
  channelName
} as const;

export const useAiDialogueSettingsStore = create<AiDialogueSettingsStore>((set, get) => ({
  ...readStoredSettings(),
  updateSettings: (settings) =>
    set(() => {
      const nextSettings = normalizeSettings({
        ...get(),
        ...settings
      });
      writeSettings(nextSettings);
      return nextSettings;
    }),
  resetSettings: () =>
    set(() => {
      writeSettings(defaultAiDialogueSettings);
      return defaultAiDialogueSettings;
    }),
  hydrateFromStorage: () => set(readStoredSettings())
}));
