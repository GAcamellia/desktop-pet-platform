import { dialogueConfig } from "../dialogue/dialogueConfig";

const stripWrappingQuotes = (text: string): string =>
  text.replace(/^["'“”‘’]+/, "").replace(/["'“”‘’]+$/, "");

const stripCommonLabels = (text: string): string =>
  text.replace(/^(?:对白|台词|宠物|回复|气泡|文案)\s*[:：]\s*/i, "");

export const normalizeAiDialogueText = (text: string): string | undefined => {
  const firstLine = stripCommonLabels(
    stripWrappingQuotes(
      text
        .replace(/```[\s\S]*?```/g, "")
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find(Boolean) ?? ""
    ).trim()
  ).trim();

  if (!firstLine) {
    return undefined;
  }

  return firstLine.length <= dialogueConfig.maxCharacters
    ? firstLine
    : `${firstLine.slice(0, dialogueConfig.maxCharacters - 1)}...`;
};
