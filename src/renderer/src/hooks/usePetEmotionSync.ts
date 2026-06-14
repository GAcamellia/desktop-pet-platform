import { useEffect } from "react";
import { petEmotionEvents, usePetEmotionStore } from "../store/petEmotionStore";

export const usePetEmotionSync = (): void => {
  const hydrateFromStorage = usePetEmotionStore((store) => store.hydrateFromStorage);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === petEmotionEvents.storageKey) {
        hydrateFromStorage();
      }
    };

    const onLocalUpdate = () => {
      hydrateFromStorage();
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener(petEmotionEvents.localEventName, onLocalUpdate);

    let channel: BroadcastChannel | undefined;
    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel(petEmotionEvents.channelName);
      channel.onmessage = onLocalUpdate;
    }

    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(petEmotionEvents.localEventName, onLocalUpdate);
      channel?.close();
    };
  }, [hydrateFromStorage]);
};
