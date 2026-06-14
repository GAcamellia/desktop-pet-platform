import { BrowserWindow, ipcMain } from "electron";

type DragPoint = {
  screenX: number;
  screenY: number;
};

type DragSession = {
  mouseStartX: number;
  mouseStartY: number;
  windowStartX: number;
  windowStartY: number;
};

const dragSessions = new Map<number, DragSession>();

const isDragPoint = (value: unknown): value is DragPoint => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const point = value as DragPoint;
  return Number.isFinite(point.screenX) && Number.isFinite(point.screenY);
};

export const registerWindowDragIpc = (): void => {
  ipcMain.handle("desktop-pet-window:drag-start", (event, point: unknown) => {
    if (!isDragPoint(point)) {
      return;
    }

    const window = BrowserWindow.fromWebContents(event.sender);
    if (!window) {
      return;
    }

    const [windowStartX, windowStartY] = window.getPosition();
    dragSessions.set(event.sender.id, {
      mouseStartX: point.screenX,
      mouseStartY: point.screenY,
      windowStartX,
      windowStartY
    });
  });

  ipcMain.on("desktop-pet-window:drag-move", (event, point: unknown) => {
    if (!isDragPoint(point)) {
      return;
    }

    const session = dragSessions.get(event.sender.id);
    const window = BrowserWindow.fromWebContents(event.sender);
    if (!session || !window) {
      return;
    }

    window.setPosition(
      Math.round(session.windowStartX + point.screenX - session.mouseStartX),
      Math.round(session.windowStartY + point.screenY - session.mouseStartY)
    );
  });

  ipcMain.on("desktop-pet-window:drag-end", (event) => {
    dragSessions.delete(event.sender.id);
  });
};
