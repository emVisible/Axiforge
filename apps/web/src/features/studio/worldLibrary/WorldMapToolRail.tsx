import { Link2, MapPin, MousePointer2 } from "lucide-react";

import { Button } from "@/shared/components/ui";

type MapTool = "select" | "place" | "connect";

export default function WorldMapToolRail({
  tool,
  onChange,
}: {
  tool: MapTool;
  onChange: (tool: MapTool) => void;
}) {
  return (
    <aside className="flex w-14 shrink-0 flex-col items-center gap-1 border-r border-border bg-surface py-2">
      <Button
        size="toolbar"
        variant={tool === "select" ? "primary" : "ghost"}
        className="h-11 w-11 flex-col gap-0.5 p-0"
        icon={<MousePointer2 className="h-4 w-4" />}
        aria-label="选择"
        title="选择 / 拖动地点"
        onClick={() => onChange("select")}
      ><span className="text-3xs">选择</span></Button>
      <Button
        size="toolbar"
        variant={tool === "place" ? "primary" : "ghost"}
        className="h-11 w-11 flex-col gap-0.5 p-0"
        icon={<MapPin className="h-4 w-4" />}
        aria-label="放地点"
        title="在画布上放地点"
        onClick={() => onChange("place")}
      ><span className="text-3xs">放点</span></Button>
      <Button
        size="toolbar"
        variant={tool === "connect" ? "primary" : "ghost"}
        className="h-11 w-11 flex-col gap-0.5 p-0"
        icon={<Link2 className="h-4 w-4" />}
        aria-label="连线"
        title="点两个地点连线"
        onClick={() => onChange("connect")}
      ><span className="text-3xs">连线</span></Button>
    </aside>
  );
}
