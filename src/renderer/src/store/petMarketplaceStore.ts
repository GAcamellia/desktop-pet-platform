import { create } from "zustand";

export type MarketplaceEntry = {
  id: string;
  title: string;
  author: string;
  description: string;
  tags: string[];
  version: string;
  coverImageDataUrl?: string;
  bundleJson?: string;
  bundleFileName?: string;
  createdAtMs: number;
  updatedAtMs: number;
};

type MarketplaceEntryInput = {
  title: string;
  author: string;
  description: string;
  tags: string[];
  version: string;
  coverImageDataUrl?: string;
  bundleJson?: string;
  bundleFileName?: string;
};

type PetMarketplaceStore = {
  entriesById: Record<string, MarketplaceEntry>;
  revision: number;
  addEntry: (entry: MarketplaceEntryInput) => string;
  deleteEntry: (entryId: string) => void;
  getEntries: () => MarketplaceEntry[];
};

const marketplaceEntriesStorageKey = "desktop-pet-platform:marketplace-entries";

const isBrowser = () => typeof window !== "undefined";

const createEntryId = (): string =>
  `market-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const readEntries = (): Record<string, MarketplaceEntry> => {
  if (!isBrowser()) {
    return {};
  }

  const rawValue = window.localStorage.getItem(marketplaceEntriesStorageKey);
  if (!rawValue) {
    return {};
  }

  try {
    const parsedValue = JSON.parse(rawValue) as Record<string, MarketplaceEntry>;
    return Object.fromEntries(
      Object.entries(parsedValue)
        .filter(([, entry]) => entry?.id && entry.title)
        .map(([entryId, entry]) => [
          entryId,
          {
            ...entry,
            tags: Array.isArray(entry.tags) ? entry.tags : [],
            createdAtMs: Number.isFinite(entry.createdAtMs) ? entry.createdAtMs : Date.now(),
            updatedAtMs: Number.isFinite(entry.updatedAtMs) ? entry.updatedAtMs : Date.now()
          }
        ])
    );
  } catch {
    return {};
  }
};

const writeEntries = (entriesById: Record<string, MarketplaceEntry>): void => {
  if (!isBrowser()) {
    return;
  }

  window.localStorage.setItem(marketplaceEntriesStorageKey, JSON.stringify(entriesById));
};

const normalizeEntryInput = (entry: MarketplaceEntryInput): MarketplaceEntryInput => ({
  ...entry,
  title: entry.title.trim() || "未命名宠物包",
  author: entry.author.trim() || "本地创作者",
  description: entry.description.trim(),
  version: entry.version.trim() || "1.0.0",
  tags: entry.tags.map((tag) => tag.trim()).filter(Boolean).slice(0, 8)
});

export const usePetMarketplaceStore = create<PetMarketplaceStore>((set, get) => ({
  entriesById: readEntries(),
  revision: 0,
  addEntry: (entry) => {
    const entryId = createEntryId();
    const now = Date.now();
    const normalizedEntry = normalizeEntryInput(entry);

    set((store) => {
      const nextEntriesById = {
        ...store.entriesById,
        [entryId]: {
          id: entryId,
          ...normalizedEntry,
          createdAtMs: now,
          updatedAtMs: now
        }
      };
      writeEntries(nextEntriesById);
      return {
        entriesById: nextEntriesById,
        revision: store.revision + 1
      };
    });

    return entryId;
  },
  deleteEntry: (entryId) =>
    set((store) => {
      if (!store.entriesById[entryId]) {
        return store;
      }

      const nextEntriesById = { ...store.entriesById };
      delete nextEntriesById[entryId];
      writeEntries(nextEntriesById);
      return {
        entriesById: nextEntriesById,
        revision: store.revision + 1
      };
    }),
  getEntries: () =>
    Object.values(get().entriesById).sort(
      (first, second) => second.createdAtMs - first.createdAtMs
    )
}));
