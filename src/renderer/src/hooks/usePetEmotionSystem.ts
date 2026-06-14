import { useEffect, useRef } from "react";
import { petEmotionMeterConfig, petMoodStateMap } from "../emotion/emotionConfig";
import { PetMood } from "../emotion/types";
import { PetRenderState, type PetStateId } from "../pet/types";
import { usePetEmotionStore } from "../store/petEmotionStore";
import { usePetStateMachineStore } from "../store/petStateMachineStore";

const autonomousStates = new Set<PetStateId>([
  PetRenderState.Idle,
  PetRenderState.Walk,
  PetRenderState.Sleep
]);

const temporaryMoodStates = new Set<PetStateId>([PetRenderState.Happy, PetRenderState.Angry]);

export const usePetEmotionSystem = (enabled: boolean): void => {
  const currentState = usePetStateMachineStore((store) => store.currentState);
  const isDragging = usePetStateMachineStore((store) => store.isDragging);
  const forceState = usePetStateMachineStore((store) => store.forceState);
  const mood = usePetEmotionStore((store) => store.mood);
  const tickEmotion = usePetEmotionStore((store) => store.tick);
  const lastAppliedAtMs = useRef(0);
  const temporaryStateTimeoutId = useRef<number | undefined>(undefined);

  useEffect(
    () => () => {
      if (temporaryStateTimeoutId.current) {
        window.clearTimeout(temporaryStateTimeoutId.current);
      }
    },
    []
  );

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      tickEmotion(usePetStateMachineStore.getState().currentState);
    }, petEmotionMeterConfig.tickIntervalMs);

    return () => window.clearInterval(intervalId);
  }, [enabled, tickEmotion]);

  useEffect(() => {
    if (!enabled || isDragging || mood === PetMood.Calm) {
      return undefined;
    }

    const targetState = petMoodStateMap[mood];
    const nowMs = Date.now();
    const canApply =
      targetState &&
      currentState !== targetState &&
      autonomousStates.has(currentState) &&
      nowMs - lastAppliedAtMs.current >= petEmotionMeterConfig.moodStateCooldownMs;

    if (!canApply) {
      return undefined;
    }

    lastAppliedAtMs.current = nowMs;
    forceState(targetState);

    if (!temporaryMoodStates.has(targetState)) {
      return undefined;
    }

    if (temporaryStateTimeoutId.current) {
      window.clearTimeout(temporaryStateTimeoutId.current);
    }

    temporaryStateTimeoutId.current = window.setTimeout(() => {
      const stateMachine = usePetStateMachineStore.getState();
      if (!stateMachine.isDragging && stateMachine.currentState === targetState) {
        stateMachine.forceState(PetRenderState.Idle);
      }
      temporaryStateTimeoutId.current = undefined;
    }, petEmotionMeterConfig.moodStateHoldMs);

    return undefined;
  }, [currentState, enabled, forceState, isDragging, mood]);
};
