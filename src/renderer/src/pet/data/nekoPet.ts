import {
  PetEmotion,
  PetExpression,
  PetLayerSlot,
  PetRenderState,
  PetVisualFamily,
  type PetAnimationProfile,
  type PetLayer,
  type PetManifest
} from "../types";

const sharedLayers: PetLayer[] = [
  { id: "neko-shadow", slot: PetLayerSlot.Shadow, zIndex: 0 },
  { id: "neko-body", slot: PetLayerSlot.Body, zIndex: 1 },
  { id: "neko-left-paw", slot: PetLayerSlot.PawLeft, zIndex: 3 },
  { id: "neko-right-paw", slot: PetLayerSlot.PawRight, zIndex: 3 },
  { id: "neko-left-ear", slot: PetLayerSlot.EarLeft, zIndex: 2 },
  { id: "neko-right-ear", slot: PetLayerSlot.EarRight, zIndex: 2 },
  { id: "neko-head", slot: PetLayerSlot.Head, zIndex: 4 },
  { id: "neko-left-eye", slot: PetLayerSlot.EyeLeft, zIndex: 5 },
  { id: "neko-right-eye", slot: PetLayerSlot.EyeRight, zIndex: 5 },
  { id: "neko-muzzle", slot: PetLayerSlot.Muzzle, zIndex: 5 },
  { id: "neko-nose", slot: PetLayerSlot.Nose, zIndex: 6 },
  { id: "neko-mouth", slot: PetLayerSlot.Mouth, zIndex: 6 }
];

const idleAnimation: PetAnimationProfile = {
  state: PetRenderState.Idle,
  durationSeconds: 2.8,
  y: [0, -8, 0],
  rotate: [-2, 2, -2],
  scale: 1,
  repeat: true
};

export const nekoPet: PetManifest = {
  id: "neko",
  name: "Mochi",
  species: "cat",
  seriesId: "default",
  visualFamily: PetVisualFamily.Cat,
  defaultEmotion: PetEmotion.Happy,
  defaultState: PetRenderState.Idle,
  size: {
    widthViewportRatio: 78,
    maxWidthPx: 210,
    aspectRatio: "1 / 1.18"
  },
  palette: {
    furPrimary: "#f2c16e",
    furSecondary: "#c98047",
    furAccent: "#bf714a",
    furLight: "#fff1cf",
    line: "rgb(97 61 43 / 20%)",
    eye: "#34302c",
    muzzle: "rgb(255 250 236 / 78%)",
    shadow: "rgb(42 38 31 / 18%)"
  },
  layers: sharedLayers,
  frames: {
    [PetRenderState.Idle]: {
      state: PetRenderState.Idle,
      emotion: PetEmotion.Happy,
      expression: PetExpression.Soft
    },
    [PetRenderState.Walk]: {
      state: PetRenderState.Walk,
      emotion: PetEmotion.Calm,
      expression: PetExpression.Bright
    },
    [PetRenderState.Sleep]: {
      state: PetRenderState.Sleep,
      emotion: PetEmotion.Sleepy,
      expression: PetExpression.Sleepy
    },
    [PetRenderState.Happy]: {
      state: PetRenderState.Happy,
      emotion: PetEmotion.Happy,
      expression: PetExpression.Bright
    },
    [PetRenderState.Angry]: {
      state: PetRenderState.Angry,
      emotion: PetEmotion.Angry,
      expression: PetExpression.Angry
    },
    [PetRenderState.Dragged]: {
      state: PetRenderState.Dragged,
      emotion: PetEmotion.Calm,
      expression: PetExpression.Squint
    }
  },
  animations: {
    [PetRenderState.Idle]: idleAnimation,
    [PetRenderState.Walk]: {
      state: PetRenderState.Walk,
      durationSeconds: 0.9,
      y: [0, -4, 0],
      rotate: [-4, 4, -4],
      scale: 1,
      repeat: true
    },
    [PetRenderState.Sleep]: {
      state: PetRenderState.Sleep,
      durationSeconds: 3.6,
      y: [2, 6, 2],
      rotate: [0, -1, 0],
      scale: [0.98, 1, 0.98],
      repeat: true
    },
    [PetRenderState.Happy]: {
      state: PetRenderState.Happy,
      durationSeconds: 0.8,
      y: [0, -12, 0],
      rotate: [-3, 3, -3],
      scale: [1, 1.04, 1],
      repeat: true
    },
    [PetRenderState.Angry]: {
      state: PetRenderState.Angry,
      durationSeconds: 0.3,
      y: 0,
      rotate: [-2, 2, -2],
      scale: 1,
      repeat: true
    },
    [PetRenderState.Dragged]: {
      state: PetRenderState.Dragged,
      durationSeconds: 0.18,
      y: 0,
      rotate: 0,
      scale: 1.04,
      repeat: false
    }
  }
};
