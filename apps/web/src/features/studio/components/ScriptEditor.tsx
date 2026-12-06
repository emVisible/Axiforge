import { useEffect, useRef } from "react";
import type { Instruction, InstructionOp } from "@axiforge/core";
import {
  OP_LABEL,
  OP_META,
  POSITIONS,
  defaultInstruction,
} from "./instructionOps";
import { Input, Select, Textarea, cn, labelSm } from "@/shared/components/ui";
import ChoiceOptionsEditor from "./ChoiceOptionsEditor";
import BgInstructionFields from "./BgInstructionFields";
import AudioInstructionFields from "./AudioInstructionFields";
import ItemInstructionFields from "./ItemInstructionFields";

interface RoleOption {
  characterRefId: string;
  name: string;
  spriteKeys?: string[];
}
interface NodeOption {
  id: string;
  title: string;
}

interface ScriptEditorProps {
  script: Instruction[];
  roles: RoleOption[];
  nodes: NodeOption[];
  onChange: (next: Instruction[]) => void;
  highlightIndex?: number | null;
}


const TRANSITION_KINDS = ["fade", "dissolve", "wipe", "iris", "cut"];
const CAMERA_ACTIONS = ["zoom", "pan", "shake", "reset"];
const FX_EFFECTS = ["flash", "flash_black", "letterbox", "rain", "snow", "sakura", "none"];

export default function ScriptEditor({
  script,
  roles,
  nodes,
  onChange,
  highlightIndex = null,
}: ScriptEditorProps) {
  const highlightRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (highlightIndex == null || highlightIndex < 0) return;
    highlightRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [highlightIndex]);

  const patch = (index: number, next: Instruction) => {
    onChange(script.map((s, i) => (i === index ? next : s)));
  };
  const add = (op: InstructionOp) => onChange([...script, defaultInstruction(op)]);
  const remove = (index: number) => onChange(script.filter((_, i) => i !== index));
  const move = (index: number, dir: -1 | 1) => {
    const j = index + dir;
    if (j < 0 || j >= script.length) return;
    const next = [...script];
    [next[index], next[j]] = [next[j], next[index]];
    onChange(next);
  };

  const characterField = (
    value: string | null | undefined,
    onSet: (v: string | null) => void,
    { allowNarrator = false }: { allowNarrator?: boolean } = {},
  ) => (
    <Select
      label="角色"
      value={value ?? ""}
      onChange={(e) => onSet(e.target.value || null)}
    >
      {allowNarrator && <option value="">旁白（无角色）</option>}
      {!allowNarrator && <option value="">选择角色…</option>}
      {roles.map((r) => (
        <option key={r.characterRefId} value={r.characterRefId}>
          {r.name}
        </option>
      ))}
    </Select>
  );

  return (
    <div className="space-y-3">
      <p className="text-2xs leading-relaxed text-ink-muted">
        演出脚本按顺序播放。填写后将取代下方「内容」的单句对话（ADR-009）。
      </p>

      {script.length === 0 && (
        <div className="rounded-xl border border-dashed border-border bg-canvas/50 px-3 py-6 text-center text-xs text-ink-muted">
          还没有演出指令，点下方按钮添加
        </div>
      )}

      {script.map((inst, i) => (
        <div
          key={i}
          ref={highlightIndex === i ? highlightRef : undefined}
          className={cn(
            "rounded-xl border border-border bg-surface p-3 shadow-sm",
            highlightIndex === i && "border-brand ring-2 ring-brand/20",
          )}
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="rounded-md bg-brand/10 px-2 py-0.5 text-3xs font-medium text-brand">
              {i + 1}. {OP_LABEL[inst.op] || inst.op}
            </span>
            <div className="flex items-center gap-1 text-ink-muted">
              <button
                type="button"
                onClick={() => move(i, -1)}
                className="px-1 hover:text-ink disabled:opacity-30"
                disabled={i === 0}
                aria-label="上移"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => move(i, 1)}
                className="px-1 hover:text-ink disabled:opacity-30"
                disabled={i === script.length - 1}
                aria-label="下移"
              >
                ↓
              </button>
              <button
                type="button"
                onClick={() => remove(i)}
                className="px-1 text-red-400 hover:text-red-600"
                aria-label="删除"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {inst.op === "say" && (
              <>
                {characterField(
                  inst.characterId,
                  (v) => patch(i, { ...inst, characterId: v }),
                  { allowNarrator: true },
                )}
                <Textarea
                  label="文本"
                  rows={2}
                  value={inst.text}
                  onChange={(e) => patch(i, { ...inst, text: e.target.value })}
                  placeholder="台词… 支持 [ruby:汉字|かんじ] 注音"
                />
              </>
            )}

            {inst.op === "narration" && (
              <Textarea
                label="旁白"
                rows={2}
                value={inst.text}
                onChange={(e) => patch(i, { ...inst, text: e.target.value })}
                placeholder="叙述性文字… 支持 [ruby:汉字|かんじ] 注音"
              />
            )}

            {inst.op === "move" && (
              <>
                {characterField(inst.characterId, (v) =>
                  patch(i, { ...inst, characterId: v || "" }),
                )}
                <Select
                  label="移动到"
                  value={inst.position ?? "center"}
                  onChange={(e) => patch(i, { ...inst, position: e.target.value })}
                >
                  {POSITIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </Select>
                <Input
                  label="时长（毫秒）"
                  type="number"
                  value={String(inst.ms ?? 300)}
                  onChange={(e) =>
                    patch(i, { ...inst, ms: parseInt(e.target.value) || 0 })
                  }
                />
              </>
            )}

            {inst.op === "transition" && (
              <>
                <Select
                  label="转场方式"
                  value={inst.kind}
                  onChange={(e) =>
                    patch(i, { ...inst, kind: e.target.value as typeof inst.kind })
                  }
                >
                  {TRANSITION_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </Select>
                <Input
                  label="时长（毫秒）"
                  type="number"
                  value={String(inst.ms ?? 400)}
                  onChange={(e) =>
                    patch(i, { ...inst, ms: parseInt(e.target.value) || 0 })
                  }
                />
              </>
            )}

            {inst.op === "camera" && (
              <>
                <Select
                  label="镜头动作"
                  value={inst.action}
                  onChange={(e) =>
                    patch(i, { ...inst, action: e.target.value as typeof inst.action })
                  }
                >
                  {CAMERA_ACTIONS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </Select>
                {inst.action === "zoom" && (
                  <Input
                    label="缩放倍数"
                    type="number"
                    value={String(inst.scale ?? 1.2)}
                    onChange={(e) =>
                      patch(i, { ...inst, scale: parseFloat(e.target.value) || 1 })
                    }
                  />
                )}
                {inst.action === "pan" && (
                  <div className="flex gap-2">
                    <Input
                      label="X%"
                      type="number"
                      value={String(inst.x ?? 0)}
                      onChange={(e) =>
                        patch(i, { ...inst, x: parseFloat(e.target.value) || 0 })
                      }
                    />
                    <Input
                      label="Y%"
                      type="number"
                      value={String(inst.y ?? 0)}
                      onChange={(e) =>
                        patch(i, { ...inst, y: parseFloat(e.target.value) || 0 })
                      }
                    />
                  </div>
                )}
                {inst.action === "shake" && (
                  <Input
                    label="强度（像素）"
                    type="number"
                    value={String(inst.intensity ?? 8)}
                    onChange={(e) =>
                      patch(i, { ...inst, intensity: parseFloat(e.target.value) || 0 })
                    }
                  />
                )}
                <Input
                  label="时长（毫秒）"
                  type="number"
                  value={String(inst.ms ?? 300)}
                  onChange={(e) =>
                    patch(i, { ...inst, ms: parseInt(e.target.value) || 0 })
                  }
                />
              </>
            )}

            {inst.op === "fx" && (
              <>
                <Select
                  label="特效"
                  value={inst.effect}
                  onChange={(e) =>
                    patch(i, { ...inst, effect: e.target.value as typeof inst.effect })
                  }
                >
                  {FX_EFFECTS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </Select>
                <Input
                  label="时长（毫秒，0 为持续）"
                  type="number"
                  value={String(inst.ms ?? 600)}
                  onChange={(e) =>
                    patch(i, { ...inst, ms: parseInt(e.target.value) || 0 })
                  }
                />
              </>
            )}

            {inst.op === "voice" && (
              <Input
                label="语音（资产 id 或 URL）"
                value={inst.sound ?? ""}
                onChange={(e) => patch(i, { ...inst, sound: e.target.value || null })}
                placeholder="voice 资源"
              />
            )}
            {inst.op === "show" && (
              <>
                {characterField(inst.characterId, (v) =>
                  patch(i, { ...inst, characterId: v || "" }),
                )}
                {(() => {
                  const keys =
                    roles.find((r) => r.characterRefId === inst.characterId)
                      ?.spriteKeys || [];
                  const listId = `sprites-${i}`;
                  const expressionId = `expression-${i}`;
                  return (
                    <div>
                      <label htmlFor={expressionId} className={cn(labelSm, "mb-1 block")}>表情</label>
                      <input
                        id={expressionId}
                        list={keys.length ? listId : undefined}
                        className="w-full rounded-md border border-border bg-surface px-2 py-1.5 text-xs"
                        value={inst.expression ?? ""}
                        onChange={(e) =>
                          patch(i, { ...inst, expression: e.target.value })
                        }
                        placeholder={
                          keys.length ? "选择或输入表情差分" : "如 smile / angry"
                        }
                      />
                      {keys.length > 0 && (
                        <datalist id={listId}>
                          {keys.map((k) => (
                            <option key={k} value={k} />
                          ))}
                        </datalist>
                      )}
                    </div>
                  );
                })()}
                <Select
                  label="位置"
                  value={inst.position ?? "center"}
                  onChange={(e) => patch(i, { ...inst, position: e.target.value })}
                >
                  {POSITIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </Select>
              </>
            )}

            {inst.op === "hide" &&
              characterField(inst.characterId, (v) =>
                patch(i, { ...inst, characterId: v || "" }),
              )}

            {inst.op === "bg" && (
              <BgInstructionFields
                value={inst}
                onChange={(next) => patch(i, next)}
              />
            )}
            {(inst.op === "bgm" || inst.op === "se" || inst.op === "ambience") && (
              <AudioInstructionFields
                value={inst}
                onChange={(next) => patch(i, next)}
              />
            )}
            {inst.op === "wait" && (
              <Input
                label="等待（毫秒）"
                type="number"
                value={String(inst.ms)}
                onChange={(e) =>
                  patch(i, { ...inst, ms: parseInt(e.target.value) || 0 })
                }
              />
            )}
            {inst.op === "choice" && (
              <ChoiceOptionsEditor
                options={inst.options}
                nodes={nodes}
                onChange={(options) => patch(i, { ...inst, options })}
              />
            )}
            {inst.op === "item" && (
              <ItemInstructionFields value={inst} onChange={(next) => patch(i, next)} />
            )}
          </div>
        </div>
      ))}

      <div className="flex flex-wrap gap-1.5 pt-1">
        {OP_META.map((m) => (
          <button
            key={m.op}
            type="button"
            onClick={() => add(m.op)}
            className="rounded-lg border border-border bg-surface px-2.5 py-1 text-2xs text-ink-muted shadow-sm hover:border-brand hover:text-brand"
          >
            + {m.label}
          </button>
        ))}
      </div>
    </div>
  );
}
