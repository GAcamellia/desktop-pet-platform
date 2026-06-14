import { useEffect } from "react";
import { petStateMachineConfig } from "../pet/stateMachine/petStateMachineConfig";
import { usePetStateMachineStore } from "../store/petStateMachineStore";

export const usePetStateMachine = () => {
  const currentState = usePetStateMachineStore((store) => store.currentState);
  const previousState = usePetStateMachineStore((store) => store.previousState);
  const changedAtMs = usePetStateMachineStore((store) => store.changedAtMs);
  const isDragging = usePetStateMachineStore((store) => store.isDragging);
  const tick = usePetStateMachineStore((store) => store.tick);

  useEffect(() => {
    const intervalId = window.setInterval(tick, petStateMachineConfig.tickIntervalMs);
    return () => window.clearInterval(intervalId);
  }, [tick]);

  return {
    currentState,
    previousState,
    changedAtMs,
    isDragging
  };
};
