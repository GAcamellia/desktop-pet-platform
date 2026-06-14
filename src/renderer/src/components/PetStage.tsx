import type { CSSProperties, MouseEvent, PointerEvent, ReactElement } from "react";
import { useEffect, useRef, useState } from "react";
import { petWindowUiConfig } from "../config/petWindowConfig";
import { DialogueBubble } from "../dialogue/components/DialogueBubble";
import { useDialogueSystem } from "../hooks/useDialogueSystem";
import { usePetMousePassthrough } from "../hooks/usePetMousePassthrough";
import { usePetStateMachine } from "../hooks/usePetStateMachine";
import { useWindowDrag } from "../hooks/useWindowDrag";
import { PetRenderer } from "../pet/components/PetRenderer";
import { getDefaultPet } from "../pet/registry";
import { usePetDesktopLayoutStore } from "../store/petDesktopLayoutStore";
import { usePetStore } from "../store/petStore";
import { PetStageControls } from "./PetStageControls";

type PetStageStyle = CSSProperties & {
  "--pet-controls-gap-x": string;
  "--pet-controls-offset-y": string;
};

const controlsRevealSelector = [".pet-renderer", ".pet-stage__controls"].join(",");
const controlsHideDelayMs = 600;

const shouldRevealControls = (target: EventTarget | null): boolean =>
  target instanceof Element && Boolean(target.closest(controlsRevealSelector));

export const PetStage = (): ReactElement => {
  const stateMachine = usePetStateMachine();
  const dialogue = useDialogueSystem();
  const drag = useWindowDrag();
  const passthrough = usePetMousePassthrough();
  const activePetId = usePetStore((store) => store.activePetId);
  usePetStore((store) => store.revision);
  const petSizeScale = usePetStore((store) => store.petSizeScale);
  const controlsGapX = usePetDesktopLayoutStore((store) => store.controlsGapX);
  const controlsOffsetY = usePetDesktopLayoutStore((store) => store.controlsOffsetY);
  const controlsDisplayMode = usePetDesktopLayoutStore((store) => store.controlsDisplayMode);
  const [areControlsRevealed, setAreControlsRevealed] = useState(false);
  const hideControlsTimeoutRef = useRef<number | undefined>(undefined);
  const activePet = usePetStore.getState().getPetById(activePetId) ?? getDefaultPet();
  const petStageStyle: PetStageStyle = {
    "--pet-controls-gap-x": `${controlsGapX}`,
    "--pet-controls-offset-y": `${controlsOffsetY}`
  };
  const stageClassName = [
    "pet-stage",
    drag.isDragging ? "pet-stage--dragging" : "",
    controlsDisplayMode === "hover" ? "pet-stage--controls-on-hover" : "",
    areControlsRevealed ? "pet-stage--controls-revealed" : ""
  ]
    .filter(Boolean)
    .join(" ");

  useEffect(
    () => () => {
      if (hideControlsTimeoutRef.current) {
        window.clearTimeout(hideControlsTimeoutRef.current);
      }
    },
    []
  );

  const revealControls = () => {
    if (hideControlsTimeoutRef.current) {
      window.clearTimeout(hideControlsTimeoutRef.current);
      hideControlsTimeoutRef.current = undefined;
    }

    setAreControlsRevealed(true);
  };

  const hideControlsSoon = () => {
    if (hideControlsTimeoutRef.current) {
      return;
    }

    hideControlsTimeoutRef.current = window.setTimeout(() => {
      setAreControlsRevealed(false);
      hideControlsTimeoutRef.current = undefined;
    }, controlsHideDelayMs);
  };

  const updateControlsReveal = (target: EventTarget | null) => {
    if (controlsDisplayMode !== "hover") {
      setAreControlsRevealed(false);
      return;
    }

    if (shouldRevealControls(target)) {
      revealControls();
      return;
    }

    hideControlsSoon();
  };

  const onMouseMove = (event: MouseEvent<HTMLElement>) => {
    passthrough.onMouseMove(event);
    updateControlsReveal(event.target);
  };

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    passthrough.onPointerDown(event);
    updateControlsReveal(event.target);

    if (!(event.target as Element | null)?.closest(".pet-renderer")) {
      return;
    }

    drag.onPointerDown(event);
  };

  const onPointerLeave = () => {
    passthrough.onPointerLeave();
    if (hideControlsTimeoutRef.current) {
      window.clearTimeout(hideControlsTimeoutRef.current);
      hideControlsTimeoutRef.current = undefined;
    }
    setAreControlsRevealed(false);
  };

  return (
    <main
      aria-label={petWindowUiConfig.stageLabel}
      className={stageClassName}
      style={petStageStyle}
      onPointerCancel={drag.onPointerCancel}
      onMouseMove={onMouseMove}
      onPointerDown={onPointerDown}
      onPointerLeave={onPointerLeave}
      onPointerMove={drag.onPointerMove}
      onPointerUp={drag.onPointerUp}
    >
      <div className="pet-stage__pet-anchor">
        <DialogueBubble dialogue={dialogue.activeDialogue} />
        <PetRenderer
          displayScale={petSizeScale}
          pet={activePet}
          state={stateMachine.currentState}
        />
        <PetStageControls />
      </div>
    </main>
  );
};
