import { create } from "zustand";
import { DialogueTrigger, type ActiveDialogue } from "../dialogue/types";
import type { PetStateId } from "../pet/types";

type ShowDialogueInput = {
  petId: string;
  text: string;
  state: PetStateId;
  trigger: DialogueTrigger;
  nowMs: number;
};

type DialogueStore = {
  activeDialogue: ActiveDialogue | undefined;
  lastShownAtMs: number;
  showDialogue: (dialogue: ShowDialogueInput) => void;
  hideDialogue: (dialogueId?: string) => void;
};

export const useDialogueStore = create<DialogueStore>((set) => ({
  activeDialogue: undefined,
  lastShownAtMs: 0,
  showDialogue: (dialogue) =>
    set({
      activeDialogue: {
        id: `${dialogue.petId}-${dialogue.state}-${dialogue.nowMs}`,
        petId: dialogue.petId,
        text: dialogue.text,
        state: dialogue.state,
        trigger: dialogue.trigger,
        createdAtMs: dialogue.nowMs
      },
      lastShownAtMs: dialogue.nowMs
    }),
  hideDialogue: (dialogueId) =>
    set((store) => {
      if (dialogueId && store.activeDialogue?.id !== dialogueId) {
        return store;
      }

      return {
        ...store,
        activeDialogue: undefined
      };
    })
}));
