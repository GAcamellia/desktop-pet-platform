import { create } from "zustand";
import {
  PetStateMachineEventType,
  transitionPetState,
  type PetStateMachineContext,
  type PetStateMachineEvent
} from "../pet/stateMachine/petStateMachine";
import { PetRenderState, type PetStateId } from "../pet/types";

const createInitialContext = (): PetStateMachineContext => ({
  currentState: PetRenderState.Idle,
  previousState: PetRenderState.Idle,
  changedAtMs: Date.now(),
  isDragging: false
});

type PetStateMachineStore = PetStateMachineContext & {
  dispatch: (event: PetStateMachineEvent) => void;
  tick: () => void;
  forceState: (state: PetStateId) => void;
};

export const usePetStateMachineStore = create<PetStateMachineStore>((set) => ({
  ...createInitialContext(),
  dispatch: (event) => set((context) => transitionPetState(context, event)),
  tick: () =>
    set((context) =>
      transitionPetState(context, {
        type: PetStateMachineEventType.Tick,
        nowMs: Date.now(),
        roll: Math.random()
      })
    ),
  forceState: (state) =>
    set((context) =>
      transitionPetState(context, {
        type: PetStateMachineEventType.ForceState,
        state,
        nowMs: Date.now()
      })
    )
}));
