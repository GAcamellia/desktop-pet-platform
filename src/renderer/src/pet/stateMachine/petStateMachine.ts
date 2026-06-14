import { petStateMachineConfig, type PetStateTransition } from "./petStateMachineConfig";
import { PetRenderState, type PetStateId } from "../types";

export enum PetStateMachineEventType {
  Tick = "tick",
  DragStart = "drag-start",
  DragEnd = "drag-end",
  ForceState = "force-state"
}

export type PetStateMachineContext = {
  currentState: PetStateId;
  previousState: PetStateId;
  changedAtMs: number;
  isDragging: boolean;
};

export type PetStateMachineEvent =
  | { type: PetStateMachineEventType.Tick; nowMs: number; roll: number }
  | { type: PetStateMachineEventType.DragStart; nowMs: number }
  | { type: PetStateMachineEventType.DragEnd; nowMs: number }
  | { type: PetStateMachineEventType.ForceState; state: PetStateId; nowMs: number };

const autonomousStates = new Set<PetStateId>([
  PetRenderState.Idle,
  PetRenderState.Walk,
  PetRenderState.Sleep,
  PetRenderState.Dragged
]);

const chooseTransition = (
  transitions: readonly PetStateTransition[],
  roll: number
): PetStateId => {
  const totalWeight = transitions.reduce((total, transition) => total + transition.weight, 0);
  const targetWeight = Math.max(0, Math.min(roll, 0.999999)) * totalWeight;
  let cursor = 0;

  for (const transition of transitions) {
    cursor += transition.weight;
    if (targetWeight < cursor) {
      return transition.state;
    }
  }

  return transitions[0]?.state ?? PetRenderState.Idle;
};

const changeState = (
  context: PetStateMachineContext,
  state: PetStateId,
  nowMs: number,
  isDragging = context.isDragging
): PetStateMachineContext => ({
  currentState: state,
  previousState: context.currentState,
  changedAtMs: nowMs,
  isDragging
});

const getRule = (state: PetStateId) => {
  if (!autonomousStates.has(state)) {
    return petStateMachineConfig.states[PetRenderState.Idle];
  }

  return petStateMachineConfig.states[
    state as PetRenderState.Idle | PetRenderState.Walk | PetRenderState.Sleep | PetRenderState.Dragged
  ];
};

export const transitionPetState = (
  context: PetStateMachineContext,
  event: PetStateMachineEvent
): PetStateMachineContext => {
  if (event.type === PetStateMachineEventType.DragStart) {
    return changeState(context, PetRenderState.Dragged, event.nowMs, true);
  }

  if (event.type === PetStateMachineEventType.DragEnd) {
    return changeState(context, PetRenderState.Idle, event.nowMs, false);
  }

  if (event.type === PetStateMachineEventType.ForceState) {
    return changeState(context, event.state, event.nowMs, event.state === PetRenderState.Dragged);
  }

  if (context.isDragging || context.currentState === PetRenderState.Dragged) {
    return context;
  }

  if (!autonomousStates.has(context.currentState)) {
    return context;
  }

  const rule = getRule(context.currentState);
  const elapsedMs = event.nowMs - context.changedAtMs;
  if (elapsedMs < rule.minDurationMs) {
    return context;
  }

  const nextState = chooseTransition(rule.transitions, event.roll);
  if (nextState === context.currentState) {
    return {
      ...context,
      changedAtMs: event.nowMs
    };
  }

  return changeState(context, nextState, event.nowMs);
};
