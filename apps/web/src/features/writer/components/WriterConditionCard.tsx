import { useState } from "react";

import { printCondition, type AxsBeat } from "@axiforge/axs";

const FAMILIES = [
  { key: "flag", label: "旗标", placeholder: "found_key" },
  { key: "memory", label: "记忆", placeholder: "score" },
  { key: "state", label: "角色状态", placeholder: "晏纱.mood" },
  { key: "relationship", label: "关系", placeholder: "晏纱.玩家.trust" },
] as const;

const OPERATORS = [
  { key: "eq", label: "等于", symbol: "==" },
  { key: "ne", label: "不等于", symbol: "!=" },
  { key: "gte", label: "≥", symbol: ">=" },
  { key: "lte", label: "≤", symbol: "<=" },
  { key: "gt", label: ">", symbol: ">" },
  { key: "lt", label: "<", symbol: "<" },
] as const;

type Family = (typeof FAMILIES)[number]["key"];

/** Beat 进入条件卡片：读现有条件，点开用四格生成 `[if: ...]` */
export default function WriterConditionCard({
  beat,
  onApply,
}: {
  beat: AxsBeat;
  onApply: (condition: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [family, setFamily] = useState<Family>("flag");
  const [key, setKey] = useState("");
  const [operator, setOperator] = useState<(typeof OPERATORS)[number]["key"]>("eq");
  const [value, setValue] = useState("");

  const trigger = beat.trigger;
  const printed = trigger ? printCondition(trigger) : null;
  const isAtom =
    trigger &&
    !("conditions" in trigger) &&
    typeof (trigger as { key?: unknown }).key === "string";

  const begin = () => {
    if (isAtom) {
      const atom = trigger as {
        type: string;
        key?: string;
        operator?: string;
        value?: unknown;
      };
      const type =
        atom.type === "relationship"
          ? "relationship"
          : atom.type === "character_state"
            ? "state"
            : atom.type === "flag" || atom.type === "memory"
              ? atom.type
              : "flag";
      setFamily(type as Family);
      setKey(atom.key ?? "");
      setOperator((atom.operator as (typeof OPERATORS)[number]["key"]) ?? "eq");
      setValue(atom.value == null ? "" : String(atom.value));
    }
    setOpen(true);
  };

  const apply = () => {
    const symbol = OPERATORS.find((item) => item.key === operator)?.symbol ?? "==";
    onApply(`${family}.${key.trim()} ${symbol} ${value.trim()}`);
    setOpen(false);
  };

  return (
    <section className="rounded-xl border border-border bg-surface p-3 shadow-sm">
      <h3 className="mb-1.5 text-xs font-medium text-ink-muted">进入条件 · {beat.title}</h3>
      <p className="break-words text-2xs leading-relaxed text-ink-faint">
        {printed ?? "无：进入这一拍不设门槛"}
      </p>
      {!open ? (
        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            onClick={begin}
            className="rounded-lg border border-border px-2 py-1 text-2xs text-ink-muted hover:border-brand/40 hover:text-brand"
          >
            {printed ? "编辑条件" : "设置条件"}
          </button>
          {printed && (
            <button
              type="button"
              onClick={() => onApply(null)}
              className="rounded-lg px-2 py-1 text-2xs text-ink-faint hover:text-danger"
            >
              清除
            </button>
          )}
        </div>
      ) : (
        <div className="mt-2 space-y-1.5">
          <div className="grid grid-cols-2 gap-1.5">
            <select
              value={family}
              aria-label="条件族"
              onChange={(e) => setFamily(e.target.value as Family)}
              className="rounded-md border border-border bg-canvas px-1.5 py-1 text-2xs text-ink"
            >
              {FAMILIES.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
            <select
              value={operator}
              aria-label="条件比较"
              onChange={(e) =>
                setOperator(e.target.value as (typeof OPERATORS)[number]["key"])
              }
              className="rounded-md border border-border bg-canvas px-1.5 py-1 text-2xs text-ink"
            >
              {OPERATORS.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <input
            value={key}
            aria-label="条件键"
            onChange={(e) => setKey(e.target.value)}
            placeholder={FAMILIES.find((item) => item.key === family)?.placeholder}
            className="w-full rounded-md border border-border bg-canvas px-2 py-1 text-2xs text-ink"
          />
          <input
            value={value}
            aria-label="条件值"
            onChange={(e) => setValue(e.target.value)}
            placeholder="true / 3 / high"
            className="w-full rounded-md border border-border bg-canvas px-2 py-1 text-2xs text-ink"
          />
          {printed && !isAtom && (
            <p className="text-2xs leading-relaxed text-amber-700">
              多个条件的组只能查看；应用会用单条条件替换它。
            </p>
          )}
          <div className="flex justify-end gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg px-2 py-1 text-2xs text-ink-faint hover:text-ink"
            >
              取消
            </button>
            <button
              type="button"
              disabled={!key.trim() || !value.trim()}
              onClick={apply}
              className="rounded-lg bg-brand px-2.5 py-1 text-2xs font-medium text-on-brand disabled:opacity-50"
            >
              应用
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
