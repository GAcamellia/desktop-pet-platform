import { PetRenderState, type PetCustomState, type PetManifest, type PetStateId } from "./types";

export const builtInPetStates = [
  PetRenderState.Idle,
  PetRenderState.Walk,
  PetRenderState.Sleep,
  PetRenderState.Happy,
  PetRenderState.Angry,
  PetRenderState.Dragged
] as const;

export const builtInPetStateLabels: Record<(typeof builtInPetStates)[number], string> = {
  [PetRenderState.Idle]: "待机",
  [PetRenderState.Walk]: "走动",
  [PetRenderState.Sleep]: "睡觉",
  [PetRenderState.Happy]: "开心",
  [PetRenderState.Angry]: "生气",
  [PetRenderState.Dragged]: "拖拽"
};

export type PetStateOwner = Pick<PetManifest, "customStates">;

export type PetStateOption = {
  id: PetStateId;
  label: string;
  builtIn: boolean;
};

export const getPetStateOptions = (owner?: PetStateOwner): PetStateOption[] => [
  ...builtInPetStates.map((state) => ({
    id: state,
    label: builtInPetStateLabels[state],
    builtIn: true
  })),
  ...(owner?.customStates ?? []).map((state) => ({
    id: state.id,
    label: state.label,
    builtIn: false
  }))
];

export const getPetStateLabel = (state: PetStateId, owner?: PetStateOwner): string =>
  builtInPetStateLabels[state as PetRenderState] ??
  owner?.customStates?.find((customState) => customState.id === state)?.label ??
  state;

export const createCustomPetState = (
  label: string,
  existingStates: readonly PetCustomState[] = []
): PetCustomState => {
  const existingIds = new Set([
    ...Object.values(PetRenderState),
    ...existingStates.map((state) => state.id)
  ]);
  let id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

  while (existingIds.has(id)) {
    id = `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  }

  return {
    id,
    label: label.trim() || "自定义状态",
    createdAtMs: Date.now()
  };
};
