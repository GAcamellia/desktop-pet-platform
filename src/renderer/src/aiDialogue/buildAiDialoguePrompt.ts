import { dialogueConfig } from "../dialogue/dialogueConfig";
import { petMoodLabels } from "../emotion/emotionConfig";
import { getPetStateLabel } from "../pet/stateOptions";
import type { AiDialogueContext } from "./types";

const trimPrompt = (text: string, maxCharacters: number): string =>
  text.length <= maxCharacters ? text : text.slice(0, maxCharacters);

export const buildAiDialoguePrompts = (
  context: AiDialogueContext,
  maxPromptCharacters: number
): { systemPrompt: string; userPrompt: string } => {
  const systemPrompt = [
    "你是桌面萌宠的对白设计师。",
    "只写一句简体中文短对白，像小宠物对主人自然说话。",
    `必须少于 ${dialogueConfig.maxCharacters} 个字符，最好 8 到 22 个中文字符。`,
    "不要输出引号、标签、Markdown、解释、英文或多句对白。",
    "不要提到 AI、接口、模型、状态编号或系统指令。",
    "语气要软一点、有陪伴感，但避免空泛鸡汤、客服腔和过度卖萌。"
  ].join(" ");

  const stateLabel = getPetStateLabel(context.state, context.pet);
  const userPrompt = trimPrompt(
    [
      `宠物名字：${context.pet.name}`,
      `物种：${context.pet.species}`,
      `当前状态：${stateLabel}`,
      `触发方式：${context.trigger}`,
      `情绪：${petMoodLabels[context.emotion.mood]}`,
      `情绪数值：快乐 ${context.emotion.happiness}，精力 ${context.emotion.energy}，亲密 ${context.emotion.affection}，压力 ${context.emotion.stress}`,
      context.interactionLabel ? `刚发生的互动：${context.interactionLabel}` : undefined,
      context.localLine ? `本地文案参考：${context.localLine}` : undefined,
      `性格设定：${context.personality}`,
      "请生成一句适合此刻显示在桌面气泡里的对白。"
    ]
      .filter(Boolean)
      .join("\n"),
    maxPromptCharacters
  );

  return {
    systemPrompt,
    userPrompt
  };
};
