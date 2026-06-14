import { petMoodRules } from "./emotionConfig";
import { PetMood, type PetEmotionMetrics } from "./types";

export const derivePetMood = (metrics: PetEmotionMetrics): PetMood => {
  if (metrics.stress >= petMoodRules.angryStressMin) {
    return PetMood.Angry;
  }

  if (metrics.energy <= petMoodRules.sleepyEnergyMax) {
    return PetMood.Sleepy;
  }

  if (
    metrics.happiness >= petMoodRules.happyHappinessMin &&
    metrics.affection >= petMoodRules.happyAffectionMin
  ) {
    return PetMood.Happy;
  }

  return PetMood.Calm;
};
