import type { ChangeEvent, ReactElement } from "react";
import { useEffect, useMemo, useState } from "react";
import { ImagePlus, Paintbrush, Plus, Save, Trash2, X } from "lucide-react";
import {
  createCustomPet,
  createDefaultPetDraft,
  createDraftFromPet,
  createDraftFromTemplate,
  createImagePetDraft,
  createImagePetSize,
  createPreviewPet,
  type PetCreatorDraft
} from "../pet/creator/createCustomPet";
import { petCreatorTemplates } from "../pet/creator/petCreatorTemplates";
import { removeImageBackground } from "../pet/creator/removeImageBackground";
import { PetRenderer } from "../pet/components/PetRenderer";
import {
  createCustomPetState,
  getPetStateLabel,
  getPetStateOptions
} from "../pet/stateOptions";
import { PetRenderState, PetVisualFamily, type PetImageAsset, type PetStateId } from "../pet/types";
import { usePetStore } from "../store/petStore";

const colorFields = [
  { key: "furPrimary", label: "主色" },
  { key: "furSecondary", label: "阴影" },
  { key: "furAccent", label: "耳朵" },
  { key: "furLight", label: "浅色" },
  { key: "eye", label: "眼睛" }
] as const;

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

const readImageDimensions = (dataUrl: string): Promise<Pick<PetImageAsset, "widthPx" | "heightPx">> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () =>
      resolve({
        widthPx: image.naturalWidth,
        heightPx: image.naturalHeight
      });
    image.onerror = () => reject(new Error("Failed to read image dimensions."));
    image.src = dataUrl;
  });

const createImageAsset = async (dataUrl: string, fileName: string): Promise<PetImageAsset> => ({
  dataUrl,
  fileName,
  ...(await readImageDimensions(dataUrl))
});

const createCutoutImageAsset = async (
  file: File
): Promise<{ imageAsset: PetImageAsset; didRemoveBackground: boolean }> => {
  const dataUrl = await readFileAsDataUrl(file);

  try {
    const cutoutDataUrl = await removeImageBackground(dataUrl);
    return {
      imageAsset: await createImageAsset(cutoutDataUrl, file.name),
      didRemoveBackground: true
    };
  } catch {
    return {
      imageAsset: await createImageAsset(dataUrl, file.name),
      didRemoveBackground: false
    };
  }
};

const getStateImageCount = (draft: PetCreatorDraft): number =>
  Object.keys(draft.stateImageAssets ?? {}).length;

type PetCreatorPanelProps = {
  editPetId?: string;
};

const createBlankDraft = (seriesId: string): PetCreatorDraft => ({
  ...createDefaultPetDraft(),
  seriesId
});

export const PetCreatorPanel = ({ editPetId }: PetCreatorPanelProps): ReactElement => {
  const activeSeriesId = usePetStore((store) => store.activeSeriesId);
  const [draft, setDraft] = useState<PetCreatorDraft>(() => createBlankDraft(activeSeriesId));
  const [status, setStatus] = useState("选择模板后可以保存到当前系列");
  const [previewState, setPreviewState] = useState<PetStateId>(PetRenderState.Idle);
  const [newStateLabel, setNewStateLabel] = useState("");
  const addCustomPet = usePetStore((store) => store.addCustomPet);
  const updateCustomPet = usePetStore((store) => store.updateCustomPet);
  const deleteCustomPet = usePetStore((store) => store.deleteCustomPet);
  const isEditingCustomPet = Boolean(draft.id && usePetStore.getState().isCustomPet(draft.id));
  const previewPet = useMemo(() => createPreviewPet(draft), [draft]);
  const stateOptions = useMemo(() => getPetStateOptions(draft), [draft]);
  const draftStateImageCount = getStateImageCount(draft);
  const isImageDraft = Boolean(draft.imageAsset) || draftStateImageCount > 0;

  const persistImageDraft = (nextDraft: PetCreatorDraft): PetCreatorDraft => {
    const seriesId = nextDraft.seriesId || activeSeriesId;
    const existingId =
      nextDraft.id && usePetStore.getState().isCustomPet(nextDraft.id)
        ? nextDraft.id
        : undefined;
    const petDraft = existingId ? nextDraft : { ...nextDraft, id: undefined };
    const pet = createCustomPet({ ...petDraft, seriesId }, existingId, seriesId);

    if (existingId) {
      updateCustomPet(pet);
    } else {
      addCustomPet(pet);
    }

    return createDraftFromPet(pet);
  };

  const persistExistingImageDraft = (nextDraft: PetCreatorDraft): PetCreatorDraft => {
    if (!nextDraft.id || !usePetStore.getState().isCustomPet(nextDraft.id)) {
      return nextDraft;
    }

    return persistImageDraft(nextDraft);
  };

  useEffect(() => {
    const targetPet = editPetId ? usePetStore.getState().getPetById(editPetId) : undefined;

    if (targetPet) {
      const isCustomTarget = usePetStore.getState().isCustomPet(targetPet.id);
      setDraft(
        isCustomTarget
          ? createDraftFromPet(targetPet)
          : {
              ...createDraftFromPet(targetPet),
              id: undefined,
              name: `${targetPet.name} 副本`,
              seriesId: activeSeriesId
            }
      );
      setPreviewState(PetRenderState.Idle);
      setStatus(
        isCustomTarget
          ? "正在编辑当前自定义宠物"
          : "正在以副本方式查看内置宠物，可保存为新宠物"
      );
      return;
    }

    setDraft(createBlankDraft(activeSeriesId));
    setPreviewState(PetRenderState.Idle);
    setStatus("选择模板后可以保存到当前系列");
  }, [activeSeriesId, editPetId]);

  const resetCreator = (message = "选择模板后可以保存到当前系列") => {
    setDraft(createBlankDraft(activeSeriesId));
    setPreviewState(PetRenderState.Idle);
    setNewStateLabel("");
    setStatus(message);
  };

  useEffect(() => {
    if (stateOptions.some((state) => state.id === previewState)) {
      return;
    }

    setPreviewState(PetRenderState.Idle);
  }, [previewState, stateOptions]);

  const updateTextField =
    (field: "name" | "species") => (event: ChangeEvent<HTMLInputElement>) => {
      setDraft((currentDraft) => ({
        ...currentDraft,
        [field]: event.target.value
      }));
    };

  const updateColorField =
    (field: keyof PetCreatorDraft["palette"]) => (event: ChangeEvent<HTMLInputElement>) => {
      setDraft((currentDraft) => ({
        ...currentDraft,
        size: undefined,
        imageAsset: undefined,
        stateImageAssets: undefined,
        customStates: undefined,
        palette: {
          ...currentDraft.palette,
          [field]: event.target.value
        }
      }));
    };

  const applyTemplate = (templateId: (typeof petCreatorTemplates)[number]["id"]) => {
    setDraft({
      ...createDraftFromTemplate(templateId),
      seriesId: activeSeriesId
    });
    setPreviewState(PetRenderState.Idle);
    setStatus("模板已应用，可继续调整后保存");
  };

  const uploadImage = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setStatus("正在自动抠背景...");

    const { imageAsset, didRemoveBackground } = await createCutoutImageAsset(file);
    const imageDraft = createImagePetDraft(imageAsset);
    const shouldKeepText = Boolean(
      draft.id || draft.imageAsset || getStateImageCount(draft) > 0
    );
    const nextDraft = persistImageDraft({
      ...imageDraft,
      id: draft.id,
      name: shouldKeepText ? draft.name : imageDraft.name,
      species: shouldKeepText ? draft.species : imageDraft.species,
      seriesId: activeSeriesId,
      size: imageDraft.size,
      customStates: draft.customStates,
      stateImageAssets: draft.stateImageAssets
    });
    setDraft(nextDraft);
    setPreviewState(PetRenderState.Idle);
    setStatus(
      didRemoveBackground
        ? "默认图片已自动抠背景，并已自动保存到宠物包"
        : "默认图片已载入并自动保存，抠背景失败，已保留原图"
    );

    event.target.value = "";
  };

  const uploadStateImage =
    (state: PetStateId) => async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) {
        return;
      }

      const stateLabel = getPetStateLabel(state, draft);
      setStatus(`正在处理「${stateLabel}」状态图片...`);
      const { imageAsset, didRemoveBackground } = await createCutoutImageAsset(file);
      const nextDraft = persistImageDraft({
        ...draft,
        species: draft.species.trim() || "image",
        visualFamily: PetVisualFamily.Image,
        size:
          state === PetRenderState.Idle
            ? createImagePetSize(imageAsset) ?? draft.size
            : draft.size ?? createImagePetSize(imageAsset),
        imageAsset: draft.imageAsset ?? imageAsset,
        stateImageAssets: {
          ...draft.stateImageAssets,
          [state]: imageAsset
        }
      });
      setDraft(nextDraft);
      setPreviewState(state);
      setStatus(
        didRemoveBackground
          ? `已为「${stateLabel}」状态上传图片并抠背景，已自动保存`
          : `已为「${stateLabel}」状态上传图片并自动保存，抠背景失败，已保留原图`
      );
      event.target.value = "";
    };

  const clearStateImage = (state: PetStateId) => {
    const { [state]: _removedAsset, ...remainingStateImages } = draft.stateImageAssets ?? {};
    const nextDraft = persistExistingImageDraft({
      ...draft,
      stateImageAssets:
        Object.keys(remainingStateImages).length > 0 ? remainingStateImages : undefined
    });
    setDraft(nextDraft);
    setStatus(`已移除「${getPetStateLabel(state, draft)}」状态图片，并已自动保存`);
  };

  const addCustomState = () => {
    const label = newStateLabel.trim();
    if (!label) {
      return;
    }

    const hasDuplicateLabel = stateOptions.some(
      (state) => state.label.toLocaleLowerCase() === label.toLocaleLowerCase()
    );
    if (hasDuplicateLabel) {
      setStatus("这个状态名称已经存在");
      return;
    }

    const customState = createCustomPetState(label, draft.customStates);
    const nextDraft = persistExistingImageDraft({
      ...draft,
      customStates: [...(draft.customStates ?? []), customState]
    });
    setDraft(nextDraft);
    setNewStateLabel("");
    setPreviewState(customState.id);
    setStatus(`已新增「${customState.label}」状态`);
  };

  const deleteCustomState = (state: PetStateId) => {
    const stateLabel = getPetStateLabel(state, draft);
    const { [state]: _removedAsset, ...remainingStateImages } = draft.stateImageAssets ?? {};
    const nextDraft = persistExistingImageDraft({
      ...draft,
      customStates: draft.customStates?.filter((customState) => customState.id !== state),
      stateImageAssets:
        Object.keys(remainingStateImages).length > 0 ? remainingStateImages : undefined
    });
    setDraft(nextDraft);
    setPreviewState(PetRenderState.Idle);
    setStatus(`已删除「${stateLabel}」状态，并已自动保存`);
  };

  const saveNewPet = () => {
    const seriesId = draft.seriesId || activeSeriesId;
    if (draft.id && usePetStore.getState().isCustomPet(draft.id)) {
      updateCustomPet(createCustomPet({ ...draft, seriesId }, draft.id, seriesId));
      resetCreator("已保存当前宠物，可以继续创建下一只");
      return;
    }

    addCustomPet(createCustomPet({ ...draft, id: undefined, seriesId }, undefined, seriesId));
    resetCreator("已保存为新宠物，可以继续创建下一只");
  };

  const saveChanges = () => {
    if (!draft.id || !isEditingCustomPet) {
      saveNewPet();
      return;
    }

    updateCustomPet(createCustomPet(draft, draft.id));
    setStatus("已更新当前宠物");
  };

  const deletePet = () => {
    if (!draft.id || !isEditingCustomPet) {
      return;
    }

    deleteCustomPet(draft.id);
    setDraft({
      ...createDefaultPetDraft(),
      seriesId: activeSeriesId
    });
    setStatus("已删除自定义宠物");
  };

  return (
    <article className="control-panel__section control-panel__section--full pet-creator">
      <div className="control-panel__section-title control-panel__section-title--split">
        <span>
          <Paintbrush aria-hidden="true" size={18} strokeWidth={2.2} />
          <h2>宠物创建器</h2>
        </span>
        <small>{status}</small>
      </div>

      <div className="pet-creator__layout">
        <div className="pet-creator__form">
          <div className="pet-creator__templates" aria-label="宠物模板">
            {petCreatorTemplates.map((template) => (
              <button
                className={
                  draft.visualFamily === template.id && !isImageDraft
                    ? "pet-creator__template is-active"
                    : "pet-creator__template"
                }
                key={template.id}
                onClick={() => applyTemplate(template.id)}
                type="button"
              >
                {template.label}
              </button>
            ))}
          </div>

          <div className="pet-creator__upload">
            <label className="control-panel__primary-button">
              <ImagePlus aria-hidden="true" size={16} strokeWidth={2.3} />
              上传默认图片
              <input accept="image/*" onChange={uploadImage} type="file" />
            </label>
          </div>

          <div className="pet-creator__state-images">
            <div className="pet-creator__subhead">
              <span>状态图片</span>
              <small>{draftStateImageCount}/{stateOptions.length}</small>
            </div>

            <div className="pet-creator__state-form">
              <input
                aria-label="新增状态名称"
                onChange={(event) => setNewStateLabel(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addCustomState();
                  }
                }}
                placeholder="新增状态名称"
                type="text"
                value={newStateLabel}
              />
              <button
                className="control-panel__mini-icon-button"
                onClick={addCustomState}
                title="新增状态"
                type="button"
              >
                <Plus aria-hidden="true" size={15} strokeWidth={2.4} />
              </button>
            </div>

            <div className="pet-creator__state-grid">
              {stateOptions.map((state) => {
                const stateImageAsset = draft.stateImageAssets?.[state.id];

                return (
                  <section
                    className={
                      previewState === state.id
                        ? "pet-creator__state-card is-active"
                        : "pet-creator__state-card"
                    }
                    key={state.id}
                  >
                    <button
                      className="pet-creator__state-select"
                      onClick={() => setPreviewState(state.id)}
                      type="button"
                    >
                      <span>{state.label}</span>
                      <small>{stateImageAsset ? "已上传" : "默认图"}</small>
                    </button>

                    <div className="pet-creator__state-thumb">
                      {stateImageAsset ? (
                        <img alt={state.label} draggable={false} src={stateImageAsset.dataUrl} />
                      ) : (
                        <span>{state.label}</span>
                      )}
                    </div>

                    <div className="pet-creator__state-actions">
                      <label className="control-panel__small-button">
                        <ImagePlus aria-hidden="true" size={14} strokeWidth={2.3} />
                        上传
                        <input accept="image/*" onChange={uploadStateImage(state.id)} type="file" />
                      </label>
                      <button
                        aria-label={`移除${state.label}状态图片`}
                        className="control-panel__mini-icon-button"
                        disabled={!stateImageAsset}
                        onClick={() => clearStateImage(state.id)}
                        title="移除状态图片"
                        type="button"
                      >
                        <X aria-hidden="true" size={14} strokeWidth={2.4} />
                      </button>
                      {!state.builtIn ? (
                        <button
                          aria-label={`删除${state.label}状态`}
                          className="control-panel__mini-icon-button"
                          onClick={() => deleteCustomState(state.id)}
                          title="删除状态"
                          type="button"
                        >
                          <Trash2 aria-hidden="true" size={14} strokeWidth={2.2} />
                        </button>
                      ) : null}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>

          <label className="pet-creator__field">
            <span>名字</span>
            <input onChange={updateTextField("name")} type="text" value={draft.name} />
          </label>

          <label className="pet-creator__field">
            <span>物种</span>
            <input onChange={updateTextField("species")} type="text" value={draft.species} />
          </label>

          <div className="pet-creator__palette">
            {colorFields.map((field) => (
              <label className="pet-creator__color" key={field.key}>
                <span>{field.label}</span>
                <input
                  disabled={isImageDraft}
                  onChange={updateColorField(field.key)}
                  type="color"
                  value={draft.palette[field.key]}
                />
              </label>
            ))}
          </div>

          <div className="pet-creator__actions">
            <button className="control-panel__primary-button" onClick={saveNewPet} type="button">
              <Save aria-hidden="true" size={16} strokeWidth={2.3} />
              保存为新宠物
            </button>
            <button
              className="control-panel__small-button"
              disabled={!isEditingCustomPet}
              onClick={saveChanges}
              type="button"
            >
              <Save aria-hidden="true" size={15} strokeWidth={2.2} />
              保存修改
            </button>
            <button
              className="control-panel__danger-button"
              disabled={!isEditingCustomPet}
              onClick={deletePet}
              type="button"
            >
              <Trash2 aria-hidden="true" size={15} strokeWidth={2.2} />
              删除
            </button>
          </div>
        </div>

        <div className="pet-creator__preview" aria-label="宠物预览">
          <div className="pet-creator__preview-toolbar">
            {stateOptions.map((state) => (
              <button
                className={
                  previewState === state.id
                    ? "pet-creator__preview-state is-active"
                    : "pet-creator__preview-state"
                }
                key={state.id}
                onClick={() => setPreviewState(state.id)}
                type="button"
              >
                {state.label}
              </button>
            ))}
          </div>
          <PetRenderer pet={previewPet} state={previewState} />
        </div>
      </div>
    </article>
  );
};
