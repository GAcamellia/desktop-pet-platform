import type { BrowserWindow } from "electron";
import { join } from "node:path";

export enum RendererView {
  Pet = "pet",
  ControlPanel = "control-panel"
}

export const loadRendererView = async (
  window: BrowserWindow,
  view: RendererView
): Promise<void> => {
  const devServerUrl = process.env.VITE_DEV_SERVER_URL;

  if (devServerUrl) {
    const url = new URL(devServerUrl);
    url.searchParams.set("view", view);
    await window.loadURL(url.toString());
    return;
  }

  await window.loadFile(join(__dirname, "../../renderer/index.html"), {
    query: { view }
  });
};
