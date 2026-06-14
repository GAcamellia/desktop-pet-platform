import { PetRenderState, type PetStateId } from "../pet/types";
import {
  PetEmotionInteraction,
  PetMood,
  type PetEmotionDelta,
  type PetEmotionMetrics
} from "./types";

export const petEmotionMeterConfig = {
  min: 0,
  max: 100,
  tickIntervalMs: 5000,
  moodStateCooldownMs: 12000,
  moodStateHoldMs: 5200,
  defaults: {
    happiness: 64,
    energy: 72,
    affection: 42,
    stress: 12
  } satisfies PetEmotionMetrics
} as const;

export const petMoodRules = {
  angryStressMin: 72,
  sleepyEnergyMax: 24,
  happyHappinessMin: 72,
  happyAffectionMin: 48
} as const;

export const petMoodLabels: Record<PetMood, string> = {
  [PetMood.Happy]: "开心",
  [PetMood.Calm]: "平静",
  [PetMood.Sleepy]: "困倦",
  [PetMood.Angry]: "闹脾气"
};

export const petMoodDescriptions: Record<PetMood, string> = {
  [PetMood.Happy]: "状态很好，愿意多互动。",
  [PetMood.Calm]: "安安静静地陪在桌面上。",
  [PetMood.Sleepy]: "精力偏低，想小睡一会儿。",
  [PetMood.Angry]: "压力有点高，需要安抚。"
};

export const petEmotionMetricLabels: Record<keyof PetEmotionMetrics, string> = {
  happiness: "心情",
  energy: "精力",
  affection: "亲密",
  stress: "压力"
};

export const petEmotionStateEffects: Partial<Record<PetRenderState, PetEmotionDelta>> = {
  [PetRenderState.Idle]: {
    happiness: -1,
    energy: 1,
    stress: -1
  },
  [PetRenderState.Walk]: {
    happiness: 1,
    energy: -2,
    stress: -1
  },
  [PetRenderState.Sleep]: {
    happiness: 1,
    energy: 6,
    stress: -3
  },
  [PetRenderState.Happy]: {
    happiness: 2,
    energy: -1,
    stress: -2
  },
  [PetRenderState.Angry]: {
    happiness: -1,
    energy: -1,
    stress: -1
  },
  [PetRenderState.Dragged]: {
    energy: -1,
    stress: 3
  }
};

export const petEmotionInteractionEffects: Record<PetEmotionInteraction, PetEmotionDelta> = {
  [PetEmotionInteraction.Treat]: {
    happiness: 12,
    energy: 8,
    affection: 5,
    stress: -4
  },
  [PetEmotionInteraction.Play]: {
    happiness: 10,
    energy: -8,
    affection: 6,
    stress: 3
  },
  [PetEmotionInteraction.Comfort]: {
    happiness: 4,
    affection: 4,
    stress: -16
  },
  [PetEmotionInteraction.Rest]: {
    energy: 16,
    stress: -8
  },
  [PetEmotionInteraction.DragStart]: {
    affection: 1,
    stress: 4
  },
  [PetEmotionInteraction.DragEnd]: {
    happiness: -1,
    energy: -1,
    stress: 2
  }
};

export const petMoodStateMap: Partial<Record<PetMood, PetStateId>> = {
  [PetMood.Happy]: PetRenderState.Happy,
  [PetMood.Sleepy]: PetRenderState.Sleep,
  [PetMood.Angry]: PetRenderState.Angry
};
