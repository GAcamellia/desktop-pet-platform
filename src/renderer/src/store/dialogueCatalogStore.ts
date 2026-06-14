import { create } from "zustand";
import { createDefaultDialogueCatalogs } from "../dialogue/registry";
import type { DialogueCatalog, DialogueLine } from "../dialogue/types";
import { defaultPetId } from "../pet/registry";
import { PetRenderState, type PetStateId } from "../pet/types";

const storageKey = "desktop-pet-platform:dialogue-catalogs";
const localEventName = "desktop-pet-dialogue-catalogs-updated";
const channelName = "desktop-pet-dialogue-catalogs";

type DialogueCatalogState = {
  catalogsByPetId: Record<string, DialogueCatalog>;
  revision: number;
  getLines: (petId: string, state: PetStateId) => DialogueLine[];
  updateLineText: (petId: string, state: PetStateId, lineId: string, text: string) => void;
  addLine: (petId: string, state: PetStateId) => void;
  removeLine: (petId: string, state: PetStateId, lineId: string) => void;
  setPetDialogueCatalog: (petId: string, catalog: DialogueCatalog) => void;
  resetPetDialogue: (petId: string) => void;
  hydrateFromStorage: () => void;
};

const isBrowser = () => typeof window !== "undefined";

const cloneLine = (line: DialogueLine): DialogueLine => ({ ...line });

const cloneCatalog = (catalog: DialogueCatalog): DialogueCatalog => ({
  petId: catalog.petId,
  lines: Object.fromEntries(
    Object.entries(catalog.lines).map(([state, lines]) => [
      state,
      lines?.map(cloneLine) ?? []
    ])
  ) as DialogueCatalog["lines"]
});

const cloneCatalogs = (
  catalogsByPetId: Record<string, DialogueCatalog>
): Record<string, DialogueCatalog> =>
  Object.fromEntries(
    Object.entries(catalogsByPetId).map(([petId, catalog]) => [petId, cloneCatalog(catalog)])
  );

const readStoredCatalogs = (): Record<string, DialogueCatalog> | undefined => {
  if (!isBrowser()) {
    return undefined;
  }

  const rawValue = window.localStorage.getItem(storageKey);
  if (!rawValue) {
    return undefined;
  }

  try {
    return JSON.parse(rawValue) as Record<string, DialogueCatalog>;
  } catch {
    return undefined;
  }
};

const getInitialCatalogs = (): Record<string, DialogueCatalog> => ({
  ...createDefaultDialogueCatalogs(),
  ...(readStoredCatalogs() ?? {})
});

const postCatalogUpdate = () => {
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

const writeStoredCatalogs = (catalogsByPetId: Record<string, DialogueCatalog>) => {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(storageKey, JSON.stringify(catalogsByPetId));
  postCatalogUpdate();
};

const getCatalogWithFallback = (
  catalogsByPetId: Record<string, DialogueCatalog>,
  petId: string
): DialogueCatalog => {
  const defaults = createDefaultDialogueCatalogs();
  const catalog = catalogsByPetId[petId] ?? defaults[petId] ?? defaults[defaultPetId];

  return catalog.petId === petId
    ? catalog
    : {
        ...cloneCatalog(catalog),
        petId
      };
};

const normalizeImportedLine = (
  petId: string,
  state: PetStateId,
  line: Partial<DialogueLine>,
  index: number
): DialogueLine => ({
  id: line.id?.trim() || `${petId}-${state}-import-${Date.now()}-${index}`,
  text: line.text?.trim() || "你好呀。",
  state,
  weight: Number.isFinite(line.weight) ? Number(line.weight) : 1
});

const normalizeImportedCatalog = (petId: string, catalog: DialogueCatalog): DialogueCatalog => ({
  petId,
  lines: Object.fromEntries(
    Object.entries(catalog.lines ?? {}).map(([state, lines]) => [
      state,
      (Array.isArray(lines) ? lines : []).map((line, index) =>
        normalizeImportedLine(petId, state, line, index)
      )
    ])
  ) as DialogueCatalog["lines"]
});

const updateCatalog = (
  catalogsByPetId: Record<string, DialogueCatalog>,
  petId: string,
  updater: (catalog: DialogueCatalog) => DialogueCatalog
): Record<string, DialogueCatalog> => ({
  ...catalogsByPetId,
  [petId]: updater(cloneCatalog(getCatalogWithFallback(catalogsByPetId, petId)))
});

export const dialogueCatalogEvents = {
  storageKey,
  localEventName,
  channelName
} as const;

export const useDialogueCatalogStore = create<DialogueCatalogState>((set, get) => ({
  catalogsByPetId: getInitialCatalogs(),
  revision: 0,
  getLines: (petId, state) => {
    const catalog = getCatalogWithFallback(get().catalogsByPetId, petId);
    return catalog.lines[state] ?? catalog.lines[PetRenderState.Idle] ?? [];
  },
  updateLineText: (petId, state, lineId, text) =>
    set((store) => {
      const catalogsByPetId = updateCatalog(store.catalogsByPetId, petId, (catalog) => ({
        ...catalog,
        lines: {
          ...catalog.lines,
          [state]: (catalog.lines[state] ?? []).map((line) =>
            line.id === lineId ? { ...line, text } : line
          )
        }
      }));

      writeStoredCatalogs(catalogsByPetId);
      return { catalogsByPetId, revision: store.revision + 1 };
    }),
  addLine: (petId, state) =>
    set((store) => {
      const catalogsByPetId = updateCatalog(store.catalogsByPetId, petId, (catalog) => ({
        ...catalog,
        lines: {
          ...catalog.lines,
          [state]: [
            ...(catalog.lines[state] ?? []),
            {
              id: `${petId}-${state}-${Date.now()}`,
              text: "New line",
              state,
              weight: 1
            }
          ]
        }
      }));

      writeStoredCatalogs(catalogsByPetId);
      return { catalogsByPetId, revision: store.revision + 1 };
    }),
  removeLine: (petId, state, lineId) =>
    set((store) => {
      const catalogsByPetId = updateCatalog(store.catalogsByPetId, petId, (catalog) => ({
        ...catalog,
        lines: {
          ...catalog.lines,
          [state]: (catalog.lines[state] ?? []).filter((line) => line.id !== lineId)
        }
      }));

      writeStoredCatalogs(catalogsByPetId);
      return { catalogsByPetId, revision: store.revision + 1 };
    }),
  setPetDialogueCatalog: (petId, catalog) =>
    set((store) => {
      const catalogsByPetId = {
        ...store.catalogsByPetId,
        [petId]: normalizeImportedCatalog(petId, catalog)
      };

      writeStoredCatalogs(catalogsByPetId);
      return { catalogsByPetId, revision: store.revision + 1 };
    }),
  resetPetDialogue: (petId) =>
    set((store) => {
      const defaults = createDefaultDialogueCatalogs();
      const defaultCatalog = defaults[petId] ?? defaults[defaultPetId];
      const catalogsByPetId = {
        ...store.catalogsByPetId,
        [petId]: {
          ...cloneCatalog(defaultCatalog),
          petId
        }
      };

      writeStoredCatalogs(catalogsByPetId);
      return { catalogsByPetId, revision: store.revision + 1 };
    }),
  hydrateFromStorage: () =>
    set((store) => ({
      catalogsByPetId: getInitialCatalogs(),
      revision: store.revision + 1
    }))
}));
