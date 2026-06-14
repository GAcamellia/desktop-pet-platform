import { dialogueConfig } from "./dialogueConfig";
import type { DialogueLine } from "./types";

const fitBubbleText = (text: string): string => {
  if (text.length <= dialogueConfig.maxCharacters) {
    return text;
  }

  return `${text.slice(0, dialogueConfig.maxCharacters - 1)}...`;
};

export const chooseDialogueLine = (
  lines: DialogueLine[],
  roll = Math.random()
): DialogueLine | undefined => {
  const totalWeight = lines.reduce((total, line) => total + line.weight, 0);
  if (totalWeight <= 0) {
    return undefined;
  }

  const targetWeight = Math.max(0, Math.min(roll, 0.999999)) * totalWeight;
  let cursor = 0;

  for (const line of lines) {
    cursor += line.weight;
    if (targetWeight < cursor) {
      return {
        ...line,
        text: fitBubbleText(line.text)
      };
    }
  }

  return lines[0];
};
