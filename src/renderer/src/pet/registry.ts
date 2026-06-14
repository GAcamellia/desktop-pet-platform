import { nekoPet } from "./data/nekoPet";
import type { PetManifest } from "./types";

const pets = [nekoPet] as const satisfies readonly PetManifest[];

export const defaultPetId = nekoPet.id;

export const petRegistry: ReadonlyMap<string, PetManifest> = new Map(
  pets.map((pet) => [pet.id, pet])
);

export const getPetById = (petId: string): PetManifest | undefined => petRegistry.get(petId);

export const getDefaultPet = (): PetManifest => nekoPet;

export const getBuiltInPets = (): PetManifest[] => Array.from(petRegistry.values());
