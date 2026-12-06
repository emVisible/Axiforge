import type { Instruction, ItemSoundEvent } from "@axiforge/core";

import { Input, Select } from "@/shared/components/ui";

type ItemInstruction = Extract<Instruction, { op: "item" }>;

const EVENTS: { value: ItemSoundEvent; label: string }[] = [
  { value: "pickup", label: "拾取" },
  { value: "use", label: "使用" },
  { value: "inspect", label: "查看" },
  { value: "drop", label: "放下" },
];

export default function ItemInstructionFields({
  value,
  onChange,
}: {
  value: ItemInstruction;
  onChange: (next: ItemInstruction) => void;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-[10rem_minmax(0,1fr)]">
      <Select
        label="物品事件"
        value={value.action}
        onChange={(e) =>
          onChange({ ...value, action: e.target.value as ItemSoundEvent })
        }
      >
        {EVENTS.map((event) => (
          <option key={event.value} value={event.value}>
            {event.label}
          </option>
        ))}
      </Select>
      <Input
        label="道具名或 id"
        value={value.item}
        onChange={(e) => onChange({ ...value, item: e.target.value })}
        placeholder="工程里已引用的道具"
      />
    </div>
  );
}
