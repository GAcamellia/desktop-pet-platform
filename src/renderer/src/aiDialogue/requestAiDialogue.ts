import { dialogueConfig } from "../dialogue/dialogueConfig";
import { aiDialogueConfig } from "./aiDialogueConfig";
import { buildAiDialoguePrompts } from "./buildAiDialoguePrompt";
import { normalizeAiDialogueText } from "./normalizeAiDialogueText";
import type { AiDialogueContext, AiDialogueSettings } from "./types";

const hasUsableAiSettings = (settings: AiDialogueSettings): boolean =>
  settings.enabled &&
  Boolean(settings.apiKey.trim()) &&
  Boolean(settings.baseUrl.trim()) &&
  Boolean(settings.model.trim());

export const shouldUseLocalDialogueFallback = (settings: AiDialogueSettings): boolean =>
  !settings.enabled || settings.useLocalFallback;

export const requestAiDialogue = async (
  settings: AiDialogueSettings,
  context: AiDialogueContext
): Promise<string | undefined> => {
  if (!hasUsableAiSettings(settings)) {
    return undefined;
  }

  const { systemPrompt, userPrompt } = buildAiDialoguePrompts(
    context,
    aiDialogueConfig.maxPromptCharacters
  );

  const response = await window.desktopPetWindow?.generateAiDialogue({
    apiKey: settings.apiKey,
    baseUrl: settings.baseUrl,
    model: settings.model,
    temperature: settings.temperature,
    systemPrompt,
    userPrompt,
    maxCharacters: dialogueConfig.maxCharacters,
    timeoutMs: aiDialogueConfig.requestTimeoutMs
  });

  return response ? normalizeAiDialogueText(response) : undefined;
};

const waitForFallback = (fallbackText: string): Promise<string> =>
  new Promise((resolve) => {
    window.setTimeout(() => resolve(fallbackText), aiDialogueConfig.fallbackDelayMs);
  });

export const resolveDialogueTextWithAiFallback = async (
  settings: AiDialogueSettings,
  context: AiDialogueContext,
  fallbackText: string | undefined
): Promise<string | undefined> => {
  const shouldFallback = Boolean(fallbackText) && shouldUseLocalDialogueFallback(settings);

  if (!hasUsableAiSettings(settings)) {
    return shouldFallback ? fallbackText : undefined;
  }

  const aiContext = fallbackText ? { ...context, localLine: fallbackText } : context;
  const aiTextPromise = requestAiDialogue(settings, aiContext);

  if (!shouldFallback || !fallbackText) {
    return aiTextPromise;
  }

  return Promise.race([
    aiTextPromise.then((aiText) => aiText ?? fallbackText),
    waitForFallback(fallbackText)
  ]);
};
