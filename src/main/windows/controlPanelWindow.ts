import { BrowserWindow } from "electron";
import { join } from "node:path";
import { controlPanelWindowConfig } from "../config/windowConfig";
import { loadRendererView, RendererView } from "./rendererView";

let controlPanelWindow: BrowserWindow | undefined;

export const openControlPanelWindow = async (): Promise<void> => {
  if (controlPanelWindow && !controlPanelWindow.isDestroyed()) {
    if (controlPanelWindow.isMinimized()) {
      controlPanelWindow.restore();
    }

    controlPanelWindow.show();
    controlPanelWindow.focus();
    return;
  }

  controlPanelWindow = new BrowserWindow({
    width: controlPanelWindowConfig.width,
    height: controlPanelWindowConfig.height,
    minWidth: controlPanelWindowConfig.minWidth,
    minHeight: controlPanelWindowConfig.minHeight,
    title: controlPanelWindowConfig.title,
    backgroundColor: controlPanelWindowConfig.backgroundColor,
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: join(__dirname, "../../preload/preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });
  controlPanelWindow.setMenu(null);

  controlPanelWindow.once("ready-to-show", () => {
    controlPanelWindow?.show();
  });

  controlPanelWindow.on("closed", () => {
    controlPanelWindow = undefined;
  });

  await loadRendererView(controlPanelWindow, RendererView.ControlPanel);
};
