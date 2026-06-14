export const aiDialogueConfig = {
  defaultBaseUrl: "https://api.openai.com/v1",
  defaultModel: "gpt-4.1-mini",
  defaultTemperature: 0.82,
  minTemperature: 0,
  maxTemperature: 1.2,
  temperatureStep: 0.01,
  requestTimeoutMs: 8000,
  fallbackDelayMs: 1600,
  maxPromptCharacters: 1200
} as const;
