import { create } from "zustand";
import { derivePetMood } from "../emotion/deriveMood";
import {
  petEmotionInteractionEffects,
  petEmotionMeterConfig,
  petEmotionStateEffects
} from "../emotion/emotionConfig";
import {
  PetEmotionInteraction,
  type PetEmotionDelta,
  type PetEmotionMetricKey,
  type PetEmotionMetrics,
  type PetEmotionSnapshot
} from "../emotion/types";
import type { PetStateId } from "../pet/types";

const storageKey = "desktop-pet-platform:emotion";
const localEventName = "desktop-pet-emotion-updated";
const channelName = "desktop-pet-emotion";

type PetEmotionStore = PetEmotionSnapshot & {
  revision: number;
  tick: (state: PetStateId) => void;
  applyInteraction: (interaction: PetEmotionInteraction) => void;
  setMetric: (key: PetEmotionMetricKey, value: number) => void;
  resetEmotion: () => void;
  hydrateFromStorage: () => void;
};

const isBrowser = () => typeof window !== "undefined";

const clampMetric = (value: number): number =>
  Math.round(
    Math.min(petEmotionMeterConfig.max, Math.max(petEmotionMeterConfig.min, value))
  );

const normalizeMetrics = (metrics: Partial<PetEmotionMetrics>): PetEmotionMetrics => ({
  happiness: clampMetric(metrics.happiness ?? petEmotionMeterConfig.defaults.happiness),
  energy: clampMetric(metrics.energy ?? petEmotionMeterConfig.defaults.energy),
  affection: clampMetric(metrics.affection ?? petEmotionMeterConfig.defaults.affection),
  stress: clampMetric(metrics.stress ?? petEmotionMeterConfig.defaults.stress)
});

const createSnapshot = (
  metrics: Partial<PetEmotionMetrics>,
  updatedAtMs = Date.now()
): PetEmotionSnapshot => {
  const normalizedMetrics = normalizeMetrics(metrics);

  return {
    ...normalizedMetrics,
    mood: derivePetMood(normalizedMetrics),
    updatedAtMs
  };
};

const defaultSnapshot = createSnapshot(petEmotionMeterConfig.defaults, 0);

const isPetEmotionSnapshot = (value: unknown): value is PetEmotionSnapshot => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const snapshot = value as PetEmotionSnapshot;
  return (
    Number.isFinite(snapshot.happiness) &&
    Number.isFinite(snapshot.energy) &&
    Number.isFinite(snapshot.affection) &&
    Number.isFinite(snapshot.stress)
  );
};

const readStoredEmotion = (): PetEmotionSnapshot => {
  if (!isBrowser()) {
    return defaultSnapshot;
  }

  const rawValue = window.localStorage.getItem(storageKey);
  if (!rawValue) {
    return createSnapshot(petEmotionMeterConfig.defaults);
  }

  try {
    const parsed = JSON.parse(rawValue) as unknown;
    if (!isPetEmotionSnapshot(parsed)) {
      return createSnapshot(petEmotionMeterConfig.defaults);
    }

    return createSnapshot(parsed, Number.isFinite(parsed.updatedAtMs) ? parsed.updatedAtMs : Date.now());
  } catch {
    return createSnapshot(petEmotionMeterConfig.defaults);
  }
};

const postEmotionUpdate = () => {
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

const writeStoredEmotion = (snapshot: PetEmotionSnapshot) => {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(storageKey, JSON.stringify(snapshot));
  postEmotionUpdate();
};

const applyDelta = (
  snapshot: PetEmotionSnapshot,
  delta: PetEmotionDelta,
  updatedAtMs = Date.now()
): PetEmotionSnapshot =>
  createSnapshot(
    {
      happiness: snapshot.happiness + (delta.happiness ?? 0),
      energy: snapshot.energy + (delta.energy ?? 0),
      affection: snapshot.affection + (delta.affection ?? 0),
      stress: snapshot.stress + (delta.stress ?? 0)
    },
    updatedAtMs
  );

export const petEmotionEvents = {
  storageKey,
  localEventName,
  channelName
} as const;

export { PetEmotionInteraction };

export const usePetEmotionStore = create<PetEmotionStore>((set) => ({
  ...readStoredEmotion(),
  revision: 0,
  tick: (state) =>
    set((store) => {
      const effect = petEmotionStateEffects[state as keyof typeof petEmotionStateEffects];
      if (!effect) {
        return store;
      }

      const snapshot = applyDelta(store, effect);
      writeStoredEmotion(snapshot);
      return { ...snapshot, revision: store.revision + 1 };
    }),
  applyInteraction: (interaction) =>
    set((store) => {
      const snapshot = applyDelta(store, petEmotionInteractionEffects[interaction]);
      writeStoredEmotion(snapshot);
      return { ...snapshot, revision: store.revision + 1 };
    }),
  setMetric: (key, value) =>
    set((store) => {
      const snapshot = createSnapshot({
        happiness: store.happiness,
        energy: store.energy,
        affection: store.affection,
        stress: store.stress,
        [key]: value
      });
      writeStoredEmotion(snapshot);
      return { ...snapshot, revision: store.revision + 1 };
    }),
  resetEmotion: () =>
    set((store) => {
      const snapshot = createSnapshot(petEmotionMeterConfig.defaults);
      writeStoredEmotion(snapshot);
      return { ...snapshot, revision: store.revision + 1 };
    }),
  hydrateFromStorage: () =>
    set((store) => ({
      ...readStoredEmotion(),
      revision: store.revision + 1
    }))
}));
