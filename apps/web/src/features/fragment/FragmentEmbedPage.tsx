import { useEffect, useMemo, useState } from "react";
import type { FragmentEvent, FragmentMode } from "@axiforge/core";
import { getImageUrl } from "@/shared/lib/imageUrl";
import { echoFragment } from "./echoFragment";
import { FragmentProtocolSession, type FragmentEnvironment } from "./protocol";
import FragmentStage from "./FragmentStage";

export default function FragmentEmbedPage() {
  const [mode, setMode] = useState<FragmentMode>("stage");
  const [environment, setEnvironment] = useState<FragmentEnvironment>({});
  const [events, setEvents] = useState<FragmentEvent[]>([]);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    const session = new FragmentProtocolSession(echoFragment, {
      onEvent: (event) => {
        if (event.type === "ready" || event.type === "state") return;
        setEvents((current) => [...current, event]);
      },
      onMode: setMode,
      onEnvironment: setEnvironment,
      onClose: () => setClosed(true),
    });
    session.attach();
    return () => session.detach();
  }, []);

  useEffect(() => {
    document.documentElement.lang = environment.locale ?? "zh-CN";
    document.documentElement.dataset.reducedMotion = String(
      environment.reducedMotion ?? false,
    );
  }, [environment]);

  const last = events[events.length - 1];
  const line = last?.type === "line" ? last : null;
  const choice = last?.type === "choice" ? last : null;
  const background = useMemo(
    () => getImageUrl(echoFragment.story.scenes[0]?.backgroundImage ?? undefined),
    [],
  );
  const speaker =
    line?.characterId
      ? echoFragment.story.characters.find((character) => character.id === line.characterId)
      : undefined;
  const portrait = getImageUrl(
    speaker?.expressions?.neutral ?? speaker?.imagePath ?? undefined,
  );

  if (closed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-xs text-ink-muted">
        宿主已关闭分片
      </div>
    );
  }

  if (mode === "headless") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-1 bg-canvas text-ink-muted">
        <p className="text-xs">headless 模式：分片不绘制画面</p>
        <p className="text-3xs">事件由宿主通过 postMessage 接收</p>
      </div>
    );
  }

  return (
    <FragmentStage
      mode={mode}
      line={line}
      choice={choice}
      background={background}
      portrait={portrait}
      minHeightClass="min-h-screen"
      className="rounded-none border-0"
      footer={
        last?.type === "exit" ? (
          <p className="mt-3 text-xs text-amber-200">分片已结束</p>
        ) : !last ? (
          <p className="mt-3 text-3xs text-white/40">等待宿主发送 start</p>
        ) : null
      }
    />
  );
}
