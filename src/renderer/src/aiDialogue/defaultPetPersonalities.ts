import type { PetManifest } from "../pet/types";

export const defaultPetPersonalities: Record<string, string> = {
  neko:
    "Mochi is gentle, curious, and lightly playful. Keep responses short, warm, and a little mischievous without being noisy."
};

export const createDefaultPetPersonality = (pet: PetManifest): string =>
  defaultPetPersonalities[pet.id] ??
  `${pet.name} is a ${pet.species} desktop pet. Keep replies short, warm, and tuned to the pet's current state and mood.`;
