import { useEffect } from "react";
import {
  aiDialogueSettingsEvents,
  useAiDialogueSettingsStore
} from "../store/aiDialogueSettingsStore";

export const useAiDialogueSettingsSync = (): void => {
  const hydrateFromStorage = useAiDialogueSettingsStore((store) => store.hydrateFromStorage);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === aiDialogueSettingsEvents.storageKey) {
        hydrateFromStorage();
      }
    };

    const onLocalUpdate = () => {
      hydrateFromStorage();
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener(aiDialogueSettingsEvents.localEventName, onLocalUpdate);

    let channel: BroadcastChannel | undefined;
    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel(aiDialogueSettingsEvents.channelName);
      channel.onmessage = onLocalUpdate;
    }

    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(aiDialogueSettingsEvents.localEventName, onLocalUpdate);
      channel?.close();
    };
  }, [hydrateFromStorage]);
};
