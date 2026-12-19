/**
 * 画布空态文案：分四种情形说清楚，别让作者对着空白猜。
 * 读者发现模式（迷雾）→ 过滤中 → 这张图还没地点 → 还没开始放地点。
 */
export default function MapEmptyHint({
  fogged,
  filtered,
  hasPins,
}: {
  fogged: boolean;
  filtered: boolean;
  hasPins: boolean;
}) {
  const text = fogged
    ? "这里还没有已发现的地点"
    : filtered
      ? "当前过滤下没有地点"
      : hasPins
        ? "这个透镜还没有 pin"
        : "点「放地点」，在图上放下第一个地点";
  return (
    <p className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-ink-faint">
      {text}
    </p>
  );
}
