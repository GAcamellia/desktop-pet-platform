import { useEffect } from "react";
import { usePetStore } from "../store/petStore";

export const usePetWindowSizeSync = (): void => {
  const petSizeScale = usePetStore((store) => store.petSizeScale);

  useEffect(() => {
    void window.desktopPetWindow?.resizePetWindow(petSizeScale);
  }, [petSizeScale]);
};
