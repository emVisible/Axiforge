export const MIN_ZOOM = 1;
export const MAX_ZOOM = 8;
/** 视口里的 pin 超过这个数就不再逐个画标签：上千个标签会把画布 DOM 堆爆。 */
export const PIN_LABEL_BUDGET = 120;
/** 视口里的 pin 超过这个数就改画聚合点；聚合点最多 16×10 格，本身不会超预算。 */
export const PIN_RENDER_BUDGET = 400;
const CLUSTER_COLUMNS = 16;
const CLUSTER_ROWS = 10;
/** 裁剪时给标签留的余量（归一化坐标）。 */
const VIEW_MARGIN = 0.04;

export interface MapViewport {
  readonly zoom: number;
  readonly panX: number;
  readonly panY: number;
}

export interface NormalizedRect {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
}

export const IDENTITY_VIEWPORT: MapViewport = { zoom: 1, panX: 0, panY: 0 };

export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return MIN_ZOOM;
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

/** 平移不越界：放大后的地图不能被拖出视口。 */
export function clampPan(
  viewport: MapViewport,
  baseWidth: number,
  baseHeight: number,
): MapViewport {
  const maxX = Math.max(0, baseWidth * (viewport.zoom - 1));
  const maxY = Math.max(0, baseHeight * (viewport.zoom - 1));
  return {
    zoom: viewport.zoom,
    panX: Math.min(maxX, Math.max(0, viewport.panX)),
    panY: Math.min(maxY, Math.max(0, viewport.panY)),
  };
}

/** 以视口上某个点为锚缩放：锚点底下的地图位置保持不动。 */
export function zoomAt(
  viewport: MapViewport,
  factor: number,
  anchorX: number,
  anchorY: number,
  baseWidth: number,
  baseHeight: number,
): MapViewport {
  const zoom = clampZoom(viewport.zoom * factor);
  if (zoom === viewport.zoom) return viewport;
  const ratio = zoom / viewport.zoom;
  return clampPan({
    zoom,
    panX: (viewport.panX + anchorX) * ratio - anchorX,
    panY: (viewport.panY + anchorY) * ratio - anchorY,
  }, baseWidth, baseHeight);
}

export function panBy(
  viewport: MapViewport,
  dx: number,
  dy: number,
  baseWidth: number,
  baseHeight: number,
): MapViewport {
  return clampPan({
    zoom: viewport.zoom,
    panX: viewport.panX - dx,
    panY: viewport.panY - dy,
  }, baseWidth, baseHeight);
}

/** 当前视口对应的归一化矩形；尺寸未知时按整张图算。 */
export function visibleRect(
  viewport: MapViewport,
  baseWidth: number,
  baseHeight: number,
): NormalizedRect {
  if (baseWidth <= 0 || baseHeight <= 0) return { x0: 0, y0: 0, x1: 1, y1: 1 };
  const scaleX = baseWidth * viewport.zoom;
  const scaleY = baseHeight * viewport.zoom;
  return {
    x0: viewport.panX / scaleX,
    y0: viewport.panY / scaleY,
    x1: (viewport.panX + baseWidth) / scaleX,
    y1: (viewport.panY + baseHeight) / scaleY,
  };
}

/** 只留视口（加余量）里的 pin：视口外的既不画也不进 DOM。 */
export function pinsInView<T extends { readonly x: number; readonly y: number }>(
  pins: readonly T[],
  rect: NormalizedRect,
): T[] {
  return pins.filter((pin) =>
    pin.x >= rect.x0 - VIEW_MARGIN
    && pin.x <= rect.x1 + VIEW_MARGIN
    && pin.y >= rect.y0 - VIEW_MARGIN
    && pin.y <= rect.y1 + VIEW_MARGIN);
}

export function showsPinLabels(inViewCount: number): boolean {
  return inViewCount <= PIN_LABEL_BUDGET;
}

export interface PinCluster {
  readonly key: string;
  readonly x: number;
  readonly y: number;
  readonly count: number;
  readonly bounds: NormalizedRect;
}

/** 把视口里的 pin 按格子聚合成少量标记：位置取成员均值，bounds 供点击后放大到位。 */
export function clusterPins<T extends { readonly x: number; readonly y: number }>(
  pins: readonly T[],
  rect: NormalizedRect,
  columns = CLUSTER_COLUMNS,
  rows = CLUSTER_ROWS,
): PinCluster[] {
  const spanX = Math.max(1e-6, rect.x1 - rect.x0);
  const spanY = Math.max(1e-6, rect.y1 - rect.y0);
  const cells = new Map<string, { sumX: number; sumY: number; count: number; bounds: NormalizedRect }>();
  for (const pin of pins) {
    const column = Math.min(columns - 1, Math.max(0, Math.floor(((pin.x - rect.x0) / spanX) * columns)));
    const row = Math.min(rows - 1, Math.max(0, Math.floor(((pin.y - rect.y0) / spanY) * rows)));
    const key = `${column}:${row}`;
    const cell = cells.get(key);
    if (!cell) {
      cells.set(key, {
        sumX: pin.x,
        sumY: pin.y,
        count: 1,
        bounds: { x0: pin.x, y0: pin.y, x1: pin.x, y1: pin.y },
      });
      continue;
    }
    cell.sumX += pin.x;
    cell.sumY += pin.y;
    cell.count += 1;
    cell.bounds = {
      x0: Math.min(cell.bounds.x0, pin.x),
      y0: Math.min(cell.bounds.y0, pin.y),
      x1: Math.max(cell.bounds.x1, pin.x),
      y1: Math.max(cell.bounds.y1, pin.y),
    };
  }
  return [...cells.entries()].map(([key, cell]) => ({
    key,
    x: cell.sumX / cell.count,
    y: cell.sumY / cell.count,
    count: cell.count,
    bounds: cell.bounds,
  }));
}

/** 把一块归一化矩形放大到占满视口（矩形太小时按最大缩放夹住）。 */
export function fitRect(
  rect: NormalizedRect,
  baseWidth: number,
  baseHeight: number,
): MapViewport {
  const width = Math.max(1e-6, rect.x1 - rect.x0);
  const height = Math.max(1e-6, rect.y1 - rect.y0);
  const zoom = clampZoom(Math.min(1 / width, 1 / height));
  const centerX = (rect.x0 + rect.x1) / 2;
  const centerY = (rect.y0 + rect.y1) / 2;
  return clampPan({
    zoom,
    panX: centerX * baseWidth * zoom - baseWidth / 2,
    panY: centerY * baseHeight * zoom - baseHeight / 2,
  }, baseWidth, baseHeight);
}

/**
 * 把一个归一化坐标挪到视口中心（缩放给定时沿用，缺省 1）。
 * 搜索命中、`?pin=` 分享链接都靠它把地点真的挪到眼前——只选中不动视口，
 * 在千点地图上等于「选中了但看不见」。
 */
export function focusPoint(
  point: { readonly x: number; readonly y: number },
  zoom: number,
  baseWidth: number,
  baseHeight: number,
): MapViewport {
  const z = clampZoom(zoom);
  return clampPan({
    zoom: z,
    panX: point.x * baseWidth * z - baseWidth / 2,
    panY: point.y * baseHeight * z - baseHeight / 2,
  }, baseWidth, baseHeight);
}
