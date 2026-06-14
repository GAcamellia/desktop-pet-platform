import { ipcMain } from "electron";

type AiDialogueGenerateRequest = {
  apiKey: string;
  baseUrl: string;
  model: string;
  temperature: number;
  systemPrompt: string;
  userPrompt: string;
  maxCharacters: number;
  timeoutMs: number;
};

type OpenAiCompatibleResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
};

const isGenerateRequest = (value: unknown): value is AiDialogueGenerateRequest => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const request = value as Partial<AiDialogueGenerateRequest>;
  return (
    typeof request.apiKey === "string" &&
    typeof request.baseUrl === "string" &&
    typeof request.model === "string" &&
    typeof request.systemPrompt === "string" &&
    typeof request.userPrompt === "string" &&
    typeof request.temperature === "number" &&
    Number.isFinite(request.temperature) &&
    typeof request.maxCharacters === "number" &&
    Number.isFinite(request.maxCharacters) &&
    typeof request.timeoutMs === "number" &&
    Number.isFinite(request.timeoutMs)
  );
};

const resolveChatCompletionsUrl = (baseUrl: string): string => {
  const trimmedBaseUrl = baseUrl.trim().replace(/\/+$/, "");
  return trimmedBaseUrl.endsWith("/chat/completions")
    ? trimmedBaseUrl
    : `${trimmedBaseUrl}/chat/completions`;
};

const readAiDialogueText = (response: OpenAiCompatibleResponse): string | undefined =>
  response.choices?.[0]?.message?.content?.trim();

export const registerAiDialogueIpc = (): void => {
  ipcMain.handle("desktop-pet-ai:generate-dialogue", async (_event, request: unknown) => {
    if (!isGenerateRequest(request)) {
      return undefined;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), request.timeoutMs);

    try {
      const response = await fetch(resolveChatCompletionsUrl(request.baseUrl), {
        method: "POST",
        headers: {
          Authorization: `Bearer ${request.apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: request.model,
          temperature: request.temperature,
          max_tokens: Math.max(24, Math.ceil(request.maxCharacters * 1.8)),
          messages: [
            {
              role: "system",
              content: request.systemPrompt
            },
            {
              role: "user",
              content: request.userPrompt
            }
          ]
        }),
        signal: controller.signal
      });

      if (!response.ok) {
        return undefined;
      }

      return readAiDialogueText((await response.json()) as OpenAiCompatibleResponse);
    } catch {
      return undefined;
    } finally {
      clearTimeout(timeoutId);
    }
  });
};
