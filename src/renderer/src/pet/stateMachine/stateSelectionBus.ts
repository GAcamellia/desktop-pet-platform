import type { PetStateId } from "../types";

const storageKey = "desktop-pet-platform:selected-state";
const channelName = "desktop-pet-state-selection";

type StateSelectionMessage = {
  state: PetStateId;
  sentAtMs: number;
};

const isStateSelectionMessage = (value: unknown): value is StateSelectionMessage => {
  if (!value || typeof value !== "object") {
    return false;
  }

  const message = value as StateSelectionMessage;
  return (
    typeof message.state === "string" &&
    message.state.trim().length > 0 &&
    Number.isFinite(message.sentAtMs)
  );
};

const readMessage = (rawValue: string | null): StateSelectionMessage | undefined => {
  if (!rawValue) {
    return undefined;
  }

  try {
    const parsed = JSON.parse(rawValue) as unknown;
    return isStateSelectionMessage(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
};

export const publishPetStateSelection = (state: PetStateId): void => {
  const message: StateSelectionMessage = {
    state,
    sentAtMs: Date.now()
  };

  window.localStorage.setItem(storageKey, JSON.stringify(message));

  if ("BroadcastChannel" in window) {
    const channel = new BroadcastChannel(channelName);
    channel.postMessage(message);
    channel.close();
  }
};

export const subscribePetStateSelection = (
  handler: (state: PetStateId) => void
): (() => void) => {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== storageKey) {
      return;
    }

    const message = readMessage(event.newValue);
    if (message) {
      handler(message.state);
    }
  };

  window.addEventListener("storage", onStorage);

  let channel: BroadcastChannel | undefined;
  if ("BroadcastChannel" in window) {
    channel = new BroadcastChannel(channelName);
    channel.onmessage = (event: MessageEvent<unknown>) => {
      if (isStateSelectionMessage(event.data)) {
        handler(event.data.state);
      }
    };
  }

  return () => {
    window.removeEventListener("storage", onStorage);
    channel?.close();
  };
};
