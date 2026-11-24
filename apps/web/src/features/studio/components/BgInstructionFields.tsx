import type { Instruction } from "@axiforge/core";

import { Input, Select } from "@/shared/components/ui";

type BgInstruction = Extract<Instruction, { op: "bg" }>;

const LAYERS: { value: NonNullable<BgInstruction["layer"]>; label: string }[] = [
  { value: "back", label: "背景（默认）" },
  { value: "mid", label: "中景" },
  { value: "front", label: "前景" },
  { value: "cg", label: "事件 CG" },
];

export default function BgInstructionFields({
  value,
  onChange,
}: {
  value: BgInstruction;
  onChange: (next: BgInstruction) => void;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_10rem]">
      <Input
        label="背景（资产 id 或 URL）"
        value={value.image}
        onChange={(e) => onChange({ ...value, image: e.target.value })}
        placeholder="/media/scenes/... 或分层素材"
      />
      <Select
        label="图层"
        value={value.layer ?? "back"}
        onChange={(e) =>
          onChange({
            ...value,
            layer: e.target.value as NonNullable<BgInstruction["layer"]>,
          })
        }
      >
        {LAYERS.map((layer) => (
          <option key={layer.value} value={layer.value}>
            {layer.label}
          </option>
        ))}
      </Select>
    </div>
  );
}