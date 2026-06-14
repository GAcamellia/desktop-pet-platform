import type { MouseEvent, PointerEvent, ReactElement } from "react";
import { useState } from "react";
import { Cookie, Gamepad2, HeartHandshake, Moon, Settings, Sparkles } from "lucide-react";
import { resolveDialogueTextWithAiFallback } from "../aiDialogue/requestAiDialogue";
import { DialogueTrigger } from "../dialogue/types";
import { getDefaultPet } from "../pet/registry";
import { useAiDialogueSettingsStore } from "../store/aiDialogueSettingsStore";
import { useDialogueStore } from "../store/dialogueStore";
import { PetEmotionInteraction, usePetEmotionStore } from "../store/petEmotionStore";
import { usePetPersonalityStore } from "../store/petPersonalityStore";
import { usePetStateMachineStore } from "../store/petStateMachineStore";
import { usePetStore } from "../store/petStore";

const stopStageDrag = (event: PointerEvent<HTMLDivElement>) => {
  event.stopPropagation();
};

const openControlPanel = (event: MouseEvent<HTMLButtonElement>) => {
  event.stopPropagation();
  void window.desktopPetWindow?.openControlPanel();
};

const quickActions = [
  {
    label: "喂点心",
    text: "收到小点心啦。",
    interaction: PetEmotionInteraction.Treat,
    icon: Cookie
  },
  {
    label: "陪玩",
    text: "一起玩一会儿。",
    interaction: PetEmotionInteraction.Play,
    icon: Gamepad2
  },
  {
    label: "安抚",
    text: "摸摸，舒服多了。",
    interaction: PetEmotionInteraction.Comfort,
    icon: HeartHandshake
  },
  {
    label: "休息",
    text: "我先小睡一下。",
    interaction: PetEmotionInteraction.Rest,
    icon: Moon
  }
] as const;

export const PetStageControls = (): ReactElement => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const activePetId = usePetStore((store) => store.activePetId);
  const currentState = usePetStateMachineStore((store) => store.currentState);
  const applyEmotionInteraction = usePetEmotionStore((store) => store.applyInteraction);
  const showDialogue = useDialogueStore((store) => store.showDialogue);
  const controlsClassName = isMenuOpen
    ? "pet-stage__controls pet-stage__controls--open"
    : "pet-stage__controls";

  const runQuickAction = async (
    event: MouseEvent<HTMLButtonElement>,
    action: (typeof quickActions)[number]
  ) => {
    event.stopPropagation();
    applyEmotionInteraction(action.interaction);
    const pet = usePetStore.getState().getPetById(activePetId) ?? getDefaultPet();
    const aiSettings = useAiDialogueSettingsStore.getState();
    const text = await resolveDialogueTextWithAiFallback(
      aiSettings,
      {
        pet,
        state: currentState,
        trigger: DialogueTrigger.Manual,
        emotion: usePetEmotionStore.getState(),
        personality: usePetPersonalityStore.getState().getPersonality(pet),
        interactionLabel: action.label
      },
      action.text
    );

    if (!text) {
      setIsMenuOpen(false);
      return;
    }

    showDialogue({
      petId: activePetId,
      text,
      state: currentState,
      trigger: DialogueTrigger.Manual,
      nowMs: Date.now()
    });
    setIsMenuOpen(false);
  };

  return (
    <div className={controlsClassName} onPointerDown={stopStageDrag}>
      <button
        aria-expanded={isMenuOpen}
        aria-label="打开快捷互动"
        className="pet-stage__control-button"
        onClick={(event) => {
          event.stopPropagation();
          setIsMenuOpen((value) => !value);
        }}
        title="快捷互动"
        type="button"
      >
        <Sparkles aria-hidden="true" size={18} strokeWidth={2.2} />
      </button>

      {isMenuOpen ? (
        <div className="pet-stage__quick-actions" role="menu">
          {quickActions.map((action) => {
            const Icon = action.icon;

            return (
              <button
                key={action.interaction}
                onClick={(event) => void runQuickAction(event, action)}
                role="menuitem"
                title={action.label}
                type="button"
              >
                <Icon aria-hidden="true" size={15} strokeWidth={2.2} />
                <span>{action.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      <button
        aria-label="打开后台"
        className="pet-stage__control-button"
        onClick={openControlPanel}
        title="打开后台"
        type="button"
      >
        <Settings aria-hidden="true" size={18} strokeWidth={2.2} />
      </button>
    </div>
  );
};
