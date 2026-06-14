import { contextBridge, ipcRenderer } from "electron";

type DragPoint = {
  screenX: number;
  screenY: number;
};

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

const desktopPetWindowApi = {
  startDrag: (point: DragPoint) => ipcRenderer.invoke("desktop-pet-window:drag-start", point),
  moveDrag: (point: DragPoint) => ipcRenderer.send("desktop-pet-window:drag-move", point),
  endDrag: () => ipcRenderer.send("desktop-pet-window:drag-end"),
  openControlPanel: () => ipcRenderer.invoke("desktop-pet-window:open-control-panel"),
  resizePetWindow: (scale: number) => ipcRenderer.invoke("desktop-pet-window:resize", scale),
  refreshPetWindow: () => ipcRenderer.invoke("desktop-pet-window:refresh-surface"),
  setMousePassthrough: (ignored: boolean) =>
    ipcRenderer.send("desktop-pet-window:set-mouse-passthrough", ignored),
  generateAiDialogue: (request: AiDialogueGenerateRequest) =>
    ipcRenderer.invoke("desktop-pet-ai:generate-dialogue", request)
};

contextBridge.exposeInMainWorld("desktopPetWindow", desktopPetWindowApi);
