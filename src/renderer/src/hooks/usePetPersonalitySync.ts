import { useEffect } from "react";
import { petPersonalityEvents, usePetPersonalityStore } from "../store/petPersonalityStore";

export const usePetPersonalitySync = (): void => {
  const hydrateFromStorage = usePetPersonalityStore((store) => store.hydrateFromStorage);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === petPersonalityEvents.storageKey) {
        hydrateFromStorage();
      }
    };

    const onLocalUpdate = () => {
      hydrateFromStorage();
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener(petPersonalityEvents.localEventName, onLocalUpdate);

    let channel: BroadcastChannel | undefined;
    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel(petPersonalityEvents.channelName);
      channel.onmessage = onLocalUpdate;
    }

    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(petPersonalityEvents.localEventName, onLocalUpdate);
      channel?.close();
    };
  }, [hydrateFromStorage]);
};
