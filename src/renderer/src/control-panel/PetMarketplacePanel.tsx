import type { ChangeEvent, FormEvent, ReactElement } from "react";
import { useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  FolderOpen,
  PackageOpen,
  Plus,
  Sparkles,
  Trash2,
  Upload
} from "lucide-react";
import {
  createCustomPet,
  createDraftFromTemplate,
  createImagePetDraft,
  createPreviewPet
} from "../pet/creator/createCustomPet";
import { petCreatorTemplates } from "../pet/creator/petCreatorTemplates";
import { removeImageBackground } from "../pet/creator/removeImageBackground";
import { PetRenderer } from "../pet/components/PetRenderer";
import { importPetPackBundle, parsePetPackBundle } from "../pet/packs/petPackBundle";
import type { MarketplaceEntry } from "../store/petMarketplaceStore";
import { usePetMarketplaceStore } from "../store/petMarketplaceStore";
import { usePetStore } from "../store/petStore";

type PetMarketplacePanelProps = {
  onOpenLibrary: () => void;
};

const marketplaceSeriesName = "市场精选";

type MarketplaceEntryDraft = {
  title: string;
  author: string;
  description: string;
  tags: string;
  version: string;
  coverImageDataUrl?: string;
  bundleJson?: string;
  bundleFileName?: string;
};

const emptyMarketplaceEntryDraft: MarketplaceEntryDraft = {
  title: "",
  author: "",
  description: "",
  tags: "",
  version: "1.0.0"
};

const readTextFile = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
        return;
      }

      reject(new Error("无法读取这个宠物包文件。"));
    };
    reader.onerror = () => reject(reader.error ?? new Error("无法读取这个宠物包文件。"));
    reader.readAsText(file, "utf-8");
  });

const readFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
        return;
      }

      reject(new Error("无法读取这张封面图。"));
    };
    reader.onerror = () => reject(reader.error ?? new Error("无法读取这张封面图。"));
    reader.readAsDataURL(file);
  });

const parseTags = (tags: string): string[] =>
  tags
    .split(/[，,]/)
    .map((tag) => tag.trim())
    .filter(Boolean);

const readImageDimensions = (
  dataUrl: string
): Promise<{ widthPx?: number; heightPx?: number }> =>
  new Promise((resolve) => {
    const image = new Image();
    image.onload = () =>
      resolve({
        widthPx: image.naturalWidth,
        heightPx: image.naturalHeight
      });
    image.onerror = () => resolve({});
    image.src = dataUrl;
  });

const createCutoutImageAsset = async (
  dataUrl: string,
  fileName: string
): Promise<{
  imageAsset: {
    dataUrl: string;
    fileName: string;
    widthPx?: number;
    heightPx?: number;
  };
  didRemoveBackground: boolean;
}> => {
  try {
    const cutoutDataUrl = await removeImageBackground(dataUrl);
    return {
      imageAsset: {
        dataUrl: cutoutDataUrl,
        fileName,
        ...(await readImageDimensions(cutoutDataUrl))
      },
      didRemoveBackground: true
    };
  } catch {
    return {
      imageAsset: {
        dataUrl,
        fileName,
        ...(await readImageDimensions(dataUrl))
      },
      didRemoveBackground: false
    };
  }
};

const getOrCreateMarketplaceSeriesId = (): string => {
  const store = usePetStore.getState();
  const existingSeries = store
    .getAllSeries()
    .find((series) => series.name === marketplaceSeriesName);

  return existingSeries?.id ?? store.addSeries(marketplaceSeriesName);
};

const restoreActivePet = (petId: string): void => {
  const store = usePetStore.getState();
  if (store.getPetById(petId)) {
    store.setActivePetId(petId);
  }
};

export const PetMarketplacePanel = ({
  onOpenLibrary
}: PetMarketplacePanelProps): ReactElement => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const entryCoverInputRef = useRef<HTMLInputElement>(null);
  const entryBundleInputRef = useRef<HTMLInputElement>(null);
  const activePetId = usePetStore((store) => store.activePetId);
  const petRevision = usePetStore((store) => store.revision);
  const marketplaceRevision = usePetMarketplaceStore((store) => store.revision);
  const addMarketplaceEntry = usePetMarketplaceStore((store) => store.addEntry);
  const deleteMarketplaceEntry = usePetMarketplaceStore((store) => store.deleteEntry);
  const [status, setStatus] = useState("可以安装模板宠物，也可以从本地安装导出的宠物包。");
  const [isImporting, setIsImporting] = useState(false);
  const [entryDraft, setEntryDraft] = useState<MarketplaceEntryDraft>(
    emptyMarketplaceEntryDraft
  );

  const featuredTemplates = useMemo(
    () =>
      petCreatorTemplates.map((template) => ({
        template,
        previewPet: createPreviewPet(createDraftFromTemplate(template.id))
      })),
    []
  );

  const installedSeries = useMemo(
    () =>
      usePetStore
        .getState()
        .getAllSeries()
        .map((series) => ({
          series,
          pets: usePetStore.getState().getPetsBySeries(series.id)
        })),
    [petRevision]
  );

  const installedPetCount = installedSeries.reduce(
    (total, item) => total + item.pets.length,
    0
  );

  const customMarketplaceEntries = useMemo(
    () => usePetMarketplaceStore.getState().getEntries(),
    [marketplaceRevision]
  );

  const installTemplate = (templateId: (typeof petCreatorTemplates)[number]["id"]) => {
    const previousActivePetId = usePetStore.getState().activePetId;
    const seriesId = getOrCreateMarketplaceSeriesId();
    const pet = createCustomPet(createDraftFromTemplate(templateId), undefined, seriesId);
    usePetStore.getState().addCustomPet(pet);
    restoreActivePet(previousActivePetId);
    setStatus(`已安装「${pet.name}」到「${marketplaceSeriesName}」。`);
  };

  const selectPet = (petId: string) => {
    const pet = usePetStore.getState().getPetById(petId);
    if (!pet) {
      return;
    }

    usePetStore.getState().setActivePetId(petId);
    setStatus(`已切换到「${pet.name}」。`);
  };

  const updateEntryDraft = (
    field: keyof MarketplaceEntryDraft,
    value: string | undefined
  ) => {
    setEntryDraft((draft) => ({
      ...draft,
      [field]: value
    }));
  };

  const saveMarketplaceEntry = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!entryDraft.title.trim()) {
      setStatus("先给市场条目起一个名字。");
      return;
    }

    const entryId = addMarketplaceEntry({
      title: entryDraft.title,
      author: entryDraft.author,
      description: entryDraft.description,
      tags: parseTags(entryDraft.tags),
      version: entryDraft.version,
      coverImageDataUrl: entryDraft.coverImageDataUrl,
      bundleJson: entryDraft.bundleJson,
      bundleFileName: entryDraft.bundleFileName
    });

    setEntryDraft(emptyMarketplaceEntryDraft);
    setStatus(`已添加市场条目「${usePetMarketplaceStore.getState().entriesById[entryId].title}」。`);
  };

  const pickEntryCover = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    try {
      setStatus("正在自动抠背景...");
      const { imageAsset, didRemoveBackground } = await createCutoutImageAsset(
        await readFileAsDataUrl(file),
        file.name
      );
      updateEntryDraft("coverImageDataUrl", imageAsset.dataUrl);
      setStatus(didRemoveBackground ? "封面图已添加，并自动去掉背景。" : "封面图已添加，自动去背景失败，已保留原图。");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "封面图读取失败。");
    } finally {
      event.target.value = "";
    }
  };

  const bindEntryBundle = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    try {
      const bundleJson = await readTextFile(file);
      parsePetPackBundle(bundleJson);
      setEntryDraft((draft) => ({
        ...draft,
        bundleJson,
        bundleFileName: file.name
      }));
      setStatus(`已绑定宠物包「${file.name}」。`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "绑定失败：无法识别这个宠物包。");
    } finally {
      event.target.value = "";
    }
  };

  const installMarketplaceEntry = async (entry: MarketplaceEntry) => {
    if (!entry.bundleJson && !entry.coverImageDataUrl) {
      setStatus(`「${entry.title}」需要绑定 JSON，或上传封面图来创建图片宠物。`);
      return;
    }

    try {
      if (entry.bundleJson) {
        const previousActivePetId = usePetStore.getState().activePetId;
        const result = importPetPackBundle(parsePetPackBundle(entry.bundleJson));
        restoreActivePet(previousActivePetId);
        setStatus(`已安装「${entry.title}」：新增 ${result.petCount} 只宠物。`);
        return;
      }

      if (entry.coverImageDataUrl) {
        setStatus("正在用封面创建宠物，并自动抠背景...");
        const { imageAsset, didRemoveBackground } = await createCutoutImageAsset(
          entry.coverImageDataUrl,
          `${entry.title}.png`
        );
        const seriesId = getOrCreateMarketplaceSeriesId();
        const draft = createImagePetDraft(imageAsset);
        const pet = createCustomPet(
          {
            ...draft,
            name: entry.title,
            species: entry.tags.join("/") || "image",
            seriesId
          },
          undefined,
          seriesId
        );

        usePetStore.getState().addCustomPet(pet);
        usePetStore.getState().setActivePetId(pet.id);
        setStatus(
          didRemoveBackground
            ? `已用「${entry.title}」的封面创建图片宠物，背景已去掉。`
            : `已用「${entry.title}」的封面创建图片宠物，自动去背景失败，已保留原图。`
        );
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "安装失败：无法识别这个宠物包。");
    }
  };

  const removeMarketplaceEntry = (entry: MarketplaceEntry) => {
    deleteMarketplaceEntry(entry.id);
    setStatus(`已删除市场条目「${entry.title}」。`);
  };

  const importPetPack = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setIsImporting(true);
    setStatus("正在安装本地宠物包...");

    try {
      const previousActivePetId = usePetStore.getState().activePetId;
      const bundle = parsePetPackBundle(await readTextFile(file));
      const result = importPetPackBundle(bundle);
      restoreActivePet(previousActivePetId);
      setStatus(
        `安装完成：新增 ${result.petCount} 只宠物、${result.seriesCount} 个系列。`
      );
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "安装失败：无法识别这个宠物包。");
    } finally {
      setIsImporting(false);
      event.target.value = "";
    }
  };

  return (
    <section className="app-page marketplace-page">
      <article className="marketplace-hero">
        <div>
          <p className="control-panel__eyebrow">本地市场</p>
          <h2>宠物包图鉴</h2>
          <p>从模板或本地文件安装宠物包，后续可以扩展成线上商店。</p>
        </div>
        <div className="marketplace-hero__stats">
          <span>{featuredTemplates.length} 个模板</span>
          <span>{installedSeries.length} 个系列</span>
          <span>{installedPetCount} 只宠物</span>
        </div>
      </article>

      <article className="control-panel__section marketplace-section">
        <div className="control-panel__section-title control-panel__section-title--split">
          <span>
            <Sparkles aria-hidden="true" size={18} strokeWidth={2.2} />
            <h2>精选模板</h2>
          </span>
          <small>{status}</small>
        </div>

        <div className="marketplace-template-grid">
          {featuredTemplates.map(({ template, previewPet }) => (
            <article className="marketplace-card" key={template.id}>
              <div className="marketplace-card__preview">
                <PetRenderer pet={previewPet} displayScale={0.46} />
              </div>
              <div className="marketplace-card__body">
                <span>{template.label}</span>
                <strong>{template.name}</strong>
                <small>{template.species}</small>
              </div>
              <button
                className="control-panel__small-button"
                onClick={() => installTemplate(template.id)}
                type="button"
              >
                <Plus aria-hidden="true" size={15} strokeWidth={2.2} />
                安装
              </button>
            </article>
          ))}
        </div>
      </article>

      <article className="control-panel__section marketplace-entry-builder">
        <div className="control-panel__section-title control-panel__section-title--split">
          <span>
            <Plus aria-hidden="true" size={18} strokeWidth={2.2} />
            <h2>自建市场条目</h2>
          </span>
          <small>{customMarketplaceEntries.length} 个自定义条目</small>
        </div>

        <form className="marketplace-entry-form" onSubmit={saveMarketplaceEntry}>
          <label className="settings-field">
            <span>名称</span>
            <input
              onChange={(event) => updateEntryDraft("title", event.target.value)}
              placeholder="例如：雨天陪伴系列"
              value={entryDraft.title}
            />
          </label>

          <label className="settings-field">
            <span>作者</span>
            <input
              onChange={(event) => updateEntryDraft("author", event.target.value)}
              placeholder="例如：gao15"
              value={entryDraft.author}
            />
          </label>

          <label className="settings-field">
            <span>版本号</span>
            <input
              onChange={(event) => updateEntryDraft("version", event.target.value)}
              placeholder="1.0.0"
              value={entryDraft.version}
            />
          </label>

          <label className="settings-field">
            <span>标签</span>
            <input
              onChange={(event) => updateEntryDraft("tags", event.target.value)}
              placeholder="治愈, 小猫, 夜晚"
              value={entryDraft.tags}
            />
          </label>

          <label className="settings-field settings-field--full">
            <span>简介</span>
            <textarea
              onChange={(event) => updateEntryDraft("description", event.target.value)}
              placeholder="写一句这个宠物包的气质或用途"
              value={entryDraft.description}
            />
          </label>

          <div className="marketplace-entry-assets settings-field--full">
            <div className="marketplace-cover-picker">
              <div className="marketplace-cover-preview">
                {entryDraft.coverImageDataUrl ? (
                  <img alt="市场条目封面" src={entryDraft.coverImageDataUrl} />
                ) : (
                  <span>封面</span>
                )}
              </div>
              <button
                className="control-panel__small-button"
                onClick={() => entryCoverInputRef.current?.click()}
                type="button"
              >
                <Upload aria-hidden="true" size={15} strokeWidth={2.2} />
                上传封面
              </button>
              <input
                ref={entryCoverInputRef}
                accept="image/*"
                onChange={pickEntryCover}
                type="file"
              />
            </div>

            <div className="marketplace-bundle-picker">
              <strong>{entryDraft.bundleFileName ?? "未绑定宠物包"}</strong>
              <small>绑定后，这个市场条目就能一键安装。</small>
              <button
                className="control-panel__small-button"
                onClick={() => entryBundleInputRef.current?.click()}
                type="button"
              >
                <PackageOpen aria-hidden="true" size={15} strokeWidth={2.2} />
                绑定 JSON
              </button>
              <input
                ref={entryBundleInputRef}
                accept="application/json,.json"
                onChange={bindEntryBundle}
                type="file"
              />
            </div>
          </div>

          <div className="settings-actions settings-actions--end settings-field--full">
            <button className="control-panel__primary-button" type="submit">
              <CheckCircle2 aria-hidden="true" size={16} strokeWidth={2.3} />
              保存到市场
            </button>
          </div>
        </form>

        {customMarketplaceEntries.length > 0 ? (
          <div className="marketplace-entry-grid">
            {customMarketplaceEntries.map((entry) => (
              <article className="marketplace-user-card" key={entry.id}>
                <div className="marketplace-user-card__cover">
                  {entry.coverImageDataUrl ? (
                    <img alt={`${entry.title} 封面`} src={entry.coverImageDataUrl} />
                  ) : (
                    <span>{entry.title.slice(0, 2)}</span>
                  )}
                </div>
                <div className="marketplace-user-card__body">
                  <span>{entry.author} · v{entry.version}</span>
                  <strong>{entry.title}</strong>
                  <p>{entry.description || "这个条目还没有简介。"}</p>
                  <div className="marketplace-user-card__tags">
                    {entry.tags.length > 0 ? (
                      entry.tags.map((tag) => <small key={tag}>{tag}</small>)
                    ) : (
                      <small>未分类</small>
                    )}
                  </div>
                </div>
                <div className="marketplace-user-card__actions">
                  <button
                    className="control-panel__small-button"
                    disabled={!entry.bundleJson && !entry.coverImageDataUrl}
                    onClick={() => void installMarketplaceEntry(entry)}
                    type="button"
                  >
                    <PackageOpen aria-hidden="true" size={15} strokeWidth={2.2} />
                    {entry.bundleJson ? "安装" : "用封面创建"}
                  </button>
                  <button
                    className="control-panel__danger-button"
                    onClick={() => removeMarketplaceEntry(entry)}
                    type="button"
                  >
                    <Trash2 aria-hidden="true" size={15} strokeWidth={2.2} />
                    删除
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : null}
      </article>

      <section className="marketplace-grid">
        <article className="control-panel__section marketplace-install">
          <div className="control-panel__section-title">
            <PackageOpen aria-hidden="true" size={18} strokeWidth={2.2} />
            <h2>安装本地宠物包</h2>
          </div>
          <p>支持从宠物包页面导出的 JSON 文件，会自动生成新宠物和新系列。</p>
          <button
            className="control-panel__primary-button"
            disabled={isImporting}
            onClick={() => fileInputRef.current?.click()}
            type="button"
          >
            <Upload aria-hidden="true" size={16} strokeWidth={2.3} />
            {isImporting ? "安装中" : "选择文件安装"}
          </button>
          <input
            ref={fileInputRef}
            accept="application/json,.json"
            onChange={importPetPack}
            type="file"
          />
        </article>

        <article className="control-panel__section marketplace-installed">
          <div className="control-panel__section-title control-panel__section-title--split">
            <span>
              <FolderOpen aria-hidden="true" size={18} strokeWidth={2.2} />
              <h2>已安装图鉴</h2>
            </span>
            <button className="control-panel__small-button" onClick={onOpenLibrary} type="button">
              打开宠物包
            </button>
          </div>

          <div className="marketplace-series-list">
            {installedSeries.map(({ series, pets }) => (
              <div className="marketplace-series-item" key={series.id}>
                <div>
                  <strong>{series.name}</strong>
                  <small>{pets.length} 只宠物</small>
                </div>
                <div className="marketplace-series-item__pets">
                  {pets.length > 0 ? (
                    pets.map((pet) => (
                      <button
                        className={
                          pet.id === activePetId
                            ? "marketplace-pet-chip is-active"
                            : "marketplace-pet-chip"
                        }
                        key={pet.id}
                        onClick={() => selectPet(pet.id)}
                        type="button"
                      >
                        {pet.name}
                      </button>
                    ))
                  ) : (
                    <span>暂无宠物</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>

      <article className="control-panel__section marketplace-note">
        <CheckCircle2 aria-hidden="true" size={18} strokeWidth={2.2} />
        <div>
          <strong>市场基础能力已就位</strong>
          <p>当前先做本地可用版本，后续可以接入远程宠物包列表、评分、预览图和一键更新。</p>
        </div>
      </article>
    </section>
  );
};
