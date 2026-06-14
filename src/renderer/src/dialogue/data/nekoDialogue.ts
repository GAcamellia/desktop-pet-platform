import { PetRenderState } from "../../pet/types";
import type { DialogueCatalog } from "../types";

export const nekoDialogue: DialogueCatalog = {
  petId: "neko",
  lines: {
    [PetRenderState.Idle]: [
      {
        id: "neko-idle-ready",
        text: "我在这里陪你。",
        state: PetRenderState.Idle,
        weight: 3
      },
      {
        id: "neko-idle-cozy",
        text: "今天也慢慢来吧。",
        state: PetRenderState.Idle,
        weight: 2
      }
    ],
    [PetRenderState.Walk]: [
      {
        id: "neko-walk-patrol",
        text: "小小巡逻中。",
        state: PetRenderState.Walk,
        weight: 2
      },
      {
        id: "neko-walk-look",
        text: "这个角落也不错。",
        state: PetRenderState.Walk,
        weight: 1
      }
    ],
    [PetRenderState.Sleep]: [
      {
        id: "neko-sleep-soft",
        text: "呼噜呼噜...",
        state: PetRenderState.Sleep,
        weight: 3
      },
      {
        id: "neko-sleep-later",
        text: "有点心再叫我。",
        state: PetRenderState.Sleep,
        weight: 1
      }
    ],
    [PetRenderState.Dragged]: [
      {
        id: "neko-dragged-whee",
        text: "哇，搬家啦。",
        state: PetRenderState.Dragged,
        weight: 2
      },
      {
        id: "neko-dragged-spot",
        text: "新位置确认。",
        state: PetRenderState.Dragged,
        weight: 2
      }
    ]
  }
};
