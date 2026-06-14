import { getDefaultPet } from "../registry";
import {
  PetVisualFamily,
  type PetCustomState,
  type PetImageAsset,
  type PetManifest,
  type PetPalette,
  type PetSize,
  type PetStateImageAssets
} from "../types";
import { getPetCreatorTemplate, petCreatorTemplates } from "./petCreatorTemplates";

export const defaultSeriesId = "default";

export type PetCreatorDraft = {
  id?: string;
  name: string;
  species: string;
  seriesId: string;
  visualFamily: PetVisualFamily;
  palette: Pick<
    PetPalette,
    "furPrimary" | "furSecondary" | "furAccent" | "furLight" | "eye"
  >;
  size?: PetSize;
  imageAsset?: PetImageAsset;
  stateImageAssets?: PetStateImageAssets;
  customStates?: PetCustomState[];
};

const createCustomPetId = (): string =>
  `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const clonePetForCustomUse = (basePet: PetManifest, id: string): PetManifest => ({
  ...basePet,
  id,
  size: { ...basePet.size },
  palette: { ...basePet.palette },
  layers: basePet.layers.map((layer) => ({
    ...layer,
    id: `${id}-${layer.slot}`
  })),
  frames: { ...basePet.frames },
  animations: { ...basePet.animations },
  imageAsset: undefined,
  stateImageAssets: undefined,
  customStates: undefined
});

const cloneImageAsset = (imageAsset: PetImageAsset): PetImageAsset => ({ ...imageAsset });

const cloneCustomStates = (customStates?: PetCustomState[]): PetCustomState[] | undefined =>
  customStates?.map((state) => ({ ...state }));

const cloneStateImageAssets = (
  stateImageAssets?: PetStateImageAssets
): PetStateImageAssets | undefined => {
  if (!stateImageAssets) {
    return undefined;
  }

  const clonedAssets = Object.fromEntries(
    Object.entries(stateImageAssets)
      .filter(([, imageAsset]) => Boolean(imageAsset))
      .map(([state, imageAsset]) => [state, cloneImageAsset(imageAsset as PetImageAsset)])
  ) as PetStateImageAssets;

  return Object.keys(clonedAssets).length > 0 ? clonedAssets : undefined;
};

const clampNumber = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export const createImagePetSize = (imageAsset: PetImageAsset): PetSize | undefined => {
  if (!imageAsset.widthPx || !imageAsset.heightPx) {
    return undefined;
  }

  const ratio = imageAsset.widthPx / imageAsset.heightPx;
  if (!Number.isFinite(ratio) || ratio <= 0) {
    return undefined;
  }

  return {
    widthViewportRatio: Math.round(clampNumber(86 * ratio, 32, 90)),
    maxWidthPx: Math.round(clampNumber(260 * ratio, 90, 360)),
    aspectRatio: `${imageAsset.widthPx} / ${imageAsset.heightPx}`
  };
};

export const createDraftFromTemplate = (templateId: PetVisualFamily): PetCreatorDraft => {
  const template = getPetCreatorTemplate(templateId);

  return {
    name: template.name,
    species: template.species,
    seriesId: defaultSeriesId,
    visualFamily: template.id,
    palette: { ...template.palette }
  };
};

export const createDefaultPetDraft = (): PetCreatorDraft =>
  createDraftFromTemplate(petCreatorTemplates[0].id);

export const createDraftFromPet = (pet: PetManifest): PetCreatorDraft => ({
  id: pet.id,
  name: pet.name,
  species: pet.species,
  seriesId: pet.seriesId,
  visualFamily: pet.visualFamily,
  palette: {
    furPrimary: pet.palette.furPrimary,
    furSecondary: pet.palette.furSecondary,
    furAccent: pet.palette.furAccent,
    furLight: pet.palette.furLight,
    eye: pet.palette.eye
  },
  imageAsset: pet.imageAsset ? cloneImageAsset(pet.imageAsset) : undefined,
  stateImageAssets: cloneStateImageAssets(pet.stateImageAssets),
  customStates: cloneCustomStates(pet.customStates),
  size: { ...pet.size }
});

export const createImagePetDraft = (imageAsset: PetImageAsset): PetCreatorDraft => ({
  name: imageAsset.fileName.replace(/\.[^.]+$/, "") || "Image Pet",
  species: "image",
  seriesId: defaultSeriesId,
  visualFamily: PetVisualFamily.Image,
  palette: createDefaultPetDraft().palette,
  size: createImagePetSize(imageAsset),
  imageAsset,
  stateImageAssets: undefined
});

export const createPreviewPet = (draft: PetCreatorDraft): PetManifest => {
  const previewPet = clonePetForCustomUse(getDefaultPet(), "preview-pet");

  return {
    ...previewPet,
    name: draft.name.trim() || "Preview Pet",
    species: draft.species.trim() || "pet",
    seriesId: draft.seriesId,
    visualFamily: draft.visualFamily,
    size: draft.size ? { ...draft.size } : previewPet.size,
    palette: {
      ...previewPet.palette,
      ...draft.palette
    },
    imageAsset: draft.imageAsset,
    stateImageAssets: cloneStateImageAssets(draft.stateImageAssets),
    customStates: cloneCustomStates(draft.customStates)
  };
};

export const createCustomPet = (
  draft: PetCreatorDraft,
  existingId?: string,
  seriesId = draft.seriesId
): PetManifest => {
  const id = existingId ?? draft.id ?? createCustomPetId();
  const customPet = clonePetForCustomUse(getDefaultPet(), id);

  return {
    ...customPet,
    name: draft.name.trim() || "Custom Pet",
    species: draft.species.trim() || "pet",
    seriesId,
    visualFamily: draft.visualFamily,
    size: draft.size ? { ...draft.size } : customPet.size,
    palette: {
      ...customPet.palette,
      ...draft.palette
    },
    imageAsset: draft.imageAsset,
    stateImageAssets: cloneStateImageAssets(draft.stateImageAssets),
    customStates: cloneCustomStates(draft.customStates)
  };
};
