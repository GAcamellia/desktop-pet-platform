import type { MouseEvent, PointerEvent } from "react";
import { useCallback, useEffect, useRef } from "react";

const interactiveSelector = [
  ".pet-renderer",
  ".pet-stage__controls",
  ".pet-stage__control-button",
  ".dialogue-bubble"
].join(",");

const isPetInteractiveElement = (element: Element | null): boolean =>
  Boolean(element?.closest(interactiveSelector));

export const usePetMousePassthrough = () => {
  const isPassthroughRef = useRef<boolean | undefined>(undefined);

  const setPassthrough = useCallback((ignored: boolean) => {
    if (isPassthroughRef.current === ignored) {
      return;
    }

    isPassthroughRef.current = ignored;
    window.desktopPetWindow?.setMousePassthrough(ignored);
  }, []);

  const updateFromPoint = useCallback(
    (clientX: number, clientY: number) => {
      const element = document.elementFromPoint(clientX, clientY);
      setPassthrough(!isPetInteractiveElement(element));
    },
    [setPassthrough]
  );

  useEffect(() => {
    setPassthrough(true);
    return () => setPassthrough(false);
  }, [setPassthrough]);

  return {
    onMouseMove: (event: MouseEvent<HTMLElement>) => {
      updateFromPoint(event.clientX, event.clientY);
    },
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      updateFromPoint(event.clientX, event.clientY);
    },
    onPointerLeave: () => {
      setPassthrough(true);
    },
    setPassthrough
  };
};
