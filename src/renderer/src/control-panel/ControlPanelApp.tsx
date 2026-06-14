import type { ChangeEvent, CSSProperties, FormEvent, ReactElement } from "react";
import { useEffect, useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Battery,
  Bot,
  CheckCircle2,
  FolderPlus,
  Heart,
  House,
  KeyRound,
  MessageSquareText,
  Package,
  Paintbrush,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Smile,
  Sparkles,
  Store,
  Trash2
} from "lucide-react";
import { aiDialogueConfig } from "../aiDialogue/aiDialogueConfig";
import { createDefaultPetPersonality } from "../aiDialogue/defaultPetPersonalities";
import { requestAiDialogue } from "../aiDialogue/requestAiDialogue";
import type { AiDialogueSettings } from "../aiDialogue/types";
import { DialogueTrigger, type DialogueLine } from "../dialogue/types";
import {
  petEmotionMetricLabels,
  petEmotionMeterConfig,
  petMoodDescriptions,
  petMoodLabels
} from "../emotion/emotionConfig";
import type { PetEmotionMetricKey } from "../emotion/types";
import { getDefaultPet } from "../pet/registry";
import { getPetStateLabel, getPetStateOptions } from "../pet/stateOptions";
import { publishPetStateSelection } from "../pet/stateMachine/stateSelectionBus";
import type { PetStateId } from "../pet/types";
import {
  defaultAiDialogueSettings,
  useAiDialogueSettingsStore
} from "../store/aiDialogueSettingsStore";
import { useDialogueCatalogStore } from "../store/dialogueCatalogStore";
import {
  useControlPanelPreferencesStore,
  defaultControlPanelPreferences,
  type ControlPanelPreferences
} from "../store/controlPanelPreferencesStore";
import { PetEmotionInteraction, usePetEmotionStore } from "../store/petEmotionStore";
import { usePetPersonalityStore } from "../store/petPersonalityStore";
import { usePetStateMachineStore } from "../store/petStateMachineStore";
import {
  petControlsPositionConfig,
  usePetDesktopLayoutStore
} from "../store/petDesktopLayoutStore";
import { petSizeScaleConfig, usePetStore } from "../store/petStore";
import { PetCreatorPanel } from "./PetCreatorPanel";
import { PetMarketplacePanel } from "./PetMarketplacePanel";
import { PetPackExchangePanel } from "./PetPackExchangePanel";

type ControlPanelPage = "home" | "library" | "market" | "creator" | "dialogue" | "settings";

const navigationItems: { id: ControlPanelPage; label: string; icon: LucideIcon }[] = [
  { id: "home", label: "首页", icon: House },
  { id: "library", label: "宠物包", icon: Package },
  { id: "market", label: "市场", icon: Store },
  { id: "creator", label: "创建器", icon: Paintbrush },
  { id: "dialogue", label: "对话", icon: MessageSquareText },
  { id: "settings", label: "设置", icon: Settings }
];

const pageTitles: Record<ControlPanelPage, { title: string; eyebrow: string }> = {
  home: { title: "首页", eyebrow: "概览与常用操作" },
  library: { title: "宠物包", eyebrow: "系列与宠物切换" },
  market: { title: "市场", eyebrow: "宠物包图鉴与安装" },
  creator: { title: "创建器", eyebrow: "模板、图片与状态" },
  dialogue: { title: "对话", eyebrow: "状态文案管理" },
  settings: { title: "设置", eyebrow: "大小与更新" }
};

const sizePresets = [0.6, 1, 1.5, 2.2, 3] as const;

const emotionActions: { label: string; interaction: PetEmotionInteraction; icon: LucideIcon }[] = [
  { label: "喂点心", interaction: PetEmotionInteraction.Treat, icon: Sparkles },
  { label: "陪玩", interaction: PetEmotionInteraction.Play, icon: Smile },
  { label: "安抚", interaction: PetEmotionInteraction.Comfort, icon: Heart },
  { label: "休息", interaction: PetEmotionInteraction.Rest, icon: Battery }
];

type ControlPanelStyle = CSSProperties & {
  "--panel-user-bg": string;
  "--panel-user-accent": string;
};

type EmotionMeterStyle = CSSProperties & {
  "--emotion-meter-value": string;
};

const readFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
        return;
      }

      reject(new Error("Unsupported file result."));
    };
    reader.onerror = () => reject(reader.error ?? new Error("Failed to read image."));
    reader.readAsDataURL(file);
  });

const createControlPanelStyle = (
  preferences: Pick<ControlPanelPreferences, "backgroundColor" | "accentColor">
): ControlPanelStyle => ({
  "--panel-user-bg": preferences.backgroundColor,
  "--panel-user-accent": preferences.accentColor
});

const createEmotionMeterStyle = (value: number): EmotionMeterStyle => ({
  "--emotion-meter-value": `${value}%`
});

export const ControlPanelApp = (): ReactElement => {
  const activePetId = usePetStore((store) => store.activePetId);
  const activeSeriesId = usePetStore((store) => store.activeSeriesId);
  const petRevision = usePetStore((store) => store.revision);
  const petSizeScale = usePetStore((store) => store.petSizeScale);
  const setActivePetId = usePetStore((store) => store.setActivePetId);
  const setActiveSeriesId = usePetStore((store) => store.setActiveSeriesId);
  const setPetSizeScale = usePetStore((store) => store.setPetSizeScale);
  const controlsGapX = usePetDesktopLayoutStore((store) => store.controlsGapX);
  const controlsOffsetY = usePetDesktopLayoutStore((store) => store.controlsOffsetY);
  const controlsDisplayMode = usePetDesktopLayoutStore((store) => store.controlsDisplayMode);
  const setControlsGapX = usePetDesktopLayoutStore((store) => store.setControlsGapX);
  const setControlsOffsetY = usePetDesktopLayoutStore(
    (store) => store.setControlsOffsetY
  );
  const setControlsDisplayMode = usePetDesktopLayoutStore(
    (store) => store.setControlsDisplayMode
  );
  const addSeries = usePetStore((store) => store.addSeries);
  const renameSeries = usePetStore((store) => store.renameSeries);
  const deleteSeries = usePetStore((store) => store.deleteSeries);
  const renamePet = usePetStore((store) => store.renamePet);
  const movePetToSeries = usePetStore((store) => store.movePetToSeries);
  const deleteCustomPet = usePetStore((store) => store.deleteCustomPet);
  const isCustomPet = usePetStore((store) => store.isCustomPet);
  const currentState = usePetStateMachineStore((store) => store.currentState);
  const forceState = usePetStateMachineStore((store) => store.forceState);
  const mood = usePetEmotionStore((store) => store.mood);
  const happiness = usePetEmotionStore((store) => store.happiness);
  const energy = usePetEmotionStore((store) => store.energy);
  const affection = usePetEmotionStore((store) => store.affection);
  const stress = usePetEmotionStore((store) => store.stress);
  const applyEmotionInteraction = usePetEmotionStore((store) => store.applyInteraction);
  const setEmotionMetric = usePetEmotionStore((store) => store.setMetric);
  const resetEmotion = usePetEmotionStore((store) => store.resetEmotion);
  const aiDialogueEnabled = useAiDialogueSettingsStore((store) => store.enabled);
  const aiDialogueBaseUrl = useAiDialogueSettingsStore((store) => store.baseUrl);
  const aiDialogueModel = useAiDialogueSettingsStore((store) => store.model);
  const aiDialogueApiKey = useAiDialogueSettingsStore((store) => store.apiKey);
  const aiDialogueTemperature = useAiDialogueSettingsStore((store) => store.temperature);
  const aiDialogueUseLocalFallback = useAiDialogueSettingsStore(
    (store) => store.useLocalFallback
  );
  const updateAiDialogueSettings = useAiDialogueSettingsStore(
    (store) => store.updateSettings
  );
  const dialogueRevision = useDialogueCatalogStore((store) => store.revision);
  const updateLineText = useDialogueCatalogStore((store) => store.updateLineText);
  const addLine = useDialogueCatalogStore((store) => store.addLine);
  const removeLine = useDialogueCatalogStore((store) => store.removeLine);
  const resetPetDialogue = useDialogueCatalogStore((store) => store.resetPetDialogue);
  const personalityRevision = usePetPersonalityStore((store) => store.revision);
  const setPetPersonality = usePetPersonalityStore((store) => store.setPersonality);
  const panelName = useControlPanelPreferencesStore((store) => store.panelName);
  const panelSubtitle = useControlPanelPreferencesStore((store) => store.panelSubtitle);
  const avatarText = useControlPanelPreferencesStore((store) => store.avatarText);
  const avatarImageDataUrl = useControlPanelPreferencesStore(
    (store) => store.avatarImageDataUrl
  );
  const backgroundColor = useControlPanelPreferencesStore((store) => store.backgroundColor);
  const accentColor = useControlPanelPreferencesStore((store) => store.accentColor);
  const updatePreferences = useControlPanelPreferencesStore(
    (store) => store.updatePreferences
  );
  const [page, setPage] = useState<ControlPanelPage>("home");
  const [creatorEditPetId, setCreatorEditPetId] = useState<string | undefined>();
  const [updateStatus, setUpdateStatus] = useState("本地开发版已就绪");
  const [newSeriesName, setNewSeriesName] = useState("");
  const [aiTestStatus, setAiTestStatus] = useState("确认设置后，可先测试接口是否可用");
  const [isAiTesting, setIsAiTesting] = useState(false);
  const [draftSeriesNamesById, setDraftSeriesNamesById] = useState<Record<string, string>>({});
  const [draftPetNamesById, setDraftPetNamesById] = useState<Record<string, string>>({});

  const allSeries = useMemo(() => usePetStore.getState().getAllSeries(), [petRevision]);
  const petsInSeries = useMemo(
    () => usePetStore.getState().getPetsBySeries(activeSeriesId),
    [activeSeriesId, petRevision]
  );
  const activePet = usePetStore.getState().getPetById(activePetId) ?? getDefaultPet();
  const activeSeries =
    allSeries.find((series) => series.id === activeSeriesId) ??
    allSeries.find((series) => series.id === activePet.seriesId) ??
    allSeries[0];
  const activePetStates = useMemo(() => getPetStateOptions(activePet), [activePet]);
  const activePetPersonality = useMemo(
    () => usePetPersonalityStore.getState().getPersonality(activePet),
    [activePet, personalityRevision]
  );
  const [draftPetSizeScale, setDraftPetSizeScale] = useState(petSizeScale);
  const [draftControlsGapX, setDraftControlsGapX] = useState(controlsGapX);
  const [draftControlsOffsetY, setDraftControlsOffsetY] = useState(controlsOffsetY);
  const [draftControlsDisplayMode, setDraftControlsDisplayMode] = useState(
    controlsDisplayMode
  );
  const [draftAiDialogueSettings, setDraftAiDialogueSettings] = useState<AiDialogueSettings>(
    () => ({
      enabled: aiDialogueEnabled,
      baseUrl: aiDialogueBaseUrl,
      model: aiDialogueModel,
      apiKey: aiDialogueApiKey,
      temperature: aiDialogueTemperature,
      useLocalFallback: aiDialogueUseLocalFallback
    })
  );
  const [draftPetPersonality, setDraftPetPersonality] = useState(activePetPersonality);
  const [draftPreferences, setDraftPreferences] = useState<ControlPanelPreferences>(() => ({
    panelName,
    panelSubtitle,
    avatarText,
    avatarImageDataUrl,
    backgroundColor,
    accentColor
  }));
  const stateImageCount = Object.keys(activePet.stateImageAssets ?? {}).length;
  const emotionMeters = useMemo<
    Array<{ key: PetEmotionMetricKey; label: string; value: number; icon: LucideIcon }>
  >(
    () => [
      {
        key: "happiness",
        label: petEmotionMetricLabels.happiness,
        value: happiness,
        icon: Smile
      },
      {
        key: "energy",
        label: petEmotionMetricLabels.energy,
        value: energy,
        icon: Battery
      },
      {
        key: "affection",
        label: petEmotionMetricLabels.affection,
        value: affection,
        icon: Heart
      },
      {
        key: "stress",
        label: petEmotionMetricLabels.stress,
        value: stress,
        icon: Sparkles
      }
    ],
    [affection, energy, happiness, stress]
  );
  const currentPage = pageTitles[page];
  const committedPanelPreferences = {
    panelName,
    panelSubtitle,
    avatarText,
    avatarImageDataUrl,
    backgroundColor,
    accentColor
  };
  const controlPanelStyle = createControlPanelStyle(committedPanelPreferences);
  const dialogueLinesByState = useMemo(
    () =>
      Object.fromEntries(
        activePetStates.map((state) => [
          state.id,
          useDialogueCatalogStore.getState().getLines(activePet.id, state.id)
        ])
      ) as Record<PetStateId, DialogueLine[]>,
    [activePet.id, activePetStates, dialogueRevision]
  );

  useEffect(() => {
    setDraftSeriesNamesById(
      Object.fromEntries(allSeries.map((series) => [series.id, series.name]))
    );
  }, [allSeries]);

  useEffect(() => {
    setDraftPetNamesById(Object.fromEntries(petsInSeries.map((pet) => [pet.id, pet.name])));
  }, [petsInSeries]);

  useEffect(() => {
    setDraftPetSizeScale(petSizeScale);
  }, [petSizeScale]);

  useEffect(() => {
    setDraftControlsGapX(controlsGapX);
    setDraftControlsOffsetY(controlsOffsetY);
    setDraftControlsDisplayMode(controlsDisplayMode);
  }, [controlsDisplayMode, controlsGapX, controlsOffsetY]);

  useEffect(() => {
    setDraftAiDialogueSettings({
      enabled: aiDialogueEnabled,
      baseUrl: aiDialogueBaseUrl,
      model: aiDialogueModel,
      apiKey: aiDialogueApiKey,
      temperature: aiDialogueTemperature,
      useLocalFallback: aiDialogueUseLocalFallback
    });
  }, [
    aiDialogueApiKey,
    aiDialogueBaseUrl,
    aiDialogueEnabled,
    aiDialogueModel,
    aiDialogueTemperature,
    aiDialogueUseLocalFallback
  ]);

  useEffect(() => {
    setDraftPetPersonality(activePetPersonality);
  }, [activePet.id, activePetPersonality]);

  useEffect(() => {
    setDraftPreferences({
      panelName,
      panelSubtitle,
      avatarText,
      avatarImageDataUrl,
      backgroundColor,
      accentColor
    });
  }, [accentColor, avatarImageDataUrl, avatarText, backgroundColor, panelName, panelSubtitle]);

  const updateDraftAiDialogueSettings = (settings: Partial<AiDialogueSettings>) => {
    setDraftAiDialogueSettings((currentSettings) => ({
      ...currentSettings,
      ...settings
    }));
  };

  const updateDraftPreferences = (preferences: Partial<ControlPanelPreferences>) => {
    setDraftPreferences((currentPreferences) => ({
      ...currentPreferences,
      ...preferences
    }));
  };

  const confirmPetSizeScale = () => {
    setPetSizeScale(draftPetSizeScale);
  };

  const confirmControlsPosition = () => {
    setControlsDisplayMode(draftControlsDisplayMode);
    setControlsGapX(draftControlsGapX);
    setControlsOffsetY(draftControlsOffsetY);
  };

  const resetDraftControlsPosition = () => {
    setDraftControlsGapX(petControlsPositionConfig.gapX.defaultValue);
    setDraftControlsOffsetY(petControlsPositionConfig.offsetY.defaultValue);
  };

  const confirmAiDialogueSettings = () => {
    updateAiDialogueSettings(draftAiDialogueSettings);
    setAiTestStatus("AI 设置已确认，可点击测试接口检查是否可用");
  };

  const confirmPetPersonality = () => {
    setPetPersonality(activePet, draftPetPersonality);
  };

  const confirmPreferences = () => {
    updatePreferences(draftPreferences);
  };

  const testAiDialogueSettings = async () => {
    if (
      !draftAiDialogueSettings.apiKey.trim() ||
      !draftAiDialogueSettings.baseUrl.trim() ||
      !draftAiDialogueSettings.model.trim()
    ) {
      setAiTestStatus("测试失败：请先填写 API Key、Base URL 和模型名");
      return;
    }

    setIsAiTesting(true);
    setAiTestStatus("正在测试接口...");

    const text = await requestAiDialogue(
      {
        ...draftAiDialogueSettings,
        enabled: true,
        useLocalFallback: false
      },
      {
        pet: activePet,
        state: currentState,
        trigger: DialogueTrigger.Manual,
        emotion: usePetEmotionStore.getState(),
        personality: draftPetPersonality,
        interactionLabel: "测试接口",
        localLine: "我在这里陪你。"
      }
    );

    setIsAiTesting(false);
    setAiTestStatus(
      text
        ? `测试成功：${text}`
        : "测试失败：请检查 Key、Base URL、模型名、额度或网络；本地文案兜底仍会保护显示"
    );
  };

  const checkUpdates = () => {
    setUpdateStatus("当前未配置远程更新源");
  };

  const selectState = (state: PetStateId) => {
    forceState(state);
    publishPetStateSelection(state);
  };

  const createSeries = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!newSeriesName.trim()) {
      return;
    }

    addSeries(newSeriesName);
    setNewSeriesName("");
  };

  const updateDraftSeriesName = (seriesId: string, name: string) => {
    setDraftSeriesNamesById((currentNames) => ({
      ...currentNames,
      [seriesId]: name
    }));
  };

  const confirmSeriesName = (seriesId: string) => {
    renameSeries(seriesId, draftSeriesNamesById[seriesId] ?? "");
  };

  const removeSeries = (seriesId: string) => {
    const series = allSeries.find((item) => item.id === seriesId);
    if (!series || series.builtIn) {
      return;
    }

    const seriesPetCount = usePetStore.getState().getPetsBySeries(seriesId).length;
    const shouldDelete = window.confirm(
      seriesPetCount > 0
        ? `确定删除「${series.name}」系列吗？里面的 ${seriesPetCount} 只宠物会移回默认系列。`
        : `确定删除「${series.name}」系列吗？`
    );

    if (shouldDelete) {
      deleteSeries(seriesId);
    }
  };

  const updateDraftPetName = (petId: string, name: string) => {
    setDraftPetNamesById((currentNames) => ({
      ...currentNames,
      [petId]: name
    }));
  };

  const confirmPetName = (petId: string) => {
    renamePet(petId, draftPetNamesById[petId] ?? "");
  };

  const openPetFromLibrary = (petId: string) => {
    setActivePetId(petId);
    setCreatorEditPetId(petId);
    setPage("creator");
  };

  const removePet = (petId: string) => {
    const pet = usePetStore.getState().getPetById(petId);
    if (!pet || !isCustomPet(petId)) {
      return;
    }

    if (window.confirm(`确定删除「${pet.name}」吗？这个操作会移除这只自定义宠物。`)) {
      deleteCustomPet(petId);
    }
  };

  const uploadPanelAvatar = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    updateDraftPreferences({
      avatarImageDataUrl: await readFileAsDataUrl(file)
    });
    event.target.value = "";
  };

  const renderStatePicker = () => (
    <div className="state-picker" aria-label="手动选择宠物状态">
      {activePetStates.map((state) => (
        <button
          className={
            currentState === state.id ? "state-picker__button is-active" : "state-picker__button"
          }
          key={state.id}
          onClick={() => selectState(state.id)}
          type="button"
        >
          {state.label}
        </button>
      ))}
    </div>
  );

  const renderSizeControl = () => (
    <div className="size-control size-control--app">
      <div className="size-control__header">
        <SlidersHorizontal aria-hidden="true" size={16} strokeWidth={2.2} />
        <span>桌面宠物大小</span>
        <strong>{Math.round(draftPetSizeScale * 100)}%</strong>
      </div>
      <input
        aria-label="调整桌面宠物大小"
        max={petSizeScaleConfig.max}
        min={petSizeScaleConfig.min}
        onChange={(event) => setDraftPetSizeScale(Number(event.target.value))}
        step={petSizeScaleConfig.step}
        type="range"
        value={draftPetSizeScale}
      />
      <div className="size-presets">
        {sizePresets.map((preset) => (
          <button
            className={Math.abs(draftPetSizeScale - preset) < 0.01 ? "is-active" : ""}
            key={preset}
            onClick={() => setDraftPetSizeScale(preset)}
            type="button"
          >
            {Math.round(preset * 100)}%
          </button>
        ))}
      </div>
      <button
        className="control-panel__small-button settings-confirm-button"
        disabled={Math.abs(draftPetSizeScale - petSizeScale) < 0.001}
        onClick={confirmPetSizeScale}
        type="button"
      >
        <CheckCircle2 aria-hidden="true" size={15} strokeWidth={2.2} />
        确认大小
      </button>
    </div>
  );

  const renderControlsPositionControl = () => (
    <div className="position-control">
      <div className="size-control__header">
        <SlidersHorizontal aria-hidden="true" size={16} strokeWidth={2.2} />
        <span>桌面按钮位置</span>
        <strong>{draftControlsGapX}px</strong>
      </div>

      <div className="position-control__mode" aria-label="桌面按钮显示方式" role="group">
        <button
          className={draftControlsDisplayMode === "always" ? "is-active" : ""}
          onClick={() => setDraftControlsDisplayMode("always")}
          type="button"
        >
          始终显示
        </button>
        <button
          className={draftControlsDisplayMode === "hover" ? "is-active" : ""}
          onClick={() => setDraftControlsDisplayMode("hover")}
          type="button"
        >
          触碰显示
        </button>
      </div>

      <label className="position-control__field">
        <span>离宠物距离</span>
        <strong>{draftControlsGapX}px</strong>
        <input
          aria-label="调整桌面按钮离宠物距离"
          max={petControlsPositionConfig.gapX.max}
          min={petControlsPositionConfig.gapX.min}
          onChange={(event) => setDraftControlsGapX(Number(event.target.value))}
          step={petControlsPositionConfig.gapX.step}
          type="range"
          value={draftControlsGapX}
        />
      </label>

      <label className="position-control__field">
        <span>上下位置</span>
        <strong>{draftControlsOffsetY}%</strong>
        <input
          aria-label="调整桌面按钮上下位置"
          max={petControlsPositionConfig.offsetY.max}
          min={petControlsPositionConfig.offsetY.min}
          onChange={(event) => setDraftControlsOffsetY(Number(event.target.value))}
          step={petControlsPositionConfig.offsetY.step}
          type="range"
          value={draftControlsOffsetY}
        />
      </label>

      <div className="settings-actions">
        <button className="control-panel__small-button" onClick={resetDraftControlsPosition} type="button">
          <RotateCcw aria-hidden="true" size={15} strokeWidth={2.2} />
          恢复默认位置
        </button>
        <button
          className="control-panel__small-button settings-confirm-button"
          disabled={
            draftControlsGapX === controlsGapX &&
            draftControlsOffsetY === controlsOffsetY &&
            draftControlsDisplayMode === controlsDisplayMode
          }
          onClick={confirmControlsPosition}
          type="button"
        >
          <CheckCircle2 aria-hidden="true" size={15} strokeWidth={2.2} />
          确认按钮设置
        </button>
      </div>
    </div>
  );

  const renderEmotionPanel = () => (
    <article className="control-panel__section emotion-panel">
      <div className="control-panel__section-title control-panel__section-title--split">
        <span>
          <Heart aria-hidden="true" size={18} strokeWidth={2.2} />
          <h2>情绪状态</h2>
        </span>
        <span className={`emotion-panel__mood emotion-panel__mood--${mood}`}>
          {petMoodLabels[mood]}
        </span>
      </div>

      <p className="emotion-panel__description">{petMoodDescriptions[mood]}</p>

      <div className="emotion-meter-list">
        {emotionMeters.map((meter) => {
          const Icon = meter.icon;

          return (
            <label className="emotion-meter" key={meter.key}>
              <span className="emotion-meter__label">
                <Icon aria-hidden="true" size={15} strokeWidth={2.2} />
                {meter.label}
              </span>
              <span className="emotion-meter__value">{meter.value}</span>
              <span className="emotion-meter__track">
                <i style={createEmotionMeterStyle(meter.value)} />
              </span>
              <input
                aria-label={`调整${meter.label}`}
                max={petEmotionMeterConfig.max}
                min={petEmotionMeterConfig.min}
                onChange={(event) => setEmotionMetric(meter.key, Number(event.target.value))}
                type="range"
                value={meter.value}
              />
            </label>
          );
        })}
      </div>

      <div className="emotion-actions">
        {emotionActions.map((action) => {
          const Icon = action.icon;

          return (
            <button
              className="control-panel__small-button"
              key={action.interaction}
              onClick={() => applyEmotionInteraction(action.interaction)}
              type="button"
            >
              <Icon aria-hidden="true" size={15} strokeWidth={2.2} />
              {action.label}
            </button>
          );
        })}
        <button className="control-panel__small-button" onClick={resetEmotion} type="button">
          <RotateCcw aria-hidden="true" size={15} strokeWidth={2.2} />
          重置
        </button>
      </div>
    </article>
  );

  const renderLibraryPage = () => (
    <section className="app-grid app-grid--library">
      <article className="control-panel__section">
        <div className="control-panel__section-title">
          <FolderPlus aria-hidden="true" size={18} strokeWidth={2.2} />
          <h2>系列</h2>
        </div>

        <form className="series-form" onSubmit={createSeries}>
          <input
            aria-label="新系列名称"
            onChange={(event) => setNewSeriesName(event.target.value)}
            placeholder="新系列名称"
            type="text"
            value={newSeriesName}
          />
          <button className="control-panel__mini-icon-button" title="创建系列" type="submit">
            <Plus aria-hidden="true" size={15} strokeWidth={2.4} />
          </button>
        </form>

        <div className="series-list">
          {allSeries.map((series) => (
            <div
              className={series.id === activeSeriesId ? "series-list__item is-active" : "series-list__item"}
              key={series.id}
            >
              <button
                className="series-list__select"
                onClick={() => setActiveSeriesId(series.id)}
                type="button"
              >
                <span>{series.name}</span>
                <small>{usePetStore.getState().getPetsBySeries(series.id).length}</small>
              </button>
              <label className="inline-name-editor">
                <span>系列名称</span>
                <input
                  aria-label={`修改${series.name}系列名称`}
                  onChange={(event) => updateDraftSeriesName(series.id, event.target.value)}
                  value={draftSeriesNamesById[series.id] ?? series.name}
                />
              </label>
              <div className="list-item-actions">
                <button
                  aria-label={`确认修改${series.name}系列名称`}
                  className="control-panel__mini-icon-button"
                  onClick={() => confirmSeriesName(series.id)}
                  title="确认名称"
                  type="button"
                >
                  <CheckCircle2 aria-hidden="true" size={15} strokeWidth={2.3} />
                </button>
                {!series.builtIn ? (
                  <button
                    aria-label={`删除${series.name}系列`}
                    className="control-panel__mini-icon-button control-panel__mini-icon-button--danger"
                    onClick={() => removeSeries(series.id)}
                    title="删除系列"
                    type="button"
                  >
                    <Trash2 aria-hidden="true" size={15} strokeWidth={2.3} />
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </article>

      <article className="control-panel__section">
        <div className="control-panel__section-title">
          <Package aria-hidden="true" size={18} strokeWidth={2.2} />
          <h2>宠物</h2>
        </div>
        <div className="pet-pack-list">
          {petsInSeries.length > 0 ? (
            petsInSeries.map((pet) => (
              <div
                className={pet.id === activePet.id ? "pet-pack-list__item is-active" : "pet-pack-list__item"}
                key={pet.id}
              >
                <div className="pet-pack-list__details">
                  <button
                    className="pet-pack-list__select"
                    onClick={() => openPetFromLibrary(pet.id)}
                    type="button"
                  >
                    <span>{pet.name}</span>
                    <small>{pet.species}</small>
                  </button>
                  <div className="inline-name-editor inline-name-editor--with-actions">
                    <label>
                      <span>宠物名称</span>
                      <input
                        aria-label={`修改${pet.name}宠物名称`}
                        onChange={(event) => updateDraftPetName(pet.id, event.target.value)}
                        value={draftPetNamesById[pet.id] ?? pet.name}
                      />
                    </label>
                    <div className="list-item-actions">
                      <button
                        aria-label={`确认修改${pet.name}宠物名称`}
                        className="control-panel__mini-icon-button"
                        onClick={() => confirmPetName(pet.id)}
                        title="确认名称"
                        type="button"
                      >
                        <CheckCircle2 aria-hidden="true" size={15} strokeWidth={2.3} />
                      </button>
                      {isCustomPet(pet.id) ? (
                        <button
                          aria-label={`删除${pet.name}`}
                          className="control-panel__mini-icon-button control-panel__mini-icon-button--danger"
                          onClick={() => removePet(pet.id)}
                          title="删除宠物"
                          type="button"
                        >
                          <Trash2 aria-hidden="true" size={15} strokeWidth={2.3} />
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
                <label className="pet-series-move">
                  <span>系列</span>
                  <select
                    aria-label={`更换${pet.name}所属系列`}
                    onChange={(event) => movePetToSeries(pet.id, event.target.value)}
                    value={pet.seriesId}
                  >
                    {allSeries.map((series) => (
                      <option key={series.id} value={series.id}>
                        {series.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            ))
          ) : (
            <p className="control-panel__empty">当前系列还没有宠物</p>
          )}
        </div>
      </article>
      <PetPackExchangePanel />
    </section>
  );

  const renderAiDialogueSettings = () => (
    <section className="ai-dialogue-settings">
      <article className="control-panel__section">
        <div className="control-panel__section-title control-panel__section-title--split">
          <span>
            <Bot aria-hidden="true" size={18} strokeWidth={2.2} />
            <h2>AI 对话</h2>
          </span>
          <button
            className="control-panel__small-button"
            onClick={() => setDraftAiDialogueSettings(defaultAiDialogueSettings)}
            type="button"
          >
            <RotateCcw aria-hidden="true" size={15} strokeWidth={2.2} />
            恢复默认
          </button>
        </div>

        <div className="ai-dialogue-settings__grid">
          <label className="settings-switch">
            <span>
              <strong>启用 AI 对话</strong>
              <small>状态变化和快捷互动会优先生成新文案</small>
            </span>
            <input
              checked={draftAiDialogueSettings.enabled}
              onChange={(event) =>
                updateDraftAiDialogueSettings({ enabled: event.target.checked })
              }
              type="checkbox"
            />
          </label>

          <label className="settings-switch">
            <span>
              <strong>本地文案兜底</strong>
              <small>AI 未配置或请求失败时继续显示可编辑文案</small>
            </span>
            <input
              checked={draftAiDialogueSettings.useLocalFallback}
              onChange={(event) =>
                updateDraftAiDialogueSettings({ useLocalFallback: event.target.checked })
              }
              type="checkbox"
            />
          </label>

          <label className="settings-field">
            <span>Base URL</span>
            <input
              onChange={(event) => updateDraftAiDialogueSettings({ baseUrl: event.target.value })}
              placeholder={aiDialogueConfig.defaultBaseUrl}
              type="url"
              value={draftAiDialogueSettings.baseUrl}
            />
          </label>

          <label className="settings-field">
            <span>模型</span>
            <input
              onChange={(event) => updateDraftAiDialogueSettings({ model: event.target.value })}
              placeholder={aiDialogueConfig.defaultModel}
              type="text"
              value={draftAiDialogueSettings.model}
            />
          </label>

          <label className="settings-field settings-field--full">
            <span>API Key</span>
            <input
              onChange={(event) => updateDraftAiDialogueSettings({ apiKey: event.target.value })}
              placeholder="sk-..."
              type="password"
              value={draftAiDialogueSettings.apiKey}
            />
          </label>

          <label className="position-control__field settings-field--full">
            <span>生成活泼度</span>
            <strong>{draftAiDialogueSettings.temperature.toFixed(2)}</strong>
            <input
              aria-label="调整 AI 对话生成活泼度"
              max={aiDialogueConfig.maxTemperature}
              min={aiDialogueConfig.minTemperature}
              onChange={(event) =>
                updateDraftAiDialogueSettings({ temperature: Number(event.target.value) })
              }
              step={aiDialogueConfig.temperatureStep}
              type="range"
              value={draftAiDialogueSettings.temperature}
            />
          </label>
        </div>
        <p className="ai-dialogue-settings__status">{aiTestStatus}</p>
        <div className="settings-actions settings-actions--end">
          <button
            className="control-panel__small-button"
            disabled={isAiTesting}
            onClick={() => void testAiDialogueSettings()}
            type="button"
          >
            <Bot aria-hidden="true" size={15} strokeWidth={2.2} />
            {isAiTesting ? "测试中" : "测试接口"}
          </button>
          <button
            className="control-panel__small-button settings-confirm-button"
            onClick={confirmAiDialogueSettings}
            type="button"
          >
            <CheckCircle2 aria-hidden="true" size={15} strokeWidth={2.2} />
            确认 AI 设置
          </button>
        </div>
      </article>

      <article className="control-panel__section">
        <div className="control-panel__section-title control-panel__section-title--split">
          <span>
            <KeyRound aria-hidden="true" size={18} strokeWidth={2.2} />
            <h2>宠物性格</h2>
          </span>
          <button
            className="control-panel__small-button"
            onClick={() => setDraftPetPersonality(createDefaultPetPersonality(activePet))}
            type="button"
          >
            <RotateCcw aria-hidden="true" size={15} strokeWidth={2.2} />
            恢复默认
          </button>
        </div>

        <label className="personality-editor">
          <span>{activePet.name} 的性格设定</span>
          <textarea
            onChange={(event) => setDraftPetPersonality(event.target.value)}
            rows={6}
            value={draftPetPersonality}
          />
        </label>
        <div className="settings-actions settings-actions--end">
          <button
            className="control-panel__small-button settings-confirm-button"
            onClick={confirmPetPersonality}
            type="button"
          >
            <CheckCircle2 aria-hidden="true" size={15} strokeWidth={2.2} />
            确认性格
          </button>
        </div>
      </article>
    </section>
  );

  const renderDialoguePage = () => (
    <section className="app-page">
      {renderAiDialogueSettings()}
      <article className="control-panel__section control-panel__section--full">
      <div className="control-panel__section-title control-panel__section-title--split">
        <span>
          <MessageSquareText aria-hidden="true" size={18} strokeWidth={2.2} />
          <h2>对话文案</h2>
        </span>
        <button
          className="control-panel__small-button"
          onClick={() => resetPetDialogue(activePet.id)}
          type="button"
        >
          <RotateCcw aria-hidden="true" size={15} strokeWidth={2.2} />
          恢复默认
        </button>
      </div>

      <div className="dialogue-editor">
        {activePetStates.map((state) => (
          <section className="dialogue-editor__state" key={state.id}>
            <div className="dialogue-editor__state-header">
              <h3>{state.label}</h3>
              <button
                aria-label={`新增${state.label}文案`}
                className="control-panel__mini-icon-button"
                onClick={() => addLine(activePet.id, state.id)}
                title="新增文案"
                type="button"
              >
                <Plus aria-hidden="true" size={15} strokeWidth={2.4} />
              </button>
            </div>

            <div className="dialogue-editor__lines">
              {(dialogueLinesByState[state.id] ?? []).map((line) => (
                <label className="dialogue-editor__line" key={line.id}>
                  <span>文案</span>
                  <textarea
                    onChange={(event) =>
                      updateLineText(activePet.id, state.id, line.id, event.target.value)
                    }
                    rows={2}
                    value={line.text}
                  />
                  <button
                    aria-label="删除文案"
                    className="control-panel__mini-icon-button"
                    onClick={() => removeLine(activePet.id, state.id, line.id)}
                    title="删除文案"
                    type="button"
                  >
                    <Trash2 aria-hidden="true" size={15} strokeWidth={2.2} />
                  </button>
                </label>
              ))}
            </div>
          </section>
        ))}
      </div>
      </article>
    </section>
  );

  const renderAppearanceSettings = () => (
    <article className="control-panel__section control-panel__section--full appearance-settings">
      <div className="control-panel__section-title control-panel__section-title--split">
        <span>
          <Paintbrush aria-hidden="true" size={18} strokeWidth={2.2} />
          <h2>后台个性化</h2>
        </span>
        <button
          className="control-panel__small-button"
          onClick={() => setDraftPreferences(defaultControlPanelPreferences)}
          type="button"
        >
          <RotateCcw aria-hidden="true" size={15} strokeWidth={2.2} />
          恢复默认
        </button>
      </div>

      <div className="appearance-settings__layout">
        <section className="appearance-preview" aria-label="后台头像预览">
          <div className="control-panel__brand control-panel__brand--preview">
            <span className={draftPreferences.avatarImageDataUrl ? "has-image" : ""}>
              {draftPreferences.avatarImageDataUrl ? (
                <img alt="后台头像" draggable={false} src={draftPreferences.avatarImageDataUrl} />
              ) : (
                draftPreferences.avatarText
              )}
            </span>
            <div>
              <strong>{draftPreferences.panelName}</strong>
              <small>{draftPreferences.panelSubtitle}</small>
            </div>
          </div>
        </section>

        <section className="appearance-form" aria-label="后台个性化设置">
          <label className="settings-field">
            <span>后台名称</span>
            <input
              onChange={(event) => updateDraftPreferences({ panelName: event.target.value })}
              type="text"
              value={draftPreferences.panelName}
            />
          </label>

          <label className="settings-field">
            <span>副标题</span>
            <input
              onChange={(event) => updateDraftPreferences({ panelSubtitle: event.target.value })}
              type="text"
              value={draftPreferences.panelSubtitle}
            />
          </label>

          <label className="settings-field">
            <span>头像文字</span>
            <input
              maxLength={2}
              onChange={(event) => updateDraftPreferences({ avatarText: event.target.value })}
              type="text"
              value={draftPreferences.avatarText}
            />
          </label>

          <div className="appearance-upload">
            <label className="control-panel__primary-button">
              上传头像图片
              <input accept="image/*" onChange={uploadPanelAvatar} type="file" />
            </label>
            <button
              className="control-panel__small-button"
              disabled={!draftPreferences.avatarImageDataUrl}
              onClick={() => updateDraftPreferences({ avatarImageDataUrl: undefined })}
              type="button"
            >
              移除头像
            </button>
          </div>

          <div className="appearance-colors">
            <label className="settings-color">
              <span>背景颜色</span>
              <input
                onChange={(event) =>
                  updateDraftPreferences({ backgroundColor: event.target.value })
                }
                type="color"
                value={draftPreferences.backgroundColor}
              />
            </label>
            <label className="settings-color">
              <span>主色</span>
              <input
                onChange={(event) => updateDraftPreferences({ accentColor: event.target.value })}
                type="color"
                value={draftPreferences.accentColor}
              />
            </label>
          </div>

          <div className="settings-actions settings-actions--end">
            <button
              className="control-panel__small-button settings-confirm-button"
              onClick={confirmPreferences}
              type="button"
            >
              <CheckCircle2 aria-hidden="true" size={15} strokeWidth={2.2} />
              确认个性化
            </button>
          </div>
        </section>
      </div>
    </article>
  );

  const renderPage = () => {
    if (page === "library") {
      return renderLibraryPage();
    }

    if (page === "market") {
      return <PetMarketplacePanel onOpenLibrary={() => setPage("library")} />;
    }

    if (page === "creator") {
      return <PetCreatorPanel editPetId={creatorEditPetId} />;
    }

    if (page === "dialogue") {
      return renderDialoguePage();
    }

    if (page === "settings") {
      return (
        <section className="app-page">
          {renderAppearanceSettings()}
          <section className="app-grid app-grid--two">
            <article className="control-panel__section">{renderSizeControl()}</article>
            <article className="control-panel__section">{renderControlsPositionControl()}</article>
            <article className="control-panel__section">
              <div className="control-panel__section-title">
                <RefreshCw aria-hidden="true" size={18} strokeWidth={2.2} />
                <h2>更新</h2>
              </div>
              <dl className="control-panel__definition-grid control-panel__definition-grid--single">
                <div>
                  <dt>状态</dt>
                  <dd>{updateStatus}</dd>
                </div>
              </dl>
              <button className="control-panel__primary-button" onClick={checkUpdates} type="button">
                <RefreshCw aria-hidden="true" size={16} strokeWidth={2.3} />
                检查更新
              </button>
            </article>
          </section>
        </section>
      );
    }

    return (
      <section className="app-page app-page--home">
        <article className="app-hero">
          <div>
            <p className="control-panel__eyebrow">当前宠物</p>
            <h2>{activePet.name}</h2>
            <p>
              {activeSeries?.name ?? "默认系列"} / {activePet.species} /{" "}
              {getPetStateLabel(currentState, activePet)}
            </p>
          </div>
          <div className="app-hero__metrics">
            <span>{activePetStates.length} 个状态</span>
            <span>{stateImageCount} 张状态图</span>
            <span>{Math.round(petSizeScale * 100)}% 大小</span>
          </div>
        </article>

        {renderEmotionPanel()}

        <section className="app-grid app-grid--two">
          <article className="control-panel__section">
            <div className="control-panel__section-title">
              <CheckCircle2 aria-hidden="true" size={18} strokeWidth={2.2} />
              <h2>状态切换</h2>
            </div>
            {renderStatePicker()}
          </article>

          <article className="control-panel__section">{renderSizeControl()}</article>
        </section>
      </section>
    );
  };

  return (
    <main className="control-panel control-panel--app" style={controlPanelStyle}>
      <aside className="control-panel__sidebar">
        <div className="control-panel__brand">
          <span className={avatarImageDataUrl ? "has-image" : ""}>
            {avatarImageDataUrl ? (
              <img alt="后台头像" draggable={false} src={avatarImageDataUrl} />
            ) : (
              avatarText
            )}
          </span>
          <div>
            <strong>{panelName}</strong>
            <small>{panelSubtitle}</small>
          </div>
        </div>

        <nav className="control-panel__nav" aria-label="后台页面">
          {navigationItems.map((item) => {
            const Icon = item.icon;

            return (
                <button
                  className={page === item.id ? "control-panel__nav-item is-active" : "control-panel__nav-item"}
                  key={item.id}
                  onClick={() => {
                    if (item.id === "creator") {
                      setCreatorEditPetId(undefined);
                    }
                    setPage(item.id);
                  }}
                  type="button"
                >
                <Icon aria-hidden="true" size={18} strokeWidth={2.2} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="control-panel__sidebar-card">
          <small>正在使用</small>
          <strong>{activePet.name}</strong>
          <span>{getPetStateLabel(currentState, activePet)}</span>
        </div>
      </aside>

      <section className="control-panel__content">
        <header className="control-panel__topbar">
          <div>
            <p className="control-panel__eyebrow">{currentPage.eyebrow}</p>
            <h1>{currentPage.title}</h1>
          </div>
          <button
            aria-label="检查更新"
            className="control-panel__icon-button"
            onClick={checkUpdates}
            title="检查更新"
            type="button"
          >
            <RefreshCw aria-hidden="true" size={18} strokeWidth={2.2} />
          </button>
        </header>

        {renderPage()}
      </section>
    </main>
  );
};
