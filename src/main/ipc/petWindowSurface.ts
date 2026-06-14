import { ipcMain } from "electron";
import { refreshPetWindowSurface } from "../windows/petWindow";

export const registerPetWindowSurfaceIpc = (): void => {
  ipcMain.handle("desktop-pet-window:refresh-surface", () => {
    refreshPetWindowSurface();
  });
};
