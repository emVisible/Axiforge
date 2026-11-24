import type { CSSProperties } from "react";

import { getImageUrl } from "@/shared/lib/imageUrl";
import type { Stage } from "../lib/stage";

export interface StageSpriteView {
  id: string;
  position: string;
  src: string;
  name: string;
  active: boolean;
}

const POSITION_CLASS: Record<string, string> = {
  left: "left-[18%] -translate-x-1/2",
  center: "left-1/2 -translate-x-1/2",
  right: "right-[18%] translate-x-1/2",
};

/**
 * 舞台层：
 * z-0 背景 + 立绘（受镜头作用）
 * z-10 暗角与底部压暗（前后景之间的“空气层”，不拦点击）
 * 粒子在 FxLayer 的 z-20，HUD z-30，对话框 z-40，转场 z-50。
 */
export default function StageView({
  stage,
  backgroundStyle,
  cameraStyle,
  sprites,
}: {
  stage: Stage;
  backgroundStyle: CSSProperties;
  cameraStyle: CSSProperties;
  sprites: StageSpriteView[];
}) {
  const midground = getImageUrl(stage.midground);
  const foreground = getImageUrl(stage.foreground);
  const cg = getImageUrl(stage.cg);
  return (
    <>
      <div className="stage-camera absolute inset-0 z-0" style={cameraStyle}>
        <div
          key={`shake-${stage.shakeSeq}`}
          className={
            stage.shakeSeq > 0
              ? "fx-shake absolute inset-0"
              : "absolute inset-0"
          }
          style={{ ["--shake" as string]: `${stage.shakeIntensity}px` }}
        >
          <div
            className="absolute inset-0"
            style={backgroundStyle}
            aria-hidden
          />
          {midground && (
            <img
              src={midground}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
              aria-hidden
            />
          )}
          <div className="stage-characters absolute inset-0 z-[1]" aria-hidden>
            {sprites.map((sprite) => (
              <div
                key={sprite.id}
                className={`absolute transition-[left,right,opacity,transform] duration-300 ${POSITION_CLASS[sprite.position] || POSITION_CLASS.center}`}
                style={{ bottom: "clamp(140px, 18vh, 220px)" }}
              >
                <img
                  src={sprite.src}
                  alt={sprite.name}
                  className={`max-h-[min(62vh,720px)] w-auto object-contain drop-shadow-2xl transition-[opacity,filter] duration-300 ${sprite.active ? "opacity-100" : "opacity-55 saturate-[0.7]"}`}
                />
              </div>
            ))}
          </div>
          {foreground && (
            <img
              src={foreground}
              alt=""
              className="pointer-events-none absolute inset-0 z-[2] h-full w-full object-cover"
              aria-hidden
            />
          )}
        </div>
      </div>

      {cg && (
        <img
          src={cg}
          alt=""
          className="absolute inset-0 z-20 h-full w-full object-cover"
          aria-hidden
        />
      )}

      <div className="stage-vignette pointer-events-none absolute inset-0 z-[25]" aria-hidden />
      <div className="stage-bottom-scrim pointer-events-none absolute inset-x-0 bottom-0 z-[25] h-[38vh]" aria-hidden />
      <div className="stage-top-scrim pointer-events-none absolute inset-x-0 top-0 z-[25] h-24" aria-hidden />
    </>
  );
}
