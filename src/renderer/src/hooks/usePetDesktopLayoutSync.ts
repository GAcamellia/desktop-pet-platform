import { useEffect } from "react";
import {
  petDesktopLayoutEvents,
  usePetDesktopLayoutStore
} from "../store/petDesktopLayoutStore";

export const usePetDesktopLayoutSync = (): void => {
  const hydrateFromStorage = usePetDesktopLayoutStore((store) => store.hydrateFromStorage);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === petDesktopLayoutEvents.storageKey) {
        hydrateFromStorage();
      }
    };

    const onLocalUpdate = () => {
      hydrateFromStorage();
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener(petDesktopLayoutEvents.localEventName, onLocalUpdate);

    let channel: BroadcastChannel | undefined;
    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel(petDesktopLayoutEvents.channelName);
      channel.onmessage = onLocalUpdate;
    }

    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(petDesktopLayoutEvents.localEventName, onLocalUpdate);
      channel?.close();
    };
  }, [hydrateFromStorage]);
};
