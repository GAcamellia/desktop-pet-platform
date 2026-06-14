import type { CSSProperties, ReactElement } from "react";
import { motion } from "framer-motion";
import { resolvePetAnimation, resolvePetFrame, resolveVisibleLayers } from "../rendering/resolvePetRender";
import type { PetManifest, PetStateId } from "../types";
import { PetLayerView } from "./PetLayer";

type PetRendererProps = {
  pet: PetManifest;
  state?: PetStateId;
  displayScale?: number;
};

type PetStyle = CSSProperties & Record<`--pet-${string}`, string | number>;

const createPetStyle = (pet: PetManifest, displayScale: number): PetStyle => ({
  "--pet-width": `min(${pet.size.widthViewportRatio}vw, ${Math.round(
    pet.size.maxWidthPx * displayScale
  )}px)`,
  "--pet-aspect-ratio": pet.size.aspectRatio,
  "--pet-fur-primary": pet.palette.furPrimary,
  "--pet-fur-secondary": pet.palette.furSecondary,
  "--pet-fur-accent": pet.palette.furAccent,
  "--pet-fur-light": pet.palette.furLight,
  "--pet-line": pet.palette.line,
  "--pet-eye": pet.palette.eye,
  "--pet-muzzle": pet.palette.muzzle,
  "--pet-shadow": pet.palette.shadow
});

export const PetRenderer = ({
  pet,
  state = pet.defaultState,
  displayScale = 1
}: PetRendererProps): ReactElement => {
  const frame = resolvePetFrame(pet, state);
  const animation = resolvePetAnimation(pet, state);
  const layers = resolveVisibleLayers(pet, state);
  const imageAsset = pet.stateImageAssets?.[state] ?? pet.stateImageAssets?.[frame.state] ?? pet.imageAsset;

  return (
    <motion.div
      animate={{
        y: animation.y,
        rotate: animation.rotate,
        scale: animation.scale
      }}
      aria-label={`${pet.name} ${pet.species}`}
      className={`pet-renderer pet-renderer--${frame.state} pet-renderer--${frame.expression} pet-renderer--family-${pet.visualFamily}`}
      role="img"
      style={createPetStyle(pet, displayScale)}
      transition={{
        duration: animation.durationSeconds,
        ease: "easeInOut",
        repeat: animation.repeat ? Infinity : 0
      }}
    >
      <div className="pet-renderer__canvas">
        {imageAsset ? (
          <img
            alt={`${pet.name} ${pet.species}`}
            className="pet-renderer__image"
            draggable={false}
            src={imageAsset.dataUrl}
          />
        ) : (
          layers.map((layer) => <PetLayerView key={layer.id} layer={layer} />)
        )}
      </div>
    </motion.div>
  );
};
