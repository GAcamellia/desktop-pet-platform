import { useEffect } from "react";
import { dialogueCatalogEvents, useDialogueCatalogStore } from "../store/dialogueCatalogStore";

export const useDialogueCatalogSync = (): void => {
  const hydrateFromStorage = useDialogueCatalogStore((store) => store.hydrateFromStorage);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === dialogueCatalogEvents.storageKey) {
        hydrateFromStorage();
      }
    };

    const onLocalUpdate = () => {
      hydrateFromStorage();
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener(dialogueCatalogEvents.localEventName, onLocalUpdate);

    let channel: BroadcastChannel | undefined;
    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel(dialogueCatalogEvents.channelName);
      channel.onmessage = onLocalUpdate;
    }

    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(dialogueCatalogEvents.localEventName, onLocalUpdate);
      channel?.close();
    };
  }, [hydrateFromStorage]);
};
