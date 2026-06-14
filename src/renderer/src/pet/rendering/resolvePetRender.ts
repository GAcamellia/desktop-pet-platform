import {
  PetExpression,
  PetRenderState,
  type PetAnimationProfile,
  type PetFrame,
  type PetManifest,
  type PetStateId
} from "../types";

const fallbackAnimation: PetAnimationProfile = {
  state: PetRenderState.Idle,
  durationSeconds: 1,
  y: 0,
  rotate: 0,
  scale: 1,
  repeat: false
};

export const resolvePetFrame = (pet: PetManifest, state: PetStateId): PetFrame => {
  const frame = pet.frames[state] ?? pet.frames[pet.defaultState] ?? pet.frames[PetRenderState.Idle];

  if (!frame) {
    return {
      state,
      emotion: pet.defaultEmotion,
      expression: PetExpression.Soft
    };
  }

  return {
    ...frame,
    state
  };
};

export const resolvePetAnimation = (
  pet: PetManifest,
  state: PetStateId
): PetAnimationProfile => {
  return pet.animations[state] ?? pet.animations[pet.defaultState] ?? fallbackAnimation;
};

export const resolveVisibleLayers = (pet: PetManifest, state: PetStateId) => {
  return pet.layers
    .filter((layer) => !layer.visibleIn || layer.visibleIn.includes(state))
    .slice()
    .sort((firstLayer, secondLayer) => firstLayer.zIndex - secondLayer.zIndex);
};
