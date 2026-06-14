import { useEffect, useRef } from "react";
import { resolveDialogueTextWithAiFallback } from "../aiDialogue/requestAiDialogue";
import { dialogueConfig } from "../dialogue/dialogueConfig";
import { chooseDialogueLine } from "../dialogue/resolveDialogue";
import { DialogueTrigger } from "../dialogue/types";
import { useAiDialogueSettingsStore } from "../store/aiDialogueSettingsStore";
import { useDialogueCatalogStore } from "../store/dialogueCatalogStore";
import { usePetEmotionStore } from "../store/petEmotionStore";
import { usePetPersonalityStore } from "../store/petPersonalityStore";
import { useDialogueStore } from "../store/dialogueStore";
import { usePetStateMachineStore } from "../store/petStateMachineStore";
import { usePetStore } from "../store/petStore";

export const useDialogueSystem = () => {
  const activePetId = usePetStore((store) => store.activePetId);
  const currentState = usePetStateMachineStore((store) => store.currentState);
  const changedAtMs = usePetStateMachineStore((store) => store.changedAtMs);
  const activeDialogue = useDialogueStore((store) => store.activeDialogue);
  const lastShownAtMs = useDialogueStore((store) => store.lastShownAtMs);
  const dialogueRevision = useDialogueCatalogStore((store) => store.revision);
  const showDialogue = useDialogueStore((store) => store.showDialogue);
  const hideDialogue = useDialogueStore((store) => store.hideDialogue);
  const lastStateKey = useRef("");

  useEffect(() => {
    const stateKey = `${activePetId}-${currentState}-${changedAtMs}`;
    if (lastStateKey.current === stateKey) {
      return;
    }

    lastStateKey.current = stateKey;

    const nowMs = Date.now();
    const elapsedSinceLastDialogue = nowMs - lastShownAtMs;
    const delayMs =
      lastShownAtMs === 0 ? dialogueConfig.initialDelayMs : dialogueConfig.stateChangeDelayMs;
    const waitForCooldownMs = Math.max(0, dialogueConfig.minimumIntervalMs - elapsedSinceLastDialogue);

    let isCancelled = false;

    const timeoutId = window.setTimeout(() => {
      void (async () => {
        const pet = usePetStore.getState().getPetById(activePetId);
        const aiSettings = useAiDialogueSettingsStore.getState();
        const lines = useDialogueCatalogStore.getState().getLines(activePetId, currentState);
        const line = chooseDialogueLine(lines);
        const fallbackText = line?.text;

        if (pet || fallbackText) {
          const dialogueText = pet
            ? await resolveDialogueTextWithAiFallback(
                aiSettings,
                {
                  pet,
                  state: currentState,
                  trigger: DialogueTrigger.StateEntered,
                  emotion: usePetEmotionStore.getState(),
                  personality: usePetPersonalityStore.getState().getPersonality(pet)
                },
                fallbackText
              )
            : fallbackText;

          if (isCancelled) {
            return;
          }

          if (dialogueText) {
            showDialogue({
              petId: activePetId,
              text: dialogueText,
              state: currentState,
              trigger: DialogueTrigger.StateEntered,
              nowMs: Date.now()
            });
          }
        }
      })();
    }, delayMs + waitForCooldownMs);

    return () => {
      isCancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [activePetId, changedAtMs, currentState, dialogueRevision, lastShownAtMs, showDialogue]);

  useEffect(() => {
    if (!activeDialogue) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      hideDialogue(activeDialogue.id);
    }, dialogueConfig.visibleDurationMs);

    return () => window.clearTimeout(timeoutId);
  }, [activeDialogue, hideDialogue]);

  return {
    activeDialogue
  };
};
