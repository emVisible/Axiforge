import { useMemo, useState, type ReactNode } from "react";
import { useParams, useSearchParams } from "react-router";
import { Share2 } from "lucide-react";

import { Badge, Button, Card } from "@/shared/components/ui";
import PageMeta from "@/shared/components/PageMeta";
import { copyText } from "@/shared/lib/clipboard";
import { routes } from "@/shared/lib/routes";
import { useWorld, useWorldLibraryCapability } from "@/shared/hooks/useWorlds";
import { WORLD_CANON_LABELS } from "@/features/studio/worldLibrary/worldDefaults";
import PublicWorldDirectory from "../components/PublicWorldDirectory";
import PublicWorldMap from "../components/PublicWorldMap";
import { pickPublicMap, publicPageViewOf } from "../lib/publicWorldModel";

/**
 * 公开世界页（V23 读者入口）：`/worlds/:id`。
 *
 * 不挂工作室侧栏与顶栏，是给读者看的独立页面：标题 / 一句话 / 地图 / 词条 / 故事。
 * 只渲染 `toPublicWorld` 之后的公开视图；`private` 世界整页不展示任何内容。
 * 地图与读层沿用读者预览的规则，分享链接里的 `?map=` 可直达某张地图。
 */
export default function PublicWorldPage() {
  const { id = "" } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const capability = useWorldLibraryCapability();
  const worldQuery = useWorld(id, capability.data === true);
  const [copyLabel, setCopyLabel] = useState<string | null>(null);

  const raw = worldQuery.data;
  const view = useMemo(() => (raw ? publicPageViewOf(raw) : null), [raw]);
  const requestedMap = searchParams.get("map");
  const map = useMemo(
    () => (view ? pickPublicMap(view.world, requestedMap) : null),
    [view, requestedMap],
  );

  const openMap = (mapId: string) => setSearchParams({ map: mapId });
  const share = async () => {
    const outcome = await copyText(window.location.href);
    setCopyLabel(outcome === "copied" ? "已复制链接" : "请手动复制地址栏");
    window.setTimeout(() => setCopyLabel(null), 2200);
  };

  const shell = (content: ReactNode) => (
    <div className="min-h-screen bg-canvas font-sans text-ink">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <span className="text-sm font-semibold tracking-tight text-ink">Axiforge · 世界</span>
          {view && (
            <Button
              size="sm"
              variant="secondary"
              icon={<Share2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
              onClick={share}
            >
              {copyLabel ?? "分享"}
            </Button>
          )}
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">{content}</main>
    </div>
  );

  if (capability.isLoading || (capability.data === true && worldQuery.isLoading)) {
    return shell(<p className="py-20 text-center text-sm text-ink-muted">正在打开世界…</p>);
  }

  if (capability.data === false) {
    return shell(
      <Card className="mx-auto max-w-lg" padding="lg">
        <h1 className="text-lg font-semibold text-ink">公开世界页暂不可用</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          这一页需要桌面本地世界库；当前运行环境没有挂载世界库。
        </p>
      </Card>,
    );
  }

  if (worldQuery.error || !raw) {
    return shell(
      <Card className="mx-auto max-w-lg" padding="lg">
        <h1 className="text-lg font-semibold text-ink">没有找到这个世界</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          链接可能已失效，或者世界已被删除。
        </p>
      </Card>,
    );
  }

  if (!view) {
    return shell(
      <Card className="mx-auto max-w-lg" padding="lg">
        <h1 className="text-lg font-semibold text-ink">这个世界还没有公开</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">
          作者把访问级别改成「公开」或「链接可见」之后，读者才能打开这个页面。
        </p>
        {capability.data === true && (
          <Button
            as="link"
            to={routes.world(id)}
            variant="secondary"
            size="sm"
            className="mt-4"
          >
            打开世界主页
          </Button>
        )}
      </Card>,
    );
  }

  const world = view.world;

  return (
    <>
      <PageMeta
        title={world.title}
        description={world.logline || undefined}
        url={typeof window !== "undefined" ? window.location.href : undefined}
      />
      {shell(
        <>
          <header>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="emerald">公开世界</Badge>
              <Badge variant="default">{WORLD_CANON_LABELS[world.canon.status]}</Badge>
              <span className="text-xs text-ink-faint">
                {world.maps.length} 张地图 · {world.entities.length} 个词条
              </span>
            </div>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              {world.title}
            </h1>
            <p className="mt-2 max-w-2xl text-base leading-relaxed text-ink-muted">
              {world.logline || "这个世界还没有一句话。"}
            </p>
          </header>

          {world.maps.length > 0 && (
            <section className="mt-8" aria-labelledby="public-world-maps">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 id="public-world-maps" className="text-lg font-semibold text-ink">
                  地图
                </h2>
                {world.maps.length > 1 && (
                  <nav aria-label="切换地图" className="flex flex-wrap gap-1.5">
                    {world.maps.map((item) => (
                      <Button
                        key={item.id}
                        size="sm"
                        variant={item.id === map?.id ? "primary" : "secondary"}
                        onClick={() => openMap(item.id)}
                      >
                        {item.title}
                      </Button>
                    ))}
                  </nav>
                )}
              </div>
              {map ? (
                <PublicWorldMap key={map.id} world={world} map={map} onOpenMap={openMap} />
              ) : (
                <p className="mt-3 text-sm text-ink-muted">这个世界还没有地图。</p>
              )}
            </section>
          )}

          <PublicWorldDirectory world={world} />
        </>,
      )}
    </>
  );
}
