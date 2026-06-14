import { PetRenderState, type PetStateId } from "../pet/types";
import { nekoDialogue } from "./data/nekoDialogue";
import type { DialogueCatalog, DialogueLine } from "./types";

const catalogs = [nekoDialogue] as const satisfies readonly DialogueCatalog[];

export const dialogueRegistry: ReadonlyMap<string, DialogueCatalog> = new Map(
  catalogs.map((catalog) => [catalog.petId, catalog])
);

export const getDialogueLines = (petId: string, state: PetStateId): DialogueLine[] => {
  const catalog = dialogueRegistry.get(petId);
  return catalog?.lines[state] ?? catalog?.lines[PetRenderState.Idle] ?? [];
};

const cloneLine = (line: DialogueLine): DialogueLine => ({ ...line });

export const cloneDialogueCatalog = (catalog: DialogueCatalog): DialogueCatalog => ({
  petId: catalog.petId,
  lines: Object.fromEntries(
    Object.entries(catalog.lines).map(([state, lines]) => [
      state,
      lines?.map(cloneLine) ?? []
    ])
  ) as DialogueCatalog["lines"]
});

export const createDefaultDialogueCatalogs = (): Record<string, DialogueCatalog> =>
  Object.fromEntries(
    Array.from(dialogueRegistry.values()).map((catalog) => [
      catalog.petId,
      cloneDialogueCatalog(catalog)
    ])
  );
