import { getPetStateOptions } from "../stateOptions";
import { PetVisualFamily, type PetImageAsset, type PetManifest, type PetStateId } from "../types";
import type { PetPackBundle } from "./petPackBundle";

type CardPalette = {
  bg: string;
  panel: string;
  ink: string;
  muted: string;
  accent: string;
  accentSoft: string;
  line: string;
};

const cardPalette: CardPalette = {
  bg: "#f4fbf7",
  panel: "#fffdf8",
  ink: "#2f3734",
  muted: "#75837c",
  accent: "#6fa887",
  accentSoft: "#e8f7ef",
  line: "#dfece4"
};

const createSafeFileName = (name: string, suffix: string): string => {
  const safeName = (name.trim() || "desktop-pet").replace(/[\\/:*?"<>|]+/g, "-");
  return `${safeName}-${suffix}.png`;
};

const drawRoundRect = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) => {
  const safeRadius = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + safeRadius, y);
  context.arcTo(x + width, y, x + width, y + height, safeRadius);
  context.arcTo(x + width, y + height, x, y + height, safeRadius);
  context.arcTo(x, y + height, x, y, safeRadius);
  context.arcTo(x, y, x + width, y, safeRadius);
  context.closePath();
};

const fillRoundRect = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  fillStyle: string
) => {
  drawRoundRect(context, x, y, width, height, radius);
  context.fillStyle = fillStyle;
  context.fill();
};

const strokeRoundRect = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
  strokeStyle: string,
  lineWidth = 2
) => {
  drawRoundRect(context, x, y, width, height, radius);
  context.strokeStyle = strokeStyle;
  context.lineWidth = lineWidth;
  context.stroke();
};

const drawText = (
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  color = cardPalette.ink,
  weight = 800,
  align: CanvasTextAlign = "left"
) => {
  context.fillStyle = color;
  context.textAlign = align;
  context.textBaseline = "alphabetic";
  context.font = `${weight} ${size}px "Microsoft YaHei", "Segoe UI", sans-serif`;
  context.fillText(text, x, y);
};

const drawWrappedText = (
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  size: number,
  color = cardPalette.muted
) => {
  context.fillStyle = color;
  context.font = `700 ${size}px "Microsoft YaHei", "Segoe UI", sans-serif`;
  const characters = [...text];
  let line = "";
  let currentY = y;

  characters.forEach((character) => {
    const nextLine = `${line}${character}`;
    if (context.measureText(nextLine).width > maxWidth && line) {
      context.fillText(line, x, currentY);
      line = character;
      currentY += lineHeight;
      return;
    }

    line = nextLine;
  });

  if (line) {
    context.fillText(line, x, currentY);
  }
};

const loadImage = (dataUrl: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("图片加载失败"));
    image.src = dataUrl;
  });

const getPetImageAsset = (pet: PetManifest, state?: PetStateId): PetImageAsset | undefined =>
  (state ? pet.stateImageAssets?.[state] : undefined) ??
  pet.stateImageAssets?.[pet.defaultState] ??
  pet.imageAsset ??
  Object.values(pet.stateImageAssets ?? {})[0];

const drawContainedImage = (
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number
) => {
  const imageRatio = image.naturalWidth / image.naturalHeight;
  const targetRatio = width / height;
  const drawWidth = imageRatio > targetRatio ? width : height * imageRatio;
  const drawHeight = imageRatio > targetRatio ? width / imageRatio : height;
  context.drawImage(
    image,
    x + (width - drawWidth) / 2,
    y + (height - drawHeight) / 2,
    drawWidth,
    drawHeight
  );
};

const drawEar = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  rotate: number,
  fill: string,
  line: string
) => {
  context.save();
  context.translate(x, y);
  context.rotate(rotate);
  context.beginPath();
  context.moveTo(0, -size * 0.72);
  context.lineTo(size * 0.58, size * 0.48);
  context.lineTo(-size * 0.58, size * 0.48);
  context.closePath();
  context.fillStyle = fill;
  context.fill();
  context.strokeStyle = line;
  context.lineWidth = Math.max(3, size * 0.07);
  context.stroke();
  context.restore();
};

const drawCuteMascot = (
  context: CanvasRenderingContext2D,
  pet: PetManifest,
  x: number,
  y: number,
  size: number
) => {
  const centerX = x + size / 2;
  const centerY = y + size / 2 + size * 0.04;
  const primary = pet.palette.furPrimary;
  const accent = pet.palette.furAccent;
  const light = pet.palette.furLight;
  const line = pet.palette.line;
  const eye = pet.palette.eye;

  context.save();
  context.shadowColor = "rgb(47 55 52 / 0.16)";
  context.shadowBlur = size * 0.08;
  context.shadowOffsetY = size * 0.06;

  if (pet.visualFamily === PetVisualFamily.Rabbit) {
    fillRoundRect(context, centerX - size * 0.24, y + size * 0.02, size * 0.16, size * 0.42, size * 0.08, primary);
    fillRoundRect(context, centerX + size * 0.08, y + size * 0.02, size * 0.16, size * 0.42, size * 0.08, primary);
  } else if (pet.visualFamily === PetVisualFamily.Cat || pet.visualFamily === PetVisualFamily.Dog) {
    drawEar(context, centerX - size * 0.23, y + size * 0.22, size * 0.2, -0.22, accent, line);
    drawEar(context, centerX + size * 0.23, y + size * 0.22, size * 0.2, 0.22, accent, line);
  } else if (pet.visualFamily === PetVisualFamily.Bear) {
    context.beginPath();
    context.arc(centerX - size * 0.23, y + size * 0.26, size * 0.12, 0, Math.PI * 2);
    context.arc(centerX + size * 0.23, y + size * 0.26, size * 0.12, 0, Math.PI * 2);
    context.fillStyle = accent;
    context.fill();
  }

  context.beginPath();
  context.ellipse(centerX, centerY, size * 0.36, size * 0.38, 0, 0, Math.PI * 2);
  context.fillStyle = pet.visualFamily === PetVisualFamily.Penguin ? pet.palette.furSecondary : primary;
  context.fill();
  context.strokeStyle = line;
  context.lineWidth = Math.max(4, size * 0.025);
  context.stroke();

  if (pet.visualFamily === PetVisualFamily.Penguin) {
    context.beginPath();
    context.ellipse(centerX, centerY + size * 0.06, size * 0.24, size * 0.28, 0, 0, Math.PI * 2);
    context.fillStyle = light;
    context.fill();
  } else {
    context.beginPath();
    context.ellipse(centerX, centerY + size * 0.12, size * 0.22, size * 0.16, 0, 0, Math.PI * 2);
    context.fillStyle = light;
    context.fill();
  }

  context.shadowColor = "transparent";
  context.beginPath();
  context.arc(centerX - size * 0.13, centerY - size * 0.02, size * 0.035, 0, Math.PI * 2);
  context.arc(centerX + size * 0.13, centerY - size * 0.02, size * 0.035, 0, Math.PI * 2);
  context.fillStyle = eye;
  context.fill();

  context.beginPath();
  context.arc(centerX, centerY + size * 0.07, size * 0.025, 0, Math.PI * 2);
  context.fillStyle = accent;
  context.fill();

  context.beginPath();
  context.arc(centerX - size * 0.045, centerY + size * 0.1, size * 0.05, 0.1, Math.PI - 0.1);
  context.arc(centerX + size * 0.045, centerY + size * 0.1, size * 0.05, 0.1, Math.PI - 0.1);
  context.strokeStyle = line;
  context.lineWidth = Math.max(2, size * 0.012);
  context.stroke();
  context.restore();
};

const drawPetPortrait = async (
  context: CanvasRenderingContext2D,
  pet: PetManifest,
  x: number,
  y: number,
  size: number,
  state?: PetStateId
) => {
  const imageAsset = getPetImageAsset(pet, state);
  if (imageAsset) {
    try {
      const image = await loadImage(imageAsset.dataUrl);
      drawContainedImage(context, image, x, y, size, size);
      return;
    } catch {
      // Falls back to a generated mascot when the embedded image cannot load.
    }
  }

  drawCuteMascot(context, pet, x, y, size);
};

const drawTag = (
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  width: number
) => {
  fillRoundRect(context, x, y, width, 44, 22, cardPalette.accentSoft);
  drawText(context, text, x + width / 2, y + 29, 18, cardPalette.accent, 900, "center");
};

const drawBackground = (context: CanvasRenderingContext2D, width: number, height: number) => {
  const gradient = context.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#f4fbf7");
  gradient.addColorStop(0.52, "#fffdf8");
  gradient.addColorStop(1, "#f8f7ff");
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);

  context.fillStyle = "rgb(111 168 135 / 0.12)";
  context.beginPath();
  context.arc(width * 0.88, height * 0.11, 180, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "rgb(231 160 154 / 0.13)";
  context.beginPath();
  context.arc(width * 0.12, height * 0.9, 210, 0, Math.PI * 2);
  context.fill();
};

const drawPetCard = async (
  context: CanvasRenderingContext2D,
  pet: PetManifest,
  x: number,
  y: number,
  width: number,
  height: number,
  compact = false
) => {
  fillRoundRect(context, x, y, width, height, 32, "rgb(255 255 255 / 0.88)");
  strokeRoundRect(context, x, y, width, height, 32, cardPalette.line, 2);
  await drawPetPortrait(context, pet, x + 26, y + 30, compact ? 148 : 240);
  drawText(context, pet.name, x + (compact ? 196 : 300), y + 76, compact ? 28 : 38, cardPalette.ink, 900);
  drawText(context, pet.species, x + (compact ? 196 : 300), y + 112, compact ? 18 : 22, cardPalette.muted, 800);
  drawTag(context, `${getPetStateOptions(pet).length} 个状态`, x + (compact ? 196 : 300), y + (compact ? 138 : 150), compact ? 116 : 140);
};

const stateGalleryColumns = 5;
const stateThumbnailSize = 138;
const stateThumbnailGap = 22;

const getPetStateGalleryHeight = (pet: PetManifest): number => {
  const rowCount = Math.ceil(getPetStateOptions(pet).length / stateGalleryColumns);
  return 106 + rowCount * 188;
};

const getSeriesGalleryHeight = (bundle: PetPackBundle): number =>
  390 + bundle.pets.reduce((height, pet) => height + getPetStateGalleryHeight(pet) + 24, 0) + 160;

const drawStateThumbnail = async (
  context: CanvasRenderingContext2D,
  pet: PetManifest,
  state: ReturnType<typeof getPetStateOptions>[number],
  x: number,
  y: number
) => {
  fillRoundRect(context, x, y, stateThumbnailSize, stateThumbnailSize + 38, 24, "#ffffff");
  strokeRoundRect(context, x, y, stateThumbnailSize, stateThumbnailSize + 38, 24, cardPalette.line, 2);
  fillRoundRect(context, x + 14, y + 14, stateThumbnailSize - 28, stateThumbnailSize - 18, 18, "#f8fbfa");
  await drawPetPortrait(context, pet, x + 18, y + 18, stateThumbnailSize - 36, state.id);
  drawText(
    context,
    state.label,
    x + stateThumbnailSize / 2,
    y + stateThumbnailSize + 26,
    17,
    cardPalette.ink,
    900,
    "center"
  );
};

const drawPetStateGallery = async (
  context: CanvasRenderingContext2D,
  pet: PetManifest,
  x: number,
  y: number,
  width: number
): Promise<number> => {
  const states = getPetStateOptions(pet);
  const height = getPetStateGalleryHeight(pet);
  fillRoundRect(context, x, y, width, height, 32, "rgb(255 255 255 / 0.86)");
  strokeRoundRect(context, x, y, width, height, 32, cardPalette.line, 2);
  drawText(context, pet.name, x + 34, y + 54, 34, cardPalette.ink, 900);
  drawText(context, `${pet.species} / ${states.length} 个状态`, x + 34, y + 88, 20, cardPalette.muted, 800);

  for (let index = 0; index < states.length; index += 1) {
    const column = index % stateGalleryColumns;
    const row = Math.floor(index / stateGalleryColumns);
    const thumbnailX = x + 34 + column * (stateThumbnailSize + stateThumbnailGap);
    const thumbnailY = y + 112 + row * 188;
    await drawStateThumbnail(context, pet, states[index], thumbnailX, thumbnailY);
  }

  return height;
};

const downloadCanvas = async (canvas: HTMLCanvasElement, fileName: string): Promise<void> => {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) {
    throw new Error("导出图片失败。");
  }

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
};

export const downloadPetPackShareCard = async (bundle: PetPackBundle): Promise<void> => {
  const width = 1200;
  const isSeries = bundle.scope === "series";
  const height = isSeries ? Math.max(1320, getSeriesGalleryHeight(bundle)) : 1320;
  const canvas = document.createElement("canvas");
  const scale = 2;
  canvas.width = width * scale;
  canvas.height = height * scale;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("当前环境无法生成图片。");
  }

  context.scale(scale, scale);
  drawBackground(context, width, height);
  fillRoundRect(context, 70, 70, width - 140, height - 140, 46, "rgb(255 255 255 / 0.74)");
  strokeRoundRect(context, 70, 70, width - 140, height - 140, 46, "rgb(223 236 228 / 0.9)", 2);

  drawText(context, isSeries ? "桌面萌宠系列" : "桌面萌宠名片", 120, 155, 32, cardPalette.accent, 900);
  const title = isSeries ? bundle.series[0]?.name ?? "可爱系列" : bundle.pets[0]?.name ?? "可爱宠物";
  drawText(context, title, 120, 228, 68, cardPalette.ink, 900);
  drawWrappedText(
    context,
    isSeries
      ? `这里住着 ${bundle.pets.length} 只小伙伴，下方展示每只宠物的全部状态图。`
      : "这是一张可爱的宠物分享图，JSON 宠物包可以继续用于导入。",
    122,
    286,
    850,
    32,
    24
  );

  if (isSeries) {
    let galleryY = 380;
    for (const pet of bundle.pets) {
      const galleryHeight = await drawPetStateGallery(context, pet, 122, galleryY, 956);
      galleryY += galleryHeight + 24;
    }
  } else {
    const pet = bundle.pets[0];
    await drawPetPortrait(context, pet, 310, 380, 580);
    drawTag(context, `${getPetStateOptions(pet).length} 个状态`, 260, 1010, 180);
    drawTag(context, pet.species, 470, 1010, 180);
    drawTag(context, bundle.series[0]?.name ?? "默认系列", 680, 1010, 220);
  }

  drawText(context, "Desktop Pet Platform", width / 2, height - 124, 24, cardPalette.muted, 800, "center");
  drawText(context, "分享图用于展示，JSON 文件用于导入和备份", width / 2, height - 86, 20, cardPalette.muted, 700, "center");

  await downloadCanvas(canvas, createSafeFileName(title, isSeries ? "series-card" : "pet-card"));
};
