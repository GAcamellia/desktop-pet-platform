export enum PetRenderState {
  Idle = "idle",
  Walk = "walk",
  Sleep = "sleep",
  Happy = "happy",
  Angry = "angry",
  Dragged = "dragged"
}

export type PetStateId = string;

export enum PetEmotion {
  Happy = "happy",
  Calm = "calm",
  Sleepy = "sleepy",
  Angry = "angry"
}

export enum PetExpression {
  Soft = "soft",
  Bright = "bright",
  Squint = "squint",
  Sleepy = "sleepy",
  Angry = "angry"
}

export enum PetLayerSlot {
  Shadow = "shadow",
  Body = "body",
  PawLeft = "paw-left",
  PawRight = "paw-right",
  EarLeft = "ear-left",
  EarRight = "ear-right",
  Head = "head",
  EyeLeft = "eye-left",
  EyeRight = "eye-right",
  Muzzle = "muzzle",
  Nose = "nose",
  Mouth = "mouth"
}

export enum PetVisualFamily {
  Cat = "cat",
  Dog = "dog",
  Penguin = "penguin",
  Rabbit = "rabbit",
  Bear = "bear",
  Image = "image"
}

export type PetPalette = {
  furPrimary: string;
  furSecondary: string;
  furAccent: string;
  furLight: string;
  line: string;
  eye: string;
  muzzle: string;
  shadow: string;
};

export type PetSize = {
  widthViewportRatio: number;
  maxWidthPx: number;
  aspectRatio: string;
};

export type PetLayer = {
  id: string;
  slot: PetLayerSlot;
  zIndex: number;
  visibleIn?: PetStateId[];
};

export type PetFrame = {
  state: PetStateId;
  emotion: PetEmotion;
  expression: PetExpression;
};

export type PetAnimationProfile = {
  state: PetStateId;
  durationSeconds: number;
  y: number | number[];
  rotate: number | number[];
  scale: number | number[];
  repeat: boolean;
};

export type PetImageAsset = {
  dataUrl: string;
  fileName: string;
  widthPx?: number;
  heightPx?: number;
};

export type PetStateImageAssets = Partial<Record<PetStateId, PetImageAsset>>;

export type PetCustomState = {
  id: PetStateId;
  label: string;
  createdAtMs: number;
};

export type PetSeries = {
  id: string;
  name: string;
  createdAtMs: number;
  builtIn?: boolean;
};

export type PetManifest = {
  id: string;
  name: string;
  species: string;
  seriesId: string;
  visualFamily: PetVisualFamily;
  defaultEmotion: PetEmotion;
  defaultState: PetStateId;
  size: PetSize;
  palette: PetPalette;
  layers: PetLayer[];
  frames: Partial<Record<PetStateId, PetFrame>>;
  animations: Partial<Record<PetStateId, PetAnimationProfile>>;
  imageAsset?: PetImageAsset;
  stateImageAssets?: PetStateImageAssets;
  customStates?: PetCustomState[];
};
