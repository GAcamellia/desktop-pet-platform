import { app, BrowserWindow } from "electron";
import { registerAiDialogueIpc } from "./ipc/aiDialogue";
import { registerControlPanelIpc } from "./ipc/controlPanel";
import { registerPetMousePassthroughIpc } from "./ipc/petMousePassthrough";
import { registerPetWindowSizeIpc } from "./ipc/petWindowSize";
import { registerPetWindowSurfaceIpc } from "./ipc/petWindowSurface";
import { registerWindowDragIpc } from "./ipc/windowDrag";
import { createPetWindow } from "./windows/petWindow";

const isBrokenPipeError = (error: unknown): boolean =>
  Boolean(
    error &&
      typeof error === "object" &&
      "code" in error &&
      (error as { code?: unknown }).code === "EPIPE"
  );

const ignoreBrokenPipe = (stream: NodeJS.WritableStream): void => {
  stream.on("error", (error) => {
    if (isBrokenPipeError(error)) {
      return;
    }

    throw error;
  });
};

ignoreBrokenPipe(process.stdout);
ignoreBrokenPipe(process.stderr);

process.on("uncaughtException", (error) => {
  if (isBrokenPipeError(error)) {
    return;
  }

  throw error;
});

process.on("warning", (warning) => {
  if (isBrokenPipeError(warning)) {
    return;
  }
});

app.whenReady().then(async () => {
  app.setAppUserModelId("DesktopPetPlatform");
  registerAiDialogueIpc();
  registerControlPanelIpc();
  registerPetMousePassthroughIpc();
  registerPetWindowSizeIpc();
  registerPetWindowSurfaceIpc();
  registerWindowDragIpc();
  await createPetWindow();

  app.on("activate", async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createPetWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
