import type { ReactElement } from "react";
import { getRendererView, RendererView } from "./app/rendererView";
import { ControlPanelApp } from "./control-panel/ControlPanelApp";
import { PetStage } from "./components/PetStage";
import { useAiDialogueSettingsSync } from "./hooks/useAiDialogueSettingsSync";
import { useDialogueCatalogSync } from "./hooks/useDialogueCatalogSync";
import { usePetDesktopLayoutSync } from "./hooks/usePetDesktopLayoutSync";
import { usePetEmotionSync } from "./hooks/usePetEmotionSync";
import { usePetEmotionSystem } from "./hooks/usePetEmotionSystem";
import { usePetPersonalitySync } from "./hooks/usePetPersonalitySync";
import { usePetStoreSync } from "./hooks/usePetStoreSync";
import { usePetStateSelectionSync } from "./hooks/usePetStateSelectionSync";
import { usePetWindowSizeSync } from "./hooks/usePetWindowSizeSync";

export const App = (): ReactElement => {
  const rendererView = getRendererView();

  useAiDialogueSettingsSync();
  useDialogueCatalogSync();
  usePetDesktopLayoutSync();
  usePetEmotionSync();
  usePetPersonalitySync();
  usePetEmotionSystem(rendererView === RendererView.Pet);
  usePetStoreSync();
  usePetStateSelectionSync();
  usePetWindowSizeSync();

  if (rendererView === RendererView.ControlPanel) {
    return <ControlPanelApp />;
  }

  return <PetStage />;
};
