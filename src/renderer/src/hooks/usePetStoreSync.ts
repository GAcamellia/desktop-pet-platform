import { useEffect } from "react";
import { petStoreEvents, usePetStore } from "../store/petStore";

export const usePetStoreSync = (): void => {
  const hydrateFromStorage = usePetStore((store) => store.hydrateFromStorage);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (
        event.key === petStoreEvents.customPetsStorageKey ||
        event.key === petStoreEvents.customSeriesStorageKey ||
        event.key === petStoreEvents.petSeriesOverridesStorageKey ||
        event.key === petStoreEvents.activePetStorageKey ||
        event.key === petStoreEvents.activeSeriesStorageKey ||
        event.key === petStoreEvents.petSizeScaleStorageKey
      ) {
        hydrateFromStorage();
      }
    };

    const onLocalUpdate = () => {
      hydrateFromStorage();
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener(petStoreEvents.localEventName, onLocalUpdate);

    let channel: BroadcastChannel | undefined;
    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel(petStoreEvents.channelName);
      channel.onmessage = onLocalUpdate;
    }

    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(petStoreEvents.localEventName, onLocalUpdate);
      channel?.close();
    };
  }, [hydrateFromStorage]);
};
