import type { DialogueCatalog, DialogueLine } from "../../dialogue/types";
import { getPetStateOptions } from "../stateOptions";
import type { PetManifest, PetSeries, PetStateId } from "../types";
import { useDialogueCatalogStore } from "../../store/dialogueCatalogStore";
import { usePetPersonalityStore } from "../../store/petPersonalityStore";
import { defaultSeriesId, usePetStore } from "../../store/petStore";

const petPackSchema = "desktop-pet-platform.pet-pack";
const petPackVersion = 1;

export type PetPackScope = "pet" | "series";

export type PetPackBundle = {
  schema: typeof petPackSchema;
  version: typeof petPackVersion;
  exportedAtMs: number;
  scope: PetPackScope;
  series: PetSeries[];
  pets: PetManifest[];
  dialogueCatalogsByPetId: Record<string, DialogueCatalog>;
  personalitiesByPetId: Record<string, string>;
};

export type PetPackImportResult = {
  seriesCount: number;
  petCount: number;
  petNames: string[];
};

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);

const createId = (prefix: string): string =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const createUniqueName = (
  name: string,
  existingNames: Set<string>,
  fallback: string
): string => {
  const baseName = name.trim() || fallback;
  if (!existingNames.has(baseName)) {
    existingNames.add(baseName);
    return baseName;
  }

  let index = 1;
  let candidate = `${baseName}（导入）`;
  while (existingNames.has(candidate)) {
    index += 1;
    candidate = `${baseName}（导入 ${index}）`;
  }

  existingNames.add(candidate);
  return candidate;
};

const createExportCatalog = (pet: PetManifest): DialogueCatalog => {
  const dialogueStore = useDialogueCatalogStore.getState();

  return {
    petId: pet.id,
    lines: Object.fromEntries(
      getPetStateOptions(pet).map((state) => [
        state.id,
        dialogueStore.getLines(pet.id, state.id).map((line) => ({ ...line }))
      ])
    ) as DialogueCatalog["lines"]
  };
};

const createExportFileName = (bundle: PetPackBundle): string => {
  const subject =
    bundle.scope === "pet"
      ? bundle.pets[0]?.name ?? "pet"
      : bundle.series[0]?.name ?? "series";
  const safeSubject = subject.replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, "-");
  return `desktop-pet-${safeSubject}-${new Date(bundle.exportedAtMs)
    .toISOString()
    .slice(0, 10)}.json`;
};

const isPetManifestLike = (value: unknown): value is PetManifest =>
  isRecord(value) &&
  typeof value.id === "string" &&
  typeof value.name === "string" &&
  typeof value.species === "string" &&
  typeof value.seriesId === "string" &&
  isRecord(value.size) &&
  isRecord(value.palette) &&
  Array.isArray(value.layers);

const isPetSeriesLike = (value: unknown): value is PetSeries =>
  isRecord(value) &&
  typeof value.id === "string" &&
  typeof value.name === "string" &&
  typeof value.createdAtMs === "number";

const assertPetPackBundle = (value: unknown): PetPackBundle => {
  if (!isRecord(value)) {
    throw new Error("导入失败：文件不是有效的宠物包。");
  }

  if (value.schema !== petPackSchema || value.version !== petPackVersion) {
    throw new Error("导入失败：宠物包版本不兼容。");
  }

  if (!Array.isArray(value.pets) || value.pets.length === 0) {
    throw new Error("导入失败：宠物包里没有宠物。");
  }

  if (!value.pets.every(isPetManifestLike)) {
    throw new Error("导入失败：宠物数据格式不正确。");
  }

  if (!Array.isArray(value.series) || !value.series.every(isPetSeriesLike)) {
    throw new Error("导入失败：系列数据格式不正确。");
  }

  return value as PetPackBundle;
};

const createImportedLine = (
  petId: string,
  state: PetStateId,
  line: DialogueLine,
  index: number
): DialogueLine => ({
  ...line,
  id: `${petId}-${state}-import-${Date.now()}-${index}`,
  state
});

const createImportedCatalog = (
  sourceCatalog: DialogueCatalog | undefined,
  sourcePetId: string,
  importedPetId: string
): DialogueCatalog | undefined => {
  if (!sourceCatalog) {
    return undefined;
  }

  return {
    petId: importedPetId,
    lines: Object.fromEntries(
      Object.entries(sourceCatalog.lines ?? {}).map(([state, lines]) => [
        state,
        (lines ?? []).map((line, index) =>
          createImportedLine(importedPetId, state, line, index)
        )
      ])
    ) as DialogueCatalog["lines"]
  };
};

export const createPetPackBundle = (
  scope: PetPackScope,
  targetId: string
): PetPackBundle | undefined => {
  const petStore = usePetStore.getState();
  const allSeries = petStore.getAllSeries();
  const targetPet = scope === "pet" ? petStore.getPetById(targetId) : undefined;
  const pets: PetManifest[] =
    scope === "pet" ? (targetPet ? [targetPet] : []) : petStore.getPetsBySeries(targetId);

  if (pets.length === 0) {
    return undefined;
  }

  const petSeriesIds = new Set(pets.map((pet) => pet.seriesId));
  const series = allSeries.filter((item) => petSeriesIds.has(item.id));
  const dialogueCatalogsByPetId = Object.fromEntries(
    pets.map((pet) => [pet.id, createExportCatalog(pet)])
  );
  const personalityStore = usePetPersonalityStore.getState();
  const personalitiesByPetId = Object.fromEntries(
    pets.map((pet) => [pet.id, personalityStore.getPersonality(pet)])
  );

  return {
    schema: petPackSchema,
    version: petPackVersion,
    exportedAtMs: Date.now(),
    scope,
    series,
    pets: pets.map(clone),
    dialogueCatalogsByPetId,
    personalitiesByPetId
  };
};

export const downloadPetPackBundle = (bundle: PetPackBundle): void => {
  const blob = new Blob([JSON.stringify(bundle, null, 2)], {
    type: "application/json;charset=utf-8"
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = createExportFileName(bundle);
  anchor.click();
  URL.revokeObjectURL(url);
};

export const parsePetPackBundle = (text: string): PetPackBundle => {
  try {
    return assertPetPackBundle(JSON.parse(text) as unknown);
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }

    throw new Error("导入失败：无法读取这个宠物包。");
  }
};

export const importPetPackBundle = (bundle: PetPackBundle): PetPackImportResult => {
  const petStore = usePetStore.getState();
  const dialogueStore = useDialogueCatalogStore.getState();
  const personalityStore = usePetPersonalityStore.getState();
  const existingPetIds = new Set(petStore.getAllPets().map((pet) => pet.id));
  const existingPetNames = new Set(petStore.getAllPets().map((pet) => pet.name));
  const existingSeriesNames = new Set(petStore.getAllSeries().map((series) => series.name));
  const seriesIdMap = new Map<string, string>();

  bundle.series.forEach((series) => {
    const importedSeriesName = createUniqueName(
      series.name,
      existingSeriesNames,
      "导入系列"
    );
    const importedSeriesId = petStore.addSeries(importedSeriesName);
    seriesIdMap.set(series.id, importedSeriesId);
  });

  const fallbackSeriesId =
    seriesIdMap.values().next().value ?? petStore.activeSeriesId ?? defaultSeriesId;
  const importedPetNames: string[] = [];

  bundle.pets.forEach((pet) => {
    let importedPetId = createId("pet-import");
    while (existingPetIds.has(importedPetId)) {
      importedPetId = createId("pet-import");
    }
    existingPetIds.add(importedPetId);

    const importedPet: PetManifest = {
      ...clone(pet),
      id: importedPetId,
      name: createUniqueName(pet.name, existingPetNames, "导入宠物"),
      seriesId: seriesIdMap.get(pet.seriesId) ?? fallbackSeriesId
    };

    petStore.addCustomPet(importedPet);
    importedPetNames.push(importedPet.name);

    const importedCatalog = createImportedCatalog(
      bundle.dialogueCatalogsByPetId[pet.id],
      pet.id,
      importedPet.id
    );
    if (importedCatalog) {
      dialogueStore.setPetDialogueCatalog(importedPet.id, importedCatalog);
    }

    const personality = bundle.personalitiesByPetId[pet.id];
    if (personality) {
      personalityStore.setPersonality(importedPet, personality);
    }
  });

  return {
    seriesCount: seriesIdMap.size,
    petCount: importedPetNames.length,
    petNames: importedPetNames
  };
};
