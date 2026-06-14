import { create } from "zustand";
import { createDefaultPetPersonality } from "../aiDialogue/defaultPetPersonalities";
import type { PetManifest } from "../pet/types";

type PetPersonalityStore = {
  personalitiesByPetId: Record<string, string>;
  revision: number;
  getPersonality: (pet: PetManifest) => string;
  setPersonality: (pet: PetManifest, personality: string) => void;
  resetPersonality: (pet: PetManifest) => void;
  hydrateFromStorage: () => void;
};

const storageKey = "desktop-pet-platform:pet-personalities";
const localEventName = "desktop-pet-personalities-updated";
const channelName = "desktop-pet-personalities";

const isBrowser = () => typeof window !== "undefined";

const normalizePersonality = (personality: string): string => personality.trim().slice(0, 800);

const readStoredPersonalities = (): Record<string, string> => {
  if (!isBrowser()) {
    return {};
  }

  const rawValue = window.localStorage.getItem(storageKey);
  if (!rawValue) {
    return {};
  }

  try {
    const parsedValue = JSON.parse(rawValue) as Record<string, string>;
    return Object.fromEntries(
      Object.entries(parsedValue)
        .filter(([, personality]) => typeof personality === "string")
        .map(([petId, personality]) => [petId, normalizePersonality(personality)])
    );
  } catch {
    return {};
  }
};

const postPersonalitiesUpdate = (): void => {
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

const writePersonalities = (personalitiesByPetId: Record<string, string>): void => {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(storageKey, JSON.stringify(personalitiesByPetId));
  postPersonalitiesUpdate();
};

export const petPersonalityEvents = {
  storageKey,
  localEventName,
  channelName
} as const;

export const usePetPersonalityStore = create<PetPersonalityStore>((set, get) => ({
  personalitiesByPetId: readStoredPersonalities(),
  revision: 0,
  getPersonality: (pet) =>
    get().personalitiesByPetId[pet.id] || createDefaultPetPersonality(pet),
  setPersonality: (pet, personality) =>
    set((store) => {
      const nextPersonalities = {
        ...store.personalitiesByPetId,
        [pet.id]: normalizePersonality(personality)
      };
      writePersonalities(nextPersonalities);
      return {
        personalitiesByPetId: nextPersonalities,
        revision: store.revision + 1
      };
    }),
  resetPersonality: (pet) =>
    set((store) => {
      const { [pet.id]: _removedPersonality, ...nextPersonalities } = store.personalitiesByPetId;
      writePersonalities(nextPersonalities);
      return {
        personalitiesByPetId: nextPersonalities,
        revision: store.revision + 1
      };
    }),
  hydrateFromStorage: () =>
    set((store) => ({
      personalitiesByPetId: readStoredPersonalities(),
      revision: store.revision + 1
    }))
}));
