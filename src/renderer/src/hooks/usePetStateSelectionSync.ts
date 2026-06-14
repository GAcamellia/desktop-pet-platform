import { useEffect } from "react";
import { subscribePetStateSelection } from "../pet/stateMachine/stateSelectionBus";
import { usePetStateMachineStore } from "../store/petStateMachineStore";

export const usePetStateSelectionSync = (): void => {
  const forceState = usePetStateMachineStore((store) => store.forceState);

  useEffect(() => {
    return subscribePetStateSelection(forceState);
  }, [forceState]);
};
