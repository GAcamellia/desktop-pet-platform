import type { PetEmotionSnapshot } from "../emotion/types";
import type { PetManifest, PetStateId } from "../pet/types";
import type { DialogueTrigger } from "../dialogue/types";

export type AiDialogueSettings = {
  enabled: boolean;
  baseUrl: string;
  model: string;
  apiKey: string;
  temperature: number;
  useLocalFallback: boolean;
};

export type AiDialogueContext = {
  pet: PetManifest;
  state: PetStateId;
  trigger: DialogueTrigger;
  emotion: PetEmotionSnapshot;
  personality: string;
  interactionLabel?: string;
  localLine?: string;
};

export type AiDialogueGenerateRequest = {
  apiKey: string;
  baseUrl: string;
  model: string;
  temperature: number;
  systemPrompt: string;
  userPrompt: string;
  maxCharacters: number;
  timeoutMs: number;
};
