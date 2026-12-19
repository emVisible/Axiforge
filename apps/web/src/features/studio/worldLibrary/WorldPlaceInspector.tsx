import { useState } from "react";
import type { WorldEntityV2, WorldMapScale, WorldPinV2, WorldVisibility } from "@axiforge/core";

import { Badge, Button, Input, Select, Textarea } from "@/shared/components/ui";
import { WORLD_ENTITY_KIND_LABELS, WORLD_MAP_SCALE_LABELS } from "./worldDefaults";

const SUB_MAP_SCALES: readonly WorldMapScale[] = ["region", "city", "site", "interior", "route"];

export default function WorldPlaceInspector({
  entity,
  pin,
  onName,
  onSummary,
  onBody,
  onVisibility,
  onDelete,
  childMapTitle,
  onOpenChildMap,
  onCreateSubMap,
}: {
  entity: WorldEntityV2 | undefined;
  pin: WorldPinV2 | undefined;
  onName: (name: string) => void;
  onSummary: (summary: string) => void;
  onBody: (body: string) => void;
  onVisibility: (visibility: WorldVisibility) => void;
  onDelete: () => void;
  childMapTitle?: string;
  onOpenChildMap?: () => void;
  onCreateSubMap?: (scale: WorldMapScale) => void;
}) {
  const [subMapScale, setSubMapScale] = useState<WorldMapScale>("region");
  if (!entity || !pin) {
    return (
      <div className="flex h-full flex-col items-center justify-center px-5 text-center">
        <p className="font-medium text-ink">选一个地点</p>
        <p className="mt-1 text-xs leading-relaxed text-ink-muted">
          点画布上的地点查看名称、摘要和读者可见性；也可以放一个新地点。
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-medium text-ink">{entity.name || "未命名地点"}</h2>
        <Badge variant="default">{WORLD_ENTITY_KIND_LABELS[entity.kind]}</Badge>
      </div>
      {onOpenChildMap && pin.opensMapId && (
        <Button variant="secondary" size="sm" onClick={onOpenChildMap}>
          进入子地图{childMapTitle ? ` · ${childMapTitle}` : ""}
        </Button>
      )}
      {onCreateSubMap && !pin.opensMapId && (
        <div>
          <p className="mb-1.5 text-xs font-medium text-ink-muted">子地图</p>
          <div className="flex items-end gap-2">
            <div className="min-w-0 flex-1">
              <Select
                label="尺度"
                value={subMapScale}
                onChange={(event) => setSubMapScale(event.target.value as WorldMapScale)}
              >
                {SUB_MAP_SCALES.map((scale) => (
                  <option key={scale} value={scale}>{WORLD_MAP_SCALE_LABELS[scale]}</option>
                ))}
              </Select>
            </div>
            <Button variant="secondary" size="sm" onClick={() => onCreateSubMap(subMapScale)}>
              创建子地图
            </Button>
          </div>
          <p className="mt-2 text-2xs leading-relaxed text-ink-faint">
            子图挂在这个地点上，默认用地点名；建好直接进去，面包屑可以回到这张图。
          </p>
        </div>
      )}
      <Input
        label="名称"
        value={entity.name}
        onChange={(event) => onName(event.target.value)}
        placeholder="地点名称"
      />
      <Textarea
        label="摘要"
        rows={4}
        value={entity.summary}
        onChange={(event) => onSummary(event.target.value)}
        placeholder="读者在这里会看到什么？"
      />
      <Textarea
        label="正文"
        rows={6}
        value={entity.body ?? ""}
        onChange={(event) => onBody(event.target.value)}
        placeholder="这一条的长文：读者在公开页展开后看到的内容（可留空）"
      />
      <div>
        <p className="mb-1.5 text-xs font-medium text-ink-muted">读者可见性</p>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={pin.visibility === "reader" ? "primary" : "secondary"}
            onClick={() => onVisibility("reader")}
          >
            读者可见
          </Button>
          <Button
            size="sm"
            variant={pin.visibility === "secret" ? "primary" : "secondary"}
            onClick={() => onVisibility("secret")}
          >
            秘密
          </Button>
        </div>
        <p className="mt-2 text-2xs leading-relaxed text-ink-faint">
          秘密地点只在作者视图出现；公开阅读页尚未接入。
        </p>
      </div>
      <Button variant="danger" size="sm" onClick={onDelete}>
        删除地点
      </Button>
    </div>
  );
}