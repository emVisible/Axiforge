import { describe, expect, it } from "vitest";

import {
  IDENTITY_VIEWPORT,
  MAX_ZOOM,
  MIN_ZOOM,
  PIN_LABEL_BUDGET,
  PIN_RENDER_BUDGET,
  clampPan,
  clampZoom,
  clusterPins,
  fitRect,
  panBy,
  pinsInView,
  showsPinLabels,
  visibleRect,
  zoomAt,
  focusPoint,
} from "./worldMapViewport";

const BASE = { width: 800, height: 600 };

describe("worldMapViewport", () => {
  it("缩放夹在 1–8，非法值回到 1", () => {
    expect(clampZoom(0.2)).toBe(MIN_ZOOM);
    expect(clampZoom(99)).toBe(MAX_ZOOM);
    expect(clampZoom(Number.NaN)).toBe(MIN_ZOOM);
    expect(clampZoom(2.5)).toBe(2.5);
  });

  it("以锚点缩放时，锚点底下的地图位置不动", () => {
    const zoomed = zoomAt(IDENTITY_VIEWPORT, 2, 200, 150, BASE.width, BASE.height);
    expect(zoomed.zoom).toBe(2);
    // 锚点在归一化坐标里的位置，缩放前后应当一致
    const before = { x: 200 / BASE.width, y: 150 / BASE.height };
    const after = {
      x: (zoomed.panX + 200) / (BASE.width * zoomed.zoom),
      y: (zoomed.panY + 150) / (BASE.height * zoomed.zoom),
    };
    expect(after.x).toBeCloseTo(before.x, 6);
    expect(after.y).toBeCloseTo(before.y, 6);
  });

  it("平移不越界：拖不出地图外", () => {
    expect(panBy(IDENTITY_VIEWPORT, 300, 300, BASE.width, BASE.height)).toEqual(IDENTITY_VIEWPORT);
    const zoomed = { zoom: 2, panX: 0, panY: 0 };
    expect(panBy(zoomed, -10000, -10000, BASE.width, BASE.height)).toEqual({
      zoom: 2,
      panX: BASE.width,
      panY: BASE.height,
    });
    expect(clampPan({ zoom: 2, panX: -50, panY: 9999 }, BASE.width, BASE.height)).toEqual({
      zoom: 2,
      panX: 0,
      panY: BASE.height,
    });
  });

  it("视口矩形：未缩放是整张图，放大两倍看左上四分之一", () => {
    expect(visibleRect(IDENTITY_VIEWPORT, BASE.width, BASE.height)).toEqual({
      x0: 0, y0: 0, x1: 1, y1: 1,
    });
    expect(visibleRect({ zoom: 2, panX: 0, panY: 0 }, BASE.width, BASE.height)).toEqual({
      x0: 0, y0: 0, x1: 0.5, y1: 0.5,
    });
    expect(visibleRect(IDENTITY_VIEWPORT, 0, 0)).toEqual({ x0: 0, y0: 0, x1: 1, y1: 1 });
  });

  it("只留视口里的 pin，边缘留出标签余量", () => {
    const pins = [
      { id: "a", x: 0.1, y: 0.1 },
      { id: "b", x: 0.9, y: 0.9 },
      { id: "c", x: 0.52, y: 0.52 },
    ];
    const rect = visibleRect({ zoom: 2, panX: 0, panY: 0 }, BASE.width, BASE.height);
    expect(pinsInView(pins, rect).map((pin) => pin.id)).toEqual(["a", "c"]);
    expect(pinsInView(pins, visibleRect(IDENTITY_VIEWPORT, BASE.width, BASE.height))).toHaveLength(3);
  });

  it("视口里 pin 超过预算就不再画标签", () => {
    expect(showsPinLabels(PIN_LABEL_BUDGET)).toBe(true);
    expect(showsPinLabels(PIN_LABEL_BUDGET + 1)).toBe(false);
    expect(showsPinLabels(1000)).toBe(false);
  });

  it("1000 个 pin 聚合成不超过格子数的标记，每个标记带自己的范围", () => {
    const pins = Array.from({ length: 1000 }, (_, index) => ({
      id: `pin:${index}`,
      x: (index % 40) / 40 + 0.005,
      y: Math.floor(index / 40) / 25 + 0.005,
    }));
    const rect = visibleRect(IDENTITY_VIEWPORT, BASE.width, BASE.height);
    const clusters = clusterPins(pins, rect);
    expect(clusters.length).toBeLessThanOrEqual(PIN_RENDER_BUDGET);
    expect(clusters.reduce((total, cluster) => total + cluster.count, 0)).toBe(1000);
    for (const cluster of clusters) {
      expect(cluster.x).toBeGreaterThanOrEqual(cluster.bounds.x0);
      expect(cluster.x).toBeLessThanOrEqual(cluster.bounds.x1);
      expect(cluster.y).toBeGreaterThanOrEqual(cluster.bounds.y0);
      expect(cluster.y).toBeLessThanOrEqual(cluster.bounds.y1);
    }
  });

  it("fitRect 把一块范围放大到视口并居中，单点范围夹在最大缩放", () => {
    const fitted = fitRect({ x0: 0.25, y0: 0.25, x1: 0.5, y1: 0.5 }, BASE.width, BASE.height);
    expect(fitted.zoom).toBeCloseTo(4, 6);
    const rect = visibleRect(fitted, BASE.width, BASE.height);
    expect((rect.x0 + rect.x1) / 2).toBeCloseTo(0.375, 6);
    expect((rect.y0 + rect.y1) / 2).toBeCloseTo(0.375, 6);
    expect(fitRect({ x0: 0.5, y0: 0.5, x1: 0.5, y1: 0.5 }, BASE.width, BASE.height).zoom).toBe(MAX_ZOOM);
  });
});

describe("focusPoint", () => {
  it("把归一化坐标挪到视口中心，缩放沿用给定值", () => {
    const viewport = focusPoint({ x: 0.5, y: 0.5 }, 2, 1000, 500);
    expect(viewport.zoom).toBe(2);
    const rect = visibleRect(viewport, 1000, 500);
    expect((rect.x0 + rect.x1) / 2).toBeCloseTo(0.5, 6);
    expect((rect.y0 + rect.y1) / 2).toBeCloseTo(0.5, 6);
  });

  it("贴边的点不会把地图拖出界（平移被夹住）", () => {
    const viewport = focusPoint({ x: 0.05, y: 0.05 }, 1, 1000, 500);
    expect(viewport.panX).toBeGreaterThanOrEqual(0);
    expect(viewport.panY).toBeGreaterThanOrEqual(0);
  });
});
