import { ipcMain } from "electron";
import { openControlPanelWindow } from "../windows/controlPanelWindow";

export const registerControlPanelIpc = (): void => {
  ipcMain.handle("desktop-pet-window:open-control-panel", async () => {
    await openControlPanelWindow();
  });
};
