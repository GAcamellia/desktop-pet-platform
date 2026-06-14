import { useCallback, useRef } from "react";
import {
  PetStateMachineEventType,
  type PetStateMachineEvent
} from "../pet/stateMachine/petStateMachine";
import { petStateMachineConfig } from "../pet/stateMachine/petStateMachineConfig";
import { PetEmotionInteraction, usePetEmotionStore } from "../store/petEmotionStore";
import { usePetStateMachineStore } from "../store/petStateMachineStore";

type WindowDragHandlers = {
  isDragging: boolean;
  onPointerDown: (event: React.PointerEvent<HTMLElement>) => void;
  onPointerMove: (event: React.PointerEvent<HTMLElement>) => void;
  onPointerUp: (event: React.PointerEvent<HTMLElement>) => void;
  onPointerCancel: (event: React.PointerEvent<HTMLElement>) => void;
};

const toDragPoint = (event: React.PointerEvent<HTMLElement>) => ({
  screenX: event.screenX,
  screenY: event.screenY
});

export const useWindowDrag = (): WindowDragHandlers => {
  const isDragging = usePetStateMachineStore((store) => store.isDragging);
  const dispatch = usePetStateMachineStore((store) => store.dispatch);
  const applyEmotionInteraction = usePetEmotionStore((store) => store.applyInteraction);
  const resetTimer = useRef<number | undefined>(undefined);
  const activeDragRef = useRef(false);

  const clearResetTimer = useCallback(() => {
    if (resetTimer.current) {
      window.clearTimeout(resetTimer.current);
      resetTimer.current = undefined;
    }
  }, []);

  const finishDrag = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (!activeDragRef.current) {
        return;
      }

      activeDragRef.current = false;
      event.currentTarget.releasePointerCapture(event.pointerId);
      window.desktopPetWindow?.endDrag();
      applyEmotionInteraction(PetEmotionInteraction.DragEnd);
      clearResetTimer();
      resetTimer.current = window.setTimeout(() => {
        dispatch({
          type: PetStateMachineEventType.DragEnd,
          nowMs: Date.now()
        } satisfies PetStateMachineEvent);
      }, petStateMachineConfig.dragReleaseDelayMs);
    },
    [applyEmotionInteraction, clearResetTimer, dispatch]
  );

  return {
    isDragging,
    onPointerDown: (event) => {
      if (event.button !== 0) {
        return;
      }

      clearResetTimer();
      activeDragRef.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      dispatch({
        type: PetStateMachineEventType.DragStart,
        nowMs: Date.now()
      });
      applyEmotionInteraction(PetEmotionInteraction.DragStart);
      void window.desktopPetWindow?.startDrag(toDragPoint(event));
    },
    onPointerMove: (event) => {
      if (!activeDragRef.current) {
        return;
      }

      window.desktopPetWindow?.moveDrag(toDragPoint(event));
    },
    onPointerUp: finishDrag,
    onPointerCancel: finishDrag
  };
};
