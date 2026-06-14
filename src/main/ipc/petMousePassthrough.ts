import { BrowserWindow, ipcMain } from "electron";

export const registerPetMousePassthroughIpc = (): void => {
  ipcMain.on("desktop-pet-window:set-mouse-passthrough", (event, ignored: unknown) => {
    if (typeof ignored !== "boolean") {
      return;
    }

    const window = BrowserWindow.fromWebContents(event.sender);
    if (!window || window.isDestroyed()) {
      return;
    }

    window.setIgnoreMouseEvents(ignored, { forward: true });
  });
};
