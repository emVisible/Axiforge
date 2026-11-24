import type { Instruction } from "@axiforge/core";

import { Input } from "@/shared/components/ui";

type AudioInstruction = Extract<Instruction, { op: "bgm" | "se" | "ambience" }>;

export default function AudioInstructionFields({
  value,
  onChange,
}: {
  value: AudioInstruction;
  onChange: (next: Instruction) => void;
}) {
  if (value.op === "bgm") {
    return (
      <Input
        label="音乐（资产 id 或 URL，留空停止）"
        value={value.track ?? ""}
        onChange={(e) => onChange({ ...value, track: e.target.value || null })}
        placeholder="group:rain-piano"
      />
    );
  }
  if (value.op === "se") {
    return (
      <Input
        label="音效（资产 id 或 URL）"
        value={value.sound}
        onChange={(e) => onChange({ ...value, sound: e.target.value })}
        placeholder="audio-se:brass-bell"
      />
    );
  }
  return (
    <>
      <Input
        label="环境声（资产 id 或 URL，none 停止）"
        value={value.track ?? ""}
        onChange={(e) => onChange({ ...value, track: e.target.value || null })}
        placeholder="audio-amb:rain"
      />
      <Input
        label="环境音量（0–1，留空按总线）"
        type="number"
        value={value.volume == null ? "" : String(value.volume)}
        onChange={(e) => {
          const raw = e.target.value.trim();
          const parsed = raw === "" ? null : Number.parseFloat(raw);
          onChange({
            ...value,
            volume: parsed == null || Number.isNaN(parsed) ? null : Math.max(0, Math.min(1, parsed)),
          });
        }}
        placeholder="1"
      />
    </>
  );
}
