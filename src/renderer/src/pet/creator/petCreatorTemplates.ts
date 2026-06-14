import { PetVisualFamily, type PetPalette } from "../types";

type TemplatePalette = Pick<
  PetPalette,
  "furPrimary" | "furSecondary" | "furAccent" | "furLight" | "eye"
>;

export type PetCreatorTemplate = {
  id: PetVisualFamily;
  label: string;
  name: string;
  species: string;
  palette: TemplatePalette;
};

export const petCreatorTemplates: PetCreatorTemplate[] = [
  {
    id: PetVisualFamily.Cat,
    label: "小猫",
    name: "Mochi Remix",
    species: "cat",
    palette: {
      furPrimary: "#f2c16e",
      furSecondary: "#c98047",
      furAccent: "#bf714a",
      furLight: "#fff1cf",
      eye: "#34302c"
    }
  },
  {
    id: PetVisualFamily.Dog,
    label: "小狗",
    name: "Biscuit",
    species: "dog",
    palette: {
      furPrimary: "#d7965f",
      furSecondary: "#8a5638",
      furAccent: "#6f422d",
      furLight: "#ffe0b8",
      eye: "#302620"
    }
  },
  {
    id: PetVisualFamily.Penguin,
    label: "企鹅",
    name: "Pebble",
    species: "penguin",
    palette: {
      furPrimary: "#343b48",
      furSecondary: "#161b22",
      furAccent: "#f2a649",
      furLight: "#f7f4ea",
      eye: "#15191f"
    }
  },
  {
    id: PetVisualFamily.Rabbit,
    label: "兔子",
    name: "Bun",
    species: "rabbit",
    palette: {
      furPrimary: "#f5dfe8",
      furSecondary: "#dba9bd",
      furAccent: "#f0b6c9",
      furLight: "#fff8f8",
      eye: "#3d2d35"
    }
  },
  {
    id: PetVisualFamily.Bear,
    label: "小熊",
    name: "Cocoa",
    species: "bear",
    palette: {
      furPrimary: "#a46a45",
      furSecondary: "#6b3f2b",
      furAccent: "#8a5638",
      furLight: "#f2d0a6",
      eye: "#2b211c"
    }
  }
];

export const getPetCreatorTemplate = (templateId: PetVisualFamily): PetCreatorTemplate =>
  petCreatorTemplates.find((template) => template.id === templateId) ?? petCreatorTemplates[0];
