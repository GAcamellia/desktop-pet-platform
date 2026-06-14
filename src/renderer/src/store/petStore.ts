import { create } from "zustand";
import { defaultPetId, getBuiltInPets, getPetById as getBuiltInPetById } from "../pet/registry";
import {
  PetVisualFamily,
  type PetCustomState,
  type PetManifest,
  type PetSeries,
  type PetStateImageAssets
} from "../pet/types";

export const defaultSeriesId = "default";

export const petSizeScaleConfig = {
  min: 0.45,
  max: 3,
  step: 0.05,
  defaultValue: 1
} as const;

const customPetsStorageKey = "desktop-pet-platform:custom-pets";
const customSeriesStorageKey = "desktop-pet-platform:custom-series";
const petSeriesOverridesStorageKey = "desktop-pet-platform:pet-series-overrides";
const petNameOverridesStorageKey = "desktop-pet-platform:pet-name-overrides";
const seriesNameOverridesStorageKey = "desktop-pet-platform:series-name-overrides";
const activePetStorageKey = "desktop-pet-platform:active-pet-id";
const activeSeriesStorageKey = "desktop-pet-platform:active-series-id";
const petSizeScaleStorageKey = "desktop-pet-platform:pet-size-scale";
const localEventName = "desktop-pet-pets-updated";
const channelName = "desktop-pet-pets";

type StoredPetState = {
  customPetsById: Record<string, PetManifest>;
  customSeriesById: Record<string, PetSeries>;
  petSeriesOverridesById: Record<string, string>;
  petNameOverridesById: Record<string, string>;
  seriesNameOverridesById: Record<string, string>;
  activePetId: string;
  activeSeriesId: string;
  petSizeScale: number;
};

type PetStore = StoredPetState & {
  revision: number;
  setActivePetId: (petId: string) => void;
  setActiveSeriesId: (seriesId: string) => void;
  setPetSizeScale: (scale: number) => void;
  addSeries: (name: string) => string;
  renameSeries: (seriesId: string, name: string) => void;
  deleteSeries: (seriesId: string) => void;
  renamePet: (petId: string, name: string) => void;
  addCustomPet: (pet: PetManifest) => void;
  updateCustomPet: (pet: PetManifest) => void;
  movePetToSeries: (petId: string, seriesId: string) => void;
  deleteCustomPet: (petId: string) => void;
  getAllPets: () => PetManifest[];
  getPetsBySeries: (seriesId: string) => PetManifest[];
  getAllSeries: () => PetSeries[];
  getPetById: (petId: string) => PetManifest | undefined;
  isCustomPet: (petId: string) => boolean;
  hydrateFromStorage: () => void;
};

const builtInSeries: PetSeries = {
  id: defaultSeriesId,
  name: "默认系列",
  createdAtMs: 0,
  builtIn: true
};

const isBrowser = () => typeof window !== "undefined";

const clampPetSizeScale = (scale: number): number =>
  Math.min(petSizeScaleConfig.max, Math.max(petSizeScaleConfig.min, scale));

const readJson = <T>(key: string): T | undefined => {
  if (!isBrowser()) {
    return undefined;
  }

  const rawValue = window.localStorage.getItem(key);
  if (!rawValue) {
    return undefined;
  }

  try {
    return JSON.parse(rawValue) as T;
  } catch {
    return undefined;
  }
};

const readNumber = (key: string, fallback: number): number => {
  if (!isBrowser()) {
    return fallback;
  }

  const rawValue = window.localStorage.getItem(key);
  const parsedValue = rawValue ? Number(rawValue) : Number.NaN;
  return Number.isFinite(parsedValue) ? parsedValue : fallback;
};

const createSeriesId = (): string =>
  `series-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const normalizeDisplayName = (name: string, fallback: string): string => name.trim() || fallback;

const normalizeStateImageAssets = (
  stateImageAssets?: PetStateImageAssets
): PetStateImageAssets | undefined => {
  if (!stateImageAssets) {
    return undefined;
  }

  const normalizedAssets = Object.fromEntries(
    Object.entries(stateImageAssets).filter(([, imageAsset]) => Boolean(imageAsset?.dataUrl))
  ) as PetStateImageAssets;

  return Object.keys(normalizedAssets).length > 0 ? normalizedAssets : undefined;
};

const normalizeCustomStates = (customStates?: PetCustomState[]): PetCustomState[] | undefined => {
  if (!customStates) {
    return undefined;
  }

  const seenStateIds = new Set<string>();
  const normalizedStates = customStates
    .filter((state) => state.id.trim() && state.label.trim())
    .filter((state) => {
      if (seenStateIds.has(state.id)) {
        return false;
      }

      seenStateIds.add(state.id);
      return true;
    })
    .map((state) => ({
      id: state.id,
      label: state.label.trim(),
      createdAtMs: Number.isFinite(state.createdAtMs) ? state.createdAtMs : Date.now()
    }));

  return normalizedStates.length > 0 ? normalizedStates : undefined;
};

const normalizePet = (pet: PetManifest): PetManifest => ({
  ...pet,
  seriesId: pet.seriesId ?? defaultSeriesId,
  visualFamily: pet.visualFamily ?? PetVisualFamily.Cat,
  stateImageAssets: normalizeStateImageAssets(pet.stateImageAssets),
  customStates: normalizeCustomStates(pet.customStates)
});

const normalizeSeries = (series: PetSeries): PetSeries => ({
  ...series,
  name: series.name.trim() || "未命名系列",
  createdAtMs: Number.isFinite(series.createdAtMs) ? series.createdAtMs : Date.now()
});

const applySeriesNameOverride = (
  series: PetSeries,
  state: Pick<StoredPetState, "seriesNameOverridesById">
): PetSeries => ({
  ...series,
  name: state.seriesNameOverridesById[series.id] ?? series.name
});

const getAllSeriesFromState = (
  state: Pick<StoredPetState, "customSeriesById" | "seriesNameOverridesById">
): PetSeries[] => [
  applySeriesNameOverride(builtInSeries, state),
  ...Object.values(state.customSeriesById)
    .sort((first, second) => first.createdAtMs - second.createdAtMs)
    .map((series) => applySeriesNameOverride(series, state))
];

const getKnownSeriesIds = (state: Pick<StoredPetState, "customSeriesById">): Set<string> =>
  new Set([defaultSeriesId, ...Object.keys(state.customSeriesById)]);

const resolvePetSeriesId = (
  pet: PetManifest,
  state: Pick<StoredPetState, "customSeriesById" | "petSeriesOverridesById">
): string => {
  const overrideSeriesId = state.petSeriesOverridesById[pet.id];
  return overrideSeriesId && getKnownSeriesIds(state).has(overrideSeriesId)
    ? overrideSeriesId
    : pet.seriesId;
};

const applyPetSeriesOverride = (
  pet: PetManifest,
  state: Pick<
    StoredPetState,
    "customSeriesById" | "petSeriesOverridesById" | "petNameOverridesById"
  >
): PetManifest => ({
  ...pet,
  name: state.petNameOverridesById[pet.id] ?? pet.name,
  seriesId: resolvePetSeriesId(pet, state)
});

const getAllPetsFromState = (
  state: Pick<
    StoredPetState,
    "customPetsById" | "customSeriesById" | "petSeriesOverridesById" | "petNameOverridesById"
  >
): PetManifest[] => [
  ...getBuiltInPets().map((pet) => applyPetSeriesOverride(pet, state)),
  ...Object.values(state.customPetsById).map((pet) => applyPetSeriesOverride(pet, state))
];

const readStoredState = (): StoredPetState => {
  const storedCustomPets = readJson<Record<string, PetManifest>>(customPetsStorageKey) ?? {};
  const customPetsById = Object.fromEntries(
    Object.entries(storedCustomPets).map(([petId, pet]) => [petId, normalizePet(pet)])
  );
  const storedCustomSeries = readJson<Record<string, PetSeries>>(customSeriesStorageKey) ?? {};
  const customSeriesById = Object.fromEntries(
    Object.entries(storedCustomSeries).map(([seriesId, series]) => [
      seriesId,
      normalizeSeries(series)
    ])
  );
  const allSeriesIds = new Set([defaultSeriesId, ...Object.keys(customSeriesById)]);
  const storedPetSeriesOverrides =
    readJson<Record<string, string>>(petSeriesOverridesStorageKey) ?? {};
  const petSeriesOverridesById = Object.fromEntries(
    Object.entries(storedPetSeriesOverrides).filter(([, seriesId]) => allSeriesIds.has(seriesId))
  );
  const knownPetIds = new Set([
    ...Object.keys(customPetsById),
    ...getBuiltInPets().map((pet) => pet.id)
  ]);
  const storedPetNameOverrides = readJson<Record<string, string>>(petNameOverridesStorageKey) ?? {};
  const petNameOverridesById = Object.fromEntries(
    Object.entries(storedPetNameOverrides)
      .filter(([petId]) => knownPetIds.has(petId))
      .map(([petId, name]) => [petId, name.trim()])
      .filter(([, name]) => Boolean(name))
  );
  const storedSeriesNameOverrides =
    readJson<Record<string, string>>(seriesNameOverridesStorageKey) ?? {};
  const seriesNameOverridesById = Object.fromEntries(
    Object.entries(storedSeriesNameOverrides)
      .filter(([seriesId]) => allSeriesIds.has(seriesId))
      .map(([seriesId, name]) => [seriesId, name.trim()])
      .filter(([, name]) => Boolean(name))
  );
  const storedActivePetId = isBrowser() ? window.localStorage.getItem(activePetStorageKey) : undefined;
  const storedActiveSeriesId = isBrowser()
    ? window.localStorage.getItem(activeSeriesStorageKey)
    : undefined;
  const activePetExists =
    Boolean(storedActivePetId && customPetsById[storedActivePetId]) ||
    Boolean(storedActivePetId && getBuiltInPetById(storedActivePetId));

  return {
    customPetsById,
    customSeriesById,
    petSeriesOverridesById,
    petNameOverridesById,
    seriesNameOverridesById,
    activePetId: activePetExists && storedActivePetId ? storedActivePetId : defaultPetId,
    activeSeriesId:
      storedActiveSeriesId && allSeriesIds.has(storedActiveSeriesId)
        ? storedActiveSeriesId
        : defaultSeriesId,
    petSizeScale: clampPetSizeScale(readNumber(petSizeScaleStorageKey, petSizeScaleConfig.defaultValue))
  };
};

const postPetStoreUpdate = () => {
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

const writeStoredState = ({
  customPetsById,
  customSeriesById,
  petSeriesOverridesById,
  petNameOverridesById,
  seriesNameOverridesById,
  activePetId,
  activeSeriesId,
  petSizeScale
}: StoredPetState) => {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(customPetsStorageKey, JSON.stringify(customPetsById));
  window.localStorage.setItem(customSeriesStorageKey, JSON.stringify(customSeriesById));
  window.localStorage.setItem(petSeriesOverridesStorageKey, JSON.stringify(petSeriesOverridesById));
  window.localStorage.setItem(petNameOverridesStorageKey, JSON.stringify(petNameOverridesById));
  window.localStorage.setItem(
    seriesNameOverridesStorageKey,
    JSON.stringify(seriesNameOverridesById)
  );
  window.localStorage.setItem(activePetStorageKey, activePetId);
  window.localStorage.setItem(activeSeriesStorageKey, activeSeriesId);
  window.localStorage.setItem(petSizeScaleStorageKey, String(petSizeScale));
  postPetStoreUpdate();
};

export const petStoreEvents = {
  customPetsStorageKey,
  customSeriesStorageKey,
  petSeriesOverridesStorageKey,
  petNameOverridesStorageKey,
  seriesNameOverridesStorageKey,
  activePetStorageKey,
  activeSeriesStorageKey,
  petSizeScaleStorageKey,
  localEventName,
  channelName
} as const;

export const usePetStore = create<PetStore>((set, get) => ({
  ...readStoredState(),
  revision: 0,
  setActivePetId: (activePetId) =>
    set((store) => {
      const pet = get().getPetById(activePetId);
      const nextState = {
        customPetsById: store.customPetsById,
        customSeriesById: store.customSeriesById,
        petSeriesOverridesById: store.petSeriesOverridesById,
        petNameOverridesById: store.petNameOverridesById,
        seriesNameOverridesById: store.seriesNameOverridesById,
        activePetId,
        activeSeriesId: pet?.seriesId ?? store.activeSeriesId,
        petSizeScale: store.petSizeScale
      };
      writeStoredState(nextState);
      return { ...nextState, revision: store.revision + 1 };
    }),
  setActiveSeriesId: (activeSeriesId) =>
    set((store) => {
      const seriesPets = getAllPetsFromState(store).filter((pet) => pet.seriesId === activeSeriesId);
      const activePetId = seriesPets.some((pet) => pet.id === store.activePetId)
        ? store.activePetId
        : seriesPets[0]?.id ?? store.activePetId;
      const nextState = {
        customPetsById: store.customPetsById,
        customSeriesById: store.customSeriesById,
        petSeriesOverridesById: store.petSeriesOverridesById,
        petNameOverridesById: store.petNameOverridesById,
        seriesNameOverridesById: store.seriesNameOverridesById,
        activePetId,
        activeSeriesId,
        petSizeScale: store.petSizeScale
      };
      writeStoredState(nextState);
      return { ...nextState, revision: store.revision + 1 };
    }),
  setPetSizeScale: (petSizeScale) =>
    set((store) => {
      const nextState = {
        customPetsById: store.customPetsById,
        customSeriesById: store.customSeriesById,
        petSeriesOverridesById: store.petSeriesOverridesById,
        petNameOverridesById: store.petNameOverridesById,
        seriesNameOverridesById: store.seriesNameOverridesById,
        activePetId: store.activePetId,
        activeSeriesId: store.activeSeriesId,
        petSizeScale: clampPetSizeScale(petSizeScale)
      };
      writeStoredState(nextState);
      return { ...nextState, revision: store.revision + 1 };
    }),
  addSeries: (name) => {
    const seriesId = createSeriesId();
    set((store) => {
      const nextState = {
        customPetsById: store.customPetsById,
        customSeriesById: {
          ...store.customSeriesById,
          [seriesId]: {
            id: seriesId,
            name: name.trim() || "未命名系列",
            createdAtMs: Date.now()
          }
        },
        petSeriesOverridesById: store.petSeriesOverridesById,
        petNameOverridesById: store.petNameOverridesById,
        seriesNameOverridesById: store.seriesNameOverridesById,
        activePetId: store.activePetId,
        activeSeriesId: seriesId,
        petSizeScale: store.petSizeScale
      };
      writeStoredState(nextState);
      return { ...nextState, revision: store.revision + 1 };
    });
    return seriesId;
  },
  renameSeries: (seriesId, name) =>
    set((store) => {
      if (!getKnownSeriesIds(store).has(seriesId)) {
        return store;
      }

      const nextName = normalizeDisplayName(name, "未命名系列");
      const nextState = {
        customPetsById: store.customPetsById,
        customSeriesById: store.customSeriesById[seriesId]
          ? {
              ...store.customSeriesById,
              [seriesId]: {
                ...store.customSeriesById[seriesId],
                name: nextName
              }
            }
          : store.customSeriesById,
        petSeriesOverridesById: store.petSeriesOverridesById,
        petNameOverridesById: store.petNameOverridesById,
        seriesNameOverridesById: {
          ...store.seriesNameOverridesById,
          [seriesId]: nextName
        },
        activePetId: store.activePetId,
        activeSeriesId: store.activeSeriesId,
        petSizeScale: store.petSizeScale
      };
      writeStoredState(nextState);
      return { ...nextState, revision: store.revision + 1 };
    }),
  deleteSeries: (seriesId) =>
    set((store) => {
      if (seriesId === defaultSeriesId || !store.customSeriesById[seriesId]) {
        return store;
      }

      const { [seriesId]: _deletedSeries, ...customSeriesById } = store.customSeriesById;
      const nextCustomPetsById = Object.fromEntries(
        Object.entries(store.customPetsById).map(([petId, pet]) => [
          petId,
          normalizePet({
            ...pet,
            seriesId: pet.seriesId === seriesId ? defaultSeriesId : pet.seriesId
          })
        ])
      );
      const nextPetSeriesOverridesById = Object.fromEntries(
        Object.entries(store.petSeriesOverridesById).filter(
          ([, overrideSeriesId]) => overrideSeriesId !== seriesId
        )
      );
      const { [seriesId]: _deletedSeriesName, ...seriesNameOverridesById } =
        store.seriesNameOverridesById;
      const allPets = getAllPetsFromState({
        customPetsById: nextCustomPetsById,
        customSeriesById,
        petSeriesOverridesById: nextPetSeriesOverridesById,
        petNameOverridesById: store.petNameOverridesById
      });
      const activePet = allPets.find((pet) => pet.id === store.activePetId) ?? allPets[0];
      const activeSeriesId =
        store.activeSeriesId === seriesId
          ? activePet?.seriesId ?? defaultSeriesId
          : store.activeSeriesId;
      const nextState = {
        customPetsById: nextCustomPetsById,
        customSeriesById,
        petSeriesOverridesById: nextPetSeriesOverridesById,
        petNameOverridesById: store.petNameOverridesById,
        seriesNameOverridesById,
        activePetId: activePet?.id ?? defaultPetId,
        activeSeriesId,
        petSizeScale: store.petSizeScale
      };
      writeStoredState(nextState);
      return { ...nextState, revision: store.revision + 1 };
    }),
  renamePet: (petId, name) =>
    set((store) => {
      const customPet = store.customPetsById[petId];
      const builtInPet = getBuiltInPetById(petId);
      if (!customPet && !builtInPet) {
        return store;
      }

      const nextName = normalizeDisplayName(name, "未命名宠物");
      const nextState = {
        customPetsById: customPet
          ? {
              ...store.customPetsById,
              [petId]: normalizePet({
                ...customPet,
                name: nextName
              })
            }
          : store.customPetsById,
        customSeriesById: store.customSeriesById,
        petSeriesOverridesById: store.petSeriesOverridesById,
        petNameOverridesById: {
          ...store.petNameOverridesById,
          [petId]: nextName
        },
        seriesNameOverridesById: store.seriesNameOverridesById,
        activePetId: store.activePetId,
        activeSeriesId: store.activeSeriesId,
        petSizeScale: store.petSizeScale
      };
      writeStoredState(nextState);
      return { ...nextState, revision: store.revision + 1 };
    }),
  addCustomPet: (pet) =>
    set((store) => {
      const normalizedPet = normalizePet(pet);
      const nextState = {
        customPetsById: {
          ...store.customPetsById,
          [normalizedPet.id]: normalizedPet
        },
        customSeriesById: store.customSeriesById,
        petSeriesOverridesById: store.petSeriesOverridesById,
        petNameOverridesById: store.petNameOverridesById,
        seriesNameOverridesById: store.seriesNameOverridesById,
        activePetId: normalizedPet.id,
        activeSeriesId: normalizedPet.seriesId,
        petSizeScale: store.petSizeScale
      };
      writeStoredState(nextState);
      return { ...nextState, revision: store.revision + 1 };
    }),
  updateCustomPet: (pet) =>
    set((store) => {
      if (!store.customPetsById[pet.id]) {
        return store;
      }

      const normalizedPet = normalizePet(pet);
      const nextState = {
        customPetsById: {
          ...store.customPetsById,
          [normalizedPet.id]: normalizedPet
        },
        customSeriesById: store.customSeriesById,
        petSeriesOverridesById: store.petSeriesOverridesById,
        petNameOverridesById: {
          ...store.petNameOverridesById,
          [normalizedPet.id]: normalizedPet.name
        },
        seriesNameOverridesById: store.seriesNameOverridesById,
        activePetId: normalizedPet.id,
        activeSeriesId: normalizedPet.seriesId,
        petSizeScale: store.petSizeScale
      };
      writeStoredState(nextState);
      return { ...nextState, revision: store.revision + 1 };
    }),
  movePetToSeries: (petId, seriesId) =>
    set((store) => {
      if (!getKnownSeriesIds(store).has(seriesId)) {
        return store;
      }

      const customPet = store.customPetsById[petId];
      const builtInPet = getBuiltInPetById(petId);
      if (!customPet && !builtInPet) {
        return store;
      }

      const nextCustomPetsById = customPet
        ? {
            ...store.customPetsById,
            [petId]: normalizePet({
              ...customPet,
              seriesId
            })
          }
        : store.customPetsById;
      const nextPetSeriesOverridesById =
        customPet || !builtInPet
          ? store.petSeriesOverridesById
          : {
              ...store.petSeriesOverridesById,
              [petId]: seriesId
            };
      const nextState = {
        customPetsById: nextCustomPetsById,
        customSeriesById: store.customSeriesById,
        petSeriesOverridesById: nextPetSeriesOverridesById,
        petNameOverridesById: store.petNameOverridesById,
        seriesNameOverridesById: store.seriesNameOverridesById,
        activePetId: petId,
        activeSeriesId: seriesId,
        petSizeScale: store.petSizeScale
      };
      writeStoredState(nextState);
      return { ...nextState, revision: store.revision + 1 };
    }),
  deleteCustomPet: (petId) =>
    set((store) => {
      if (!store.customPetsById[petId]) {
        return store;
      }

      const { [petId]: _deletedPet, ...customPetsById } = store.customPetsById;
      const remainingPets = getAllPetsFromState({
        customPetsById,
        customSeriesById: store.customSeriesById,
        petSeriesOverridesById: store.petSeriesOverridesById,
        petNameOverridesById: store.petNameOverridesById
      });
      const { [petId]: _deletedNameOverride, ...petNameOverridesById } =
        store.petNameOverridesById;
      const activePetId =
        store.activePetId === petId
          ? remainingPets.find((pet) => pet.seriesId === store.activeSeriesId)?.id ?? defaultPetId
          : store.activePetId;
      const activePet = remainingPets.find((pet) => pet.id === activePetId);
      const nextState = {
        customPetsById,
        customSeriesById: store.customSeriesById,
        petSeriesOverridesById: store.petSeriesOverridesById,
        petNameOverridesById,
        seriesNameOverridesById: store.seriesNameOverridesById,
        activePetId,
        activeSeriesId: activePet?.seriesId ?? store.activeSeriesId,
        petSizeScale: store.petSizeScale
      };
      writeStoredState(nextState);
      return { ...nextState, revision: store.revision + 1 };
    }),
  getAllPets: () => getAllPetsFromState(get()),
  getPetsBySeries: (seriesId) => get().getAllPets().filter((pet) => pet.seriesId === seriesId),
  getAllSeries: () => getAllSeriesFromState(get()),
  getPetById: (petId) => {
    const state = get();
    const pet = state.customPetsById[petId] ?? getBuiltInPetById(petId);
    return pet ? applyPetSeriesOverride(pet, state) : undefined;
  },
  isCustomPet: (petId) => Boolean(get().customPetsById[petId]),
  hydrateFromStorage: () =>
    set((store) => ({
      ...readStoredState(),
      revision: store.revision + 1
    }))
}));
