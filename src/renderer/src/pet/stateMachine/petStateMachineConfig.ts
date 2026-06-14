import { PetRenderState, type PetStateId } from "../types";

export type PetStateTransition = {
  state: PetStateId;
  weight: number;
};

export type PetStateRule = {
  minDurationMs: number;
  transitions: PetStateTransition[];
};

export const petStateMachineConfig = {
  tickIntervalMs: 1200,
  dragReleaseDelayMs: 180,
  states: {
    [PetRenderState.Idle]: {
      minDurationMs: 14000,
      transitions: [
        { state: PetRenderState.Walk, weight: 3 },
        { state: PetRenderState.Sleep, weight: 1 },
        { state: PetRenderState.Idle, weight: 4 }
      ]
    },
    [PetRenderState.Walk]: {
      minDurationMs: 9000,
      transitions: [
        { state: PetRenderState.Idle, weight: 6 },
        { state: PetRenderState.Sleep, weight: 1 }
      ]
    },
    [PetRenderState.Sleep]: {
      minDurationMs: 18000,
      transitions: [
        { state: PetRenderState.Idle, weight: 6 },
        { state: PetRenderState.Walk, weight: 1 }
      ]
    },
    [PetRenderState.Dragged]: {
      minDurationMs: 0,
      transitions: [{ state: PetRenderState.Idle, weight: 1 }]
    }
  } satisfies Record<
    PetRenderState.Idle | PetRenderState.Walk | PetRenderState.Sleep | PetRenderState.Dragged,
    PetStateRule
  >
} as const;
