import { create } from "zustand";

export type ControlPanelPreferences = {
  panelName: string;
  panelSubtitle: string;
  avatarText: string;
  avatarImageDataUrl?: string;
  backgroundColor: string;
  accentColor: string;
};

type ControlPanelPreferencesStore = ControlPanelPreferences & {
  updatePreferences: (preferences: Partial<ControlPanelPreferences>) => void;
  resetPreferences: () => void;
};

const storageKey = "desktop-pet-platform:control-panel-preferences";

export const defaultControlPanelPreferences: ControlPanelPreferences = {
  panelName: "Cozy Pet",
  panelSubtitle: "管理后台",
  avatarText: "宠",
  backgroundColor: "#f4fbf7",
  accentColor: "#6fa887"
};

const isBrowser = () => typeof window !== "undefined";

const normalizePreferences = (
  preferences: Partial<ControlPanelPreferences>
): ControlPanelPreferences => ({
  ...defaultControlPanelPreferences,
  ...preferences,
  panelName: preferences.panelName?.trim() || defaultControlPanelPreferences.panelName,
  panelSubtitle:
    preferences.panelSubtitle?.trim() || defaultControlPanelPreferences.panelSubtitle,
  avatarText: (preferences.avatarText?.trim() || defaultControlPanelPreferences.avatarText).slice(
    0,
    2
  ),
  backgroundColor: preferences.backgroundColor || defaultControlPanelPreferences.backgroundColor,
  accentColor: preferences.accentColor || defaultControlPanelPreferences.accentColor
});

const readStoredPreferences = (): ControlPanelPreferences => {
  if (!isBrowser()) {
    return defaultControlPanelPreferences;
  }

  const rawValue = window.localStorage.getItem(storageKey);
  if (!rawValue) {
    return defaultControlPanelPreferences;
  }

  try {
    return normalizePreferences(JSON.parse(rawValue) as Partial<ControlPanelPreferences>);
  } catch {
    return defaultControlPanelPreferences;
  }
};

const writePreferences = (preferences: ControlPanelPreferences): void => {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(storageKey, JSON.stringify(preferences));
};

export const useControlPanelPreferencesStore = create<ControlPanelPreferencesStore>((set, get) => ({
  ...readStoredPreferences(),
  updatePreferences: (preferences) =>
    set(() => {
      const nextPreferences = normalizePreferences({
        ...get(),
        ...preferences
      });
      writePreferences(nextPreferences);
      return nextPreferences;
    }),
  resetPreferences: () =>
    set(() => {
      writePreferences(defaultControlPanelPreferences);
      return defaultControlPanelPreferences;
    })
}));
