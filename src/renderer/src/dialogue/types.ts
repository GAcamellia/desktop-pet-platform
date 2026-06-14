import type { PetStateId } from "../pet/types";

export enum DialogueTrigger {
  StateEntered = "state-entered",
  Manual = "manual"
}

export type DialogueLine = {
  id: string;
  text: string;
  state: PetStateId;
  weight: number;
};

export type DialogueCatalog = {
  petId: string;
  lines: Partial<Record<PetStateId, DialogueLine[]>>;
};

export type ActiveDialogue = {
  id: string;
  petId: string;
  text: string;
  state: PetStateId;
  trigger: DialogueTrigger;
  createdAtMs: number;
};
