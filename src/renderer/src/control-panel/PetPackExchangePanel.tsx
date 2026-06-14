import type { ChangeEvent, ReactElement } from "react";
import { useMemo, useRef, useState } from "react";
import { Download, PackageOpen, Upload } from "lucide-react";
import {
  createPetPackBundle,
  downloadPetPackBundle,
  importPetPackBundle,
  parsePetPackBundle
} from "../pet/packs/petPackBundle";
import { downloadPetPackShareCard } from "../pet/packs/petPackShareCard";
import { getDefaultPet } from "../pet/registry";
import { usePetStore } from "../store/petStore";

const readTextFile = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
        return;
      }

      reject(new Error("无法读取这个文件。"));
    };
    reader.onerror = () => reject(reader.error ?? new Error("无法读取这个文件。"));
    reader.readAsText(file, "utf-8");
  });

export const PetPackExchangePanel = (): ReactElement => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const activePetId = usePetStore((store) => store.activePetId);
  const activeSeriesId = usePetStore((store) => store.activeSeriesId);
  const petRevision = usePetStore((store) => store.revision);
  const [status, setStatus] = useState("可导出当前宠物或当前系列，导入时会自动生成新宠物避免覆盖。");
  const [isImporting, setIsImporting] = useState(false);
  const [isExportingImage, setIsExportingImage] = useState(false);

  const activePet = useMemo(
    () => usePetStore.getState().getPetById(activePetId) ?? getDefaultPet(),
    [activePetId, petRevision]
  );
  const activeSeries = useMemo(
    () =>
      usePetStore
        .getState()
        .getAllSeries()
        .find((series) => series.id === activeSeriesId),
    [activeSeriesId, petRevision]
  );
  const activeSeriesPetCount = useMemo(
    () => usePetStore.getState().getPetsBySeries(activeSeriesId).length,
    [activeSeriesId, petRevision]
  );

  const exportPetPack = (scope: "pet" | "series") => {
    const targetId = scope === "pet" ? activePet.id : activeSeriesId;
    const bundle = createPetPackBundle(scope, targetId);
    if (!bundle) {
      setStatus("导出失败：当前没有可导出的宠物。");
      return;
    }

    downloadPetPackBundle(bundle);
    setStatus(
      scope === "pet"
        ? `已导出「${activePet.name}」宠物包。`
        : `已导出「${activeSeries?.name ?? "当前系列"}」系列，共 ${bundle.pets.length} 只宠物。`
    );
  };

  const exportShareCard = async (scope: "pet" | "series") => {
    const targetId = scope === "pet" ? activePet.id : activeSeriesId;
    const bundle = createPetPackBundle(scope, targetId);
    if (!bundle) {
      setStatus("图片导出失败：当前没有可展示的宠物。");
      return;
    }

    setIsExportingImage(true);
    setStatus("正在生成可爱分享图...");

    try {
      await downloadPetPackShareCard(bundle);
      setStatus(scope === "pet" ? `已导出「${activePet.name}」分享图。` : "已导出当前系列分享图。");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "图片导出失败。");
    } finally {
      setIsExportingImage(false);
    }
  };

  const importPetPack = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setIsImporting(true);
    setStatus("正在导入宠物包...");

    try {
      const bundle = parsePetPackBundle(await readTextFile(file));
      const result = importPetPackBundle(bundle);
      setStatus(
        `导入完成：新增 ${result.petCount} 只宠物、${result.seriesCount} 个系列。${result.petNames.join("、")}`
      );
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "导入失败：无法识别这个宠物包。");
    } finally {
      setIsImporting(false);
      event.target.value = "";
    }
  };

  return (
    <article className="control-panel__section control-panel__section--full pet-pack-exchange">
      <div className="control-panel__section-title control-panel__section-title--split">
        <span>
          <PackageOpen aria-hidden="true" size={18} strokeWidth={2.2} />
          <h2>宠物包导入导出</h2>
        </span>
        <small>{status}</small>
      </div>

      <div className="pet-pack-exchange__actions">
        <button
          className="control-panel__small-button"
          onClick={() => exportPetPack("pet")}
          type="button"
        >
          <Download aria-hidden="true" size={15} strokeWidth={2.2} />
          导出当前宠物
        </button>

        <button
          className="control-panel__small-button"
          disabled={activeSeriesPetCount === 0}
          onClick={() => exportPetPack("series")}
          type="button"
        >
          <Download aria-hidden="true" size={15} strokeWidth={2.2} />
          导出当前系列
        </button>

        <button
          className="control-panel__small-button"
          disabled={isExportingImage}
          onClick={() => void exportShareCard("pet")}
          type="button"
        >
          <Download aria-hidden="true" size={15} strokeWidth={2.2} />
          导出宠物图片
        </button>

        <button
          className="control-panel__small-button"
          disabled={activeSeriesPetCount === 0 || isExportingImage}
          onClick={() => void exportShareCard("series")}
          type="button"
        >
          <Download aria-hidden="true" size={15} strokeWidth={2.2} />
          导出系列图片
        </button>

        <button
          className="control-panel__primary-button"
          disabled={isImporting}
          onClick={() => fileInputRef.current?.click()}
          type="button"
        >
          <Upload aria-hidden="true" size={16} strokeWidth={2.3} />
          {isImporting ? "导入中" : "导入宠物包"}
        </button>
        <input
          ref={fileInputRef}
          accept="application/json,.json"
          onChange={importPetPack}
          type="file"
        />
      </div>

      <dl className="pet-pack-exchange__summary">
        <div>
          <dt>当前宠物</dt>
          <dd>{activePet.name}</dd>
        </div>
        <div>
          <dt>当前系列</dt>
          <dd>{activeSeries?.name ?? "默认系列"}</dd>
        </div>
        <div>
          <dt>系列宠物数</dt>
          <dd>{activeSeriesPetCount}</dd>
        </div>
        <div>
          <dt>附带内容</dt>
          <dd>状态图、对话、性格</dd>
        </div>
      </dl>
    </article>
  );
};
