type DesktopPetDragPoint = {
  screenX: number;
  screenY: number;
};

type DesktopPetAiDialogueGenerateRequest = {
  apiKey: string;
  baseUrl: string;
  model: string;
  temperature: number;
  systemPrompt: string;
  userPrompt: string;
  maxCharacters: number;
  timeoutMs: number;
};

type DesktopPetWindowApi = {
  startDrag: (point: DesktopPetDragPoint) => Promise<void>;
  moveDrag: (point: DesktopPetDragPoint) => void;
  endDrag: () => void;
  openControlPanel: () => Promise<void>;
  resizePetWindow: (scale: number) => Promise<void>;
  refreshPetWindow: () => Promise<void>;
  setMousePassthrough: (ignored: boolean) => void;
  generateAiDialogue: (
    request: DesktopPetAiDialogueGenerateRequest
  ) => Promise<string | undefined>;
};

declare global {
  interface Window {
    desktopPetWindow?: DesktopPetWindowApi;
  }
}

export {};
