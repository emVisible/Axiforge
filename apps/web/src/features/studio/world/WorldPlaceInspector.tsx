import { Link2, Trash2 } from "lucide-react";
import type {
  AtomCondition,
  ComparisonOperator,
  ConditionSourceType,
  WorldPlace,
  WorldPlaceKind,
  WorldRegion,
} from "@axiforge/core";
import type { ProjectRoleOption } from "../flow/types";
import type { ProjectSceneResponse } from "@/shared/types/project";
import { FIELD, LABEL, Section, ToggleRow } from "./worldInspectorUi";
import { PLACE_KIND_LABEL } from "./worldDraft";

const CONDITION_TYPES: [ConditionSourceType, string][] = [
  ["flag", "旗标"],
  ["memory", "记忆"],
  ["character_state", "角色状态"],
  ["relationship", "关系"],
];
const OPERATORS: [ComparisonOperator, string][] = [
  ["eq", "=="],
  ["ne", "!="],
  ["gte", "≥"],
  ["lte", "≤"],
  ["gt", ">"],
  ["lt", "<"],
  ["contains", "包含"],
];

function conditionValue(raw: string): unknown {
  const text = raw.trim();
  if (text === "true") return true;
  if (text === "false") return false;
  const number = Number(text);
  return text !== "" && Number.isFinite(number) ? number : raw;
}

function valueText(value: unknown): string {
  if (typeof value === "string") return value;
  return value == null ? "" : String(value);
}

export default function WorldPlaceInspector({
  place,
  breadcrumb,
  regionList,
  scenes,
  roles,
  onUpdate,
  onDelete,
  onStartRoute,
}: {
  place: WorldPlace;
  breadcrumb: string;
  regionList: readonly WorldRegion[];
  scenes: readonly ProjectSceneResponse[];
  roles: readonly ProjectRoleOption[];
  onUpdate: (patch: Partial<Omit<WorldPlace, "id">>) => void;
  onDelete: () => void;
  onStartRoute: () => void;
}) {
  const toggle = (list: readonly string[], id: string, checked: boolean) =>
    checked ? [...list, id] : list.filter((item) => item !== id);
  return (
    <>
      <div className="px-4 py-3">
        <p className="text-3xs text-ink-muted">地点</p>
        <h2 className="truncate text-sm font-medium text-ink">{place.name}</h2>
        <p className="truncate text-3xs text-ink-muted">{breadcrumb}</p>
      </div>
      <Section title="基本">
        <label className="block">
          <span className={LABEL}>名称</span>
          <input
            aria-label="地点名称"
            value={place.name}
            onChange={(event) => onUpdate({ name: event.target.value })}
            className={FIELD}
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="block">
            <span className={LABEL}>类型</span>
            <select
              aria-label="地点类型"
              value={place.kind}
              onChange={(event) => onUpdate({ kind: event.target.value as WorldPlaceKind })}
              className={FIELD}
            >
              {(Object.entries(PLACE_KIND_LABEL) as [WorldPlaceKind, string][]).map(
                ([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ),
              )}
            </select>
          </label>
          <button
            type="button"
            onClick={onStartRoute}
            className="mt-4 flex h-[30px] items-center justify-center gap-1 rounded-lg border border-border text-3xs text-ink-muted hover:border-accent/40 hover:text-accent"
          >
            <Link2 className="h-3 w-3" />
            从这里连线
          </button>
        </div>
        <label className="block">
          <span className={LABEL}>简介</span>
          <textarea
            aria-label="地点简介"
            value={place.summary}
            onChange={(event) => onUpdate({ summary: event.target.value })}
            rows={2}
            className={`${FIELD} resize-none`}
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          {(["x", "y"] as const).map((axis) => (
            <label key={axis} className="block">
              <span className={LABEL}>{axis.toUpperCase()}</span>
              <input
                type="number"
                aria-label={`坐标 ${axis.toUpperCase()}`}
                min={0}
                max={1}
                step={0.01}
                value={place[axis]}
                onChange={(event) => onUpdate({ [axis]: Number(event.target.value) })}
                className={FIELD}
              />
            </label>
          ))}
        </div>
      </Section>
      <Section title="关联场景">
        {scenes.length === 0 ? (
          <p className="text-3xs text-ink-muted">工程还没有场景。</p>
        ) : (
          <div className="max-h-32 space-y-0.5 overflow-y-auto">
            {scenes.map((scene) => (
              <ToggleRow
                key={scene.id}
                label={scene.title}
                checked={place.sceneRefs.includes(scene.id)}
                onChange={(checked) =>
                  onUpdate({ sceneRefs: toggle(place.sceneRefs, scene.id, checked) })
                }
              />
            ))}
          </div>
        )}
      </Section>
      <Section title="人物">
        {roles.length === 0 ? (
          <p className="text-3xs text-ink-muted">工程还没有角色。</p>
        ) : (
          <div className="max-h-32 space-y-0.5 overflow-y-auto">
            {roles.map((role) => (
              <ToggleRow
                key={role.characterRefId}
                label={role.name}
                checked={place.characterRefs.includes(role.characterRefId)}
                onChange={(checked) =>
                  onUpdate({
                    characterRefs: toggle(place.characterRefs, role.characterRefId, checked),
                  })
                }
              />
            ))}
          </div>
        )}
      </Section>
      <Section title="区域 / 声音">
        {regionList.length === 0 ? (
          <p className="text-3xs text-ink-muted">当前页还没有区域。</p>
        ) : (
          <div className="space-y-0.5">
            {regionList.map((region) => (
              <ToggleRow
                key={region.id}
                label={region.name}
                checked={place.regionIds.includes(region.id)}
                onChange={(checked) =>
                  onUpdate({ regionIds: toggle(place.regionIds, region.id, checked) })
                }
              />
            ))}
          </div>
        )}
        <label className="block">
          <span className={LABEL}>环境声</span>
          <input
            aria-label="环境声"
            value={place.ambience ?? ""}
            onChange={(event) => onUpdate({ ambience: event.target.value || null })}
            placeholder="audio-amb:rain"
            className={FIELD}
          />
        </label>
        <label className="block">
          <span className={LABEL}>BGM</span>
          <input
            aria-label="地点 BGM"
            value={place.bgm ?? ""}
            onChange={(event) => onUpdate({ bgm: event.target.value || null })}
            placeholder="group:shop-warm"
            className={FIELD}
          />
        </label>
      </Section>
      <Section title="解锁条件">
        {place.unlockCondition && "conditions" in place.unlockCondition ? (
          <p className="text-3xs text-ink-muted">
            这条地点使用分组条件；分组条件暂在剧本/节点编辑器里维护。
          </p>
        ) : (
          <>
            <label className="flex items-center gap-2 text-2xs text-ink">
              <input
                type="checkbox"
                aria-label="地点需要解锁条件"
                checked={!!place.unlockCondition}
                onChange={(event) =>
                  onUpdate({
                    unlockCondition: event.target.checked
                      ? { type: "flag", key: "", operator: "eq", value: true }
                      : null,
                  })
                }
                className="accent-[#e8c07a]"
              />
              地点需要条件才出现
            </label>
            {place.unlockCondition && !("conditions" in place.unlockCondition) && (
              <div className="grid grid-cols-2 gap-2">
                <select
                  aria-label="解锁条件类型"
                  value={(place.unlockCondition as unknown as AtomCondition).type}
                  onChange={(event) =>
                    onUpdate({
                      unlockCondition: {
                        ...(place.unlockCondition as unknown as AtomCondition),
                        type: event.target.value as ConditionSourceType,
                        key: "",
                      },
                    })
                  }
                  className={FIELD}
                >
                  {CONDITION_TYPES.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                <select
                  aria-label="解锁条件运算符"
                  value={(place.unlockCondition as unknown as AtomCondition).operator ?? "eq"}
                  onChange={(event) =>
                    onUpdate({
                      unlockCondition: {
                        ...(place.unlockCondition as unknown as AtomCondition),
                        operator: event.target.value as ComparisonOperator,
                      },
                    })
                  }
                  className={FIELD}
                >
                  {OPERATORS.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                <input
                  aria-label="解锁条件键"
                  value={(place.unlockCondition as unknown as AtomCondition).key ?? ""}
                  onChange={(event) =>
                    onUpdate({
                      unlockCondition: {
                        ...(place.unlockCondition as unknown as AtomCondition),
                        key: event.target.value,
                      },
                    })
                  }
                  placeholder={
                    (place.unlockCondition as unknown as AtomCondition).type === "relationship"
                      ? "凛.玩家.trust"
                      : "visited_station"
                  }
                  className={FIELD}
                />
                <input
                  aria-label="解锁条件值"
                  value={valueText((place.unlockCondition as unknown as AtomCondition).value)}
                  onChange={(event) =>
                    onUpdate({
                      unlockCondition: {
                        ...(place.unlockCondition as unknown as AtomCondition),
                        value: conditionValue(event.target.value),
                      },
                    })
                  }
                  placeholder="true"
                  className={FIELD}
                />
              </div>
            )}
          </>
        )}
      </Section>
      <Section title="危险区">
        <button
          type="button"
          onClick={onDelete}
          className="flex items-center gap-1 text-3xs text-ink-muted hover:text-rose-300"
        >
          <Trash2 className="h-3 w-3" />
          删除地点
        </button>
      </Section>
    </>
  );
}
