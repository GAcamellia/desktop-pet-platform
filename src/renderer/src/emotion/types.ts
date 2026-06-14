export enum PetMood {
  Happy = "happy",
  Calm = "calm",
  Sleepy = "sleepy",
  Angry = "angry"
}

export enum PetEmotionInteraction {
  Treat = "treat",
  Play = "play",
  Comfort = "comfort",
  Rest = "rest",
  DragStart = "drag-start",
  DragEnd = "drag-end"
}

export type PetEmotionMetricKey = "happiness" | "energy" | "affection" | "stress";

export type PetEmotionMetrics = Record<PetEmotionMetricKey, number>;

export type PetEmotionSnapshot = PetEmotionMetrics & {
  mood: PetMood;
  updatedAtMs: number;
};

export type PetEmotionDelta = Partial<Record<PetEmotionMetricKey, number>>;
