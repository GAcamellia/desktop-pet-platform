import type { CSSProperties, ReactElement } from "react";
import type { PetLayer } from "../types";

type PetLayerProps = {
  layer: PetLayer;
};

export const PetLayerView = ({ layer }: PetLayerProps): ReactElement => {
  return (
    <div
      aria-hidden="true"
      className={`pet-layer pet-layer--${layer.slot}`}
      style={{ zIndex: layer.zIndex } satisfies CSSProperties}
    />
  );
};
