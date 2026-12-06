export const ITEM_SOUND_EVENT_KEYS = ["pickup", "use", "inspect", "drop"] as const;

export type ItemSoundEvent = (typeof ITEM_SOUND_EVENT_KEYS)[number];

/** 物品事件 → 音频 ref；null/缺失表示该事件不发声。 */
export type ItemSoundBindings = Partial<Record<ItemSoundEvent, string | null>>;

/** 剧本里显式触发的物品事件；音效默认取该道具对应事件的绑定。 */
export interface ItemInstruction {
  op: "item";
  action: ItemSoundEvent;
  /** 道具 id 或显示名；运行时按 id 优先、名字兜底解析 */
  item: string;
}
