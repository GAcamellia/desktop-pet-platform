import { BrowserWindow, screen } from "electron";
import { join } from "node:path";
import { petWindowConfig } from "../config/windowConfig";
import { loadRendererView, RendererView } from "./rendererView";

let petWindow: BrowserWindow | undefined;

const transparentWindowTopInsetPx = 42;

const waitForPetRenderer = async (window: BrowserWindow): Promise<void> => {
  await window.webContents.executeJavaScript(`
    new Promise((resolve) => {
      const wait = () => {
        if (document.querySelector(".pet-renderer")) {
          requestAnimationFrame(() => requestAnimationFrame(resolve));
          return;
        }

        window.setTimeout(wait, 50);
      };

      wait();
    })
  `);
};

const getDefaultPetWindowBounds = () => {
  const workArea = screen.getPrimaryDisplay().workArea;

  return {
    x: workArea.x + workArea.width - petWindowConfig.width - 48,
    y: workArea.y + workArea.height - petWindowConfig.height - 80
  };
};

const applyTransparentWindowShape = (window: BrowserWindow): void => {
  if (process.platform !== "win32") {
    return;
  }

  const [width, height] = window.getSize();
  const topInset = transparentWindowTopInsetPx;

  window.setShape([
    {
      x: 0,
      y: topInset,
      width: Math.max(1, width),
      height: Math.max(1, height - topInset)
    }
  ]);
};

export const refreshPetWindowSurface = (): void => {
  if (!petWindow || petWindow.isDestroyed()) {
    return;
  }

  applyTransparentWindowShape(petWindow);
  petWindow.webContents.invalidate();
  petWindow.setAlwaysOnTop(true, "screen-saver");
  petWindow.moveTop();
};

export const createPetWindow = async (): Promise<void> => {
  const defaultBounds = getDefaultPetWindowBounds();

  petWindow = new BrowserWindow({
    x: defaultBounds.x,
    y: defaultBounds.y,
    width: petWindowConfig.width,
    height: petWindowConfig.height,
    minWidth: petWindowConfig.minWidth,
    minHeight: petWindowConfig.minHeight,
    maxWidth: petWindowConfig.maxWidth,
    maxHeight: petWindowConfig.maxHeight,
    title: petWindowConfig.title,
    frame: false,
    thickFrame: false,
    autoHideMenuBar: true,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    hasShadow: false,
    show: false,
    paintWhenInitiallyHidden: true,
    backgroundColor: petWindowConfig.backgroundColor,
    webPreferences: {
      preload: join(__dirname, "../../preload/preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  petWindow.setMenu(null);
  petWindow.setTitle("");
  petWindow.on("page-title-updated", (event) => {
    event.preventDefault();
    petWindow?.setTitle("");
  });
  petWindow.setAlwaysOnTop(true, "screen-saver");
  petWindow.on("closed", () => {
    petWindow = undefined;
  });
  petWindow.on("resize", () => {
    if (petWindow && !petWindow.isDestroyed()) {
      applyTransparentWindowShape(petWindow);
    }
  });
  await loadRendererView(petWindow, RendererView.Pet);
  petWindow.setBackgroundColor(petWindowConfig.backgroundColor);
  await waitForPetRenderer(petWindow);
  petWindow.showInactive();
  refreshPetWindowSurface();
  petWindow.moveTop();
};

export const resizePetWindow = (scale: number): void => {
  if (!petWindow || petWindow.isDestroyed()) {
    return;
  }

  const safeScale = Math.min(3, Math.max(0.45, scale));
  const width = Math.round(petWindowConfig.width * safeScale);
  const height = Math.round(petWindowConfig.height * safeScale);
  petWindow.setSize(width, height, false);
  refreshPetWindowSurface();
};
