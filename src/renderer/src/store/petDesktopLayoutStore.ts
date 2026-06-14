import { create } from "zustand";

export const petControlsPositionConfig = {
  gapX: {
    min: 18,
    max: 56,
    step: 1,
    defaultValue: 44
  },
  offsetY: {
    min: 14,
    max: 58,
    step: 1,
    defaultValue: 28
  }
} as const;

export const petControlsDisplayModes = ["always", "hover"] as const;

export type PetControlsDisplayMode = (typeof petControlsDisplayModes)[number];

type PetDesktopLayout = {
  controlsGapX: number;
  controlsOffsetY: number;
  controlsDisplayMode: PetControlsDisplayMode;
};

type PetDesktopLayoutStore = PetDesktopLayout & {
  setControlsGapX: (gapX: number) => void;
  setControlsOffsetY: (offsetY: number) => void;
  setControlsDisplayMode: (mode: PetControlsDisplayMode) => void;
  resetControlsPosition: () => void;
  hydrateFromStorage: () => void;
};

const storageKey = "desktop-pet-platform:pet-desktop-layout";
const localEventName = "desktop-pet-layout-updated";
const channelName = "desktop-pet-layout";

const defaultLayout: PetDesktopLayout = {
  controlsGapX: petControlsPositionConfig.gapX.defaultValue,
  controlsOffsetY: petControlsPositionConfig.offsetY.defaultValue,
  controlsDisplayMode: "always"
};

const isBrowser = () => typeof window !== "undefined";

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const normalizeLayout = (layout: Partial<PetDesktopLayout>): PetDesktopLayout => ({
  controlsGapX: clamp(
    Number.isFinite(layout.controlsGapX) ? Number(layout.controlsGapX) : defaultLayout.controlsGapX,
    petControlsPositionConfig.gapX.min,
    petControlsPositionConfig.gapX.max
  ),
  controlsOffsetY: clamp(
    Number.isFinite(layout.controlsOffsetY)
      ? Number(layout.controlsOffsetY)
      : defaultLayout.controlsOffsetY,
    petControlsPositionConfig.offsetY.min,
    petControlsPositionConfig.offsetY.max
  ),
  controlsDisplayMode: petControlsDisplayModes.includes(
    layout.controlsDisplayMode as PetControlsDisplayMode
  )
    ? (layout.controlsDisplayMode as PetControlsDisplayMode)
    : defaultLayout.controlsDisplayMode
});

const readStoredLayout = (): PetDesktopLayout => {
  if (!isBrowser()) {
    return defaultLayout;
  }

  const rawValue = window.localStorage.getItem(storageKey);
  if (!rawValue) {
    return defaultLayout;
  }

  try {
    return normalizeLayout(JSON.parse(rawValue) as Partial<PetDesktopLayout>);
  } catch {
    return defaultLayout;
  }
};

const postLayoutUpdate = (): void => {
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

const writeLayout = (layout: PetDesktopLayout): void => {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(storageKey, JSON.stringify(layout));
  postLayoutUpdate();
};

export const petDesktopLayoutEvents = {
  storageKey,
  localEventName,
  channelName
} as const;

export const usePetDesktopLayoutStore = create<PetDesktopLayoutStore>((set, get) => ({
  ...readStoredLayout(),
  setControlsGapX: (controlsGapX) =>
    set(() => {
      const nextLayout = normalizeLayout({
        controlsGapX,
        controlsOffsetY: get().controlsOffsetY,
        controlsDisplayMode: get().controlsDisplayMode
      });
      writeLayout(nextLayout);
      return nextLayout;
    }),
  setControlsOffsetY: (controlsOffsetY) =>
    set(() => {
      const nextLayout = normalizeLayout({
        controlsGapX: get().controlsGapX,
        controlsOffsetY,
        controlsDisplayMode: get().controlsDisplayMode
      });
      writeLayout(nextLayout);
      return nextLayout;
    }),
  setControlsDisplayMode: (controlsDisplayMode) =>
    set(() => {
      const nextLayout = normalizeLayout({
        controlsGapX: get().controlsGapX,
        controlsOffsetY: get().controlsOffsetY,
        controlsDisplayMode
      });
      writeLayout(nextLayout);
      return nextLayout;
    }),
  resetControlsPosition: () =>
    set(() => {
      const nextLayout = {
        ...defaultLayout,
        controlsDisplayMode: get().controlsDisplayMode
      };
      writeLayout(nextLayout);
      return nextLayout;
    }),
  hydrateFromStorage: () => set(readStoredLayout())
}));
