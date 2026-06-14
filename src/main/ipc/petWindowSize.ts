import { ipcMain } from "electron";
import { resizePetWindow } from "../windows/petWindow";

export const registerPetWindowSizeIpc = (): void => {
  ipcMain.handle("desktop-pet-window:resize", (_event, scale: unknown) => {
    if (typeof scale !== "number" || !Number.isFinite(scale)) {
      return;
    }

    resizePetWindow(scale);
  });
};
