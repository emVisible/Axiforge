import { useState } from "react";
import { copyText } from "@/shared/lib/clipboard";
import { useParams, useNavigate, Link } from "react-router";
import {
  Copy,
  Download,
  Eye,
  GitFork,
  Globe,
  History,
  ImageIcon,
  Lock,
  Pencil,
  Share2,
  Trash2,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import {
  useCharacter,
  useDeleteCharacter,
  useForkCharacter,
} from "@/shared/hooks/useCharacters";
import { ErrorDisplay, Button, BackLink, Modal } from "@/shared/components/ui";
import Shell from "@/shared/components/Shell";
import {
  ForkDialog,
  RelationList,
  AddRelationDialog,
  RelationGraph,
} from "@/features/character";
import type { CharacterData } from "@/shared/types/character";
import { Skeleton } from "@/shared/components/ui";
import StoryList from "@/features/character/components/StoryList";
import CreateStoryDialog from "@/features/character/components/CreateStoryDialog";
import CharacterSpriteGallery from "@/features/character/components/CharacterSpriteGallery";
import CharacterAvatar from "@/features/character/components/CharacterAvatar";
import VersionPanel from "@/features/character/components/VersionPanel";
import { type CharacterTabKey, visibleCharacterTabs } from "@/features/character/lib/characterTabs";
import { versionApi } from "@/shared/api/versions";
import { buildCharacterExport } from "@/shared/storage/characterExport";
import { saveBinaryFile } from "@/shared/storage";
import { routes } from "@/shared/lib/routes";
import { isLocalOnlyDeployment } from "@/shared/lib/deployment";
import { fieldLabels, layerTabs } from "@/features/character/lib/characterDetailLayers";

export default function CharacterDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: character, isLoading, error } = useCharacter(id!, { bumpView: true });
  const deleteCharacter = useDeleteCharacter();
  /** 关系/版本/Fork 仍只有云端通路：桌面离线态不给入口（见 deployment.ts；标签那一栏的判据在 lib/characterTabs.ts） */
  const localOnly = isLocalOnlyDeployment();
  const forkCharacter = useForkCharacter();

  const [isForkOpen, setIsForkOpen] = useState(false);
  const [isAddRelationOpen, setIsAddRelationOpen] = useState(false);
  const [isCreateStoryOpen, setIsCreateStoryOpen] = useState(false);
  const [isVersionOpen, setIsVersionOpen] = useState(false);
  const [activeLayer, setActiveLayer] = useState("anchor");
  const [activeTab, setActiveTab] = useState<CharacterTabKey>(
    "info",
  );
  const [copiedId, setCopiedId] = useState(false);
  const [copyIdFailed, setCopyIdFailed] = useState(false);
  const [exporting, setExporting] = useState(false);
  /** 导出/复制的失败原因（这两个动作共用一条错误线，不再 console.error 掉） */
  const [exportError, setExportError] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState(false);
  const [copying, setCopying] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const { data: versions } = useQuery({
    queryKey: ["versions", character?.id],
    queryFn: () => versionApi.list(character!.id),
    enabled: !!character && !localOnly,
  });
  const versionsCount = versions?.length || 0;
  const handleExportMarkdown = async () => {
    if (!character) return;
    setExporting(true);
    setExportError(null);
    try {
      const md = await buildCharacterExport(character);
      await saveBinaryFile(
        `${character.name || "character"}.md`,
        new TextEncoder().encode(md),
        "text/markdown",
      );
    } catch (e) {
      // 原先只有 console.error：桌面上这两个按钮点了毫无反应，用户无从判断是没数据还是没接通
      setExportError(e instanceof Error ? e.message : String(e));
    } finally {
      setExporting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto animate-fadeIn space-y-6">
        <Skeleton className="h-4 w-24" />
        <div className="bg-surface rounded-2xl p-8 space-y-4">
          <div className="flex gap-6">
            <Skeleton className="w-28 h-28 rounded-2xl" />
            <div className="flex-1 space-y-3">
              <Skeleton className="h-7 w-48" />
              <Skeleton className="h-4 w-64" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
        </div>
      </div>
    );
  }
  if (error)
    return (
      <ErrorDisplay
        message="加载角色失败"
        onRetry={() => window.location.reload()}
      />
    );
  if (!character) return <ErrorDisplay message="角色不存在" />;

  const cd = character.character_data as CharacterData;
  const displayName = character.name || cd?.anchor?.name || "未命名";
  const official = Boolean(
    character.catalog_key && character.author_id === "axiforge-official",
  );

  const handleDelete = async () => {
    if (!confirm("确定要删除这个角色吗？此操作不可撤销。")) return;
    try {
      await deleteCharacter.mutateAsync(character.id);
      navigate(routes.characters.mine);
    } catch (err) {
      console.error("删除失败:", err);
      alert("删除失败");
    }
  };

  const handleFork = async (newName: string) => {
    const forked = await forkCharacter.mutateAsync({
      id: character.id,
      forkRequest: { new_name: newName },
    });
    navigate(routes.characters.detail(forked.id));
  };

  const handleCopyId = async () => {
    const r = await copyText(character.id);
    setCopiedId(r === "copied");
    setCopyIdFailed(r !== "copied");
    setTimeout(() => {
      setCopiedId(false);
      setCopyIdFailed(false);
    }, 2000);
  };

  const renderLayerFields = (layerKey: string) => {
    const data = (cd as any)[layerKey];
    if (!data) return <p className="text-ink-muted text-sm">未设定</p>;

    if (layerKey === "trace") {
      const hasTrace =
        data.background || data.turning_point || data.key_events?.length > 0;
      if (!hasTrace) return <p className="text-ink-muted text-sm">未设定</p>;
      return (
        <div className="space-y-3">
          {data.background && (
            <FieldRow label="出身背景" value={data.background} />
          )}
          {data.turning_point && (
            <FieldRow label="转折点" value={data.turning_point} />
          )}
          {data.key_events?.length > 0 && (
            <div>
              <dt className="text-xs font-medium text-ink-muted uppercase tracking-wide mb-2">
                关键事件
              </dt>
              <dd className="flex flex-wrap gap-1.5">
                {data.key_events.map((e: string, i: number) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 bg-accent/10 text-accent text-xs rounded-full border border-accent/25"
                  >
                    {e}
                  </span>
                ))}
              </dd>
            </div>
          )}
        </div>
      );
    }

    const entries = Object.entries(data).filter(([k]) => k !== "key_events");
    const filled = entries.filter(([_, v]) => v);
    if (filled.length === 0)
      return <p className="text-ink-muted text-sm">未设定</p>;
    return (
      <div className="space-y-3">
        {filled.map(([key, value]) => (
          <FieldRow
            key={key}
            label={fieldLabels[layerKey]?.[key] || key}
            value={value as string}
          />
        ))}
      </div>
    );
  };

  return (
    <Shell variant="detail">
      <ForkDialog
        character={character}
        isOpen={isForkOpen}
        onClose={() => setIsForkOpen(false)}
        onFork={handleFork}
        isForking={forkCharacter.isPending}
      />
      <AddRelationDialog
        characterId={character.id}
        isOpen={isAddRelationOpen}
        onClose={() => setIsAddRelationOpen(false)}
      />
      <CreateStoryDialog
        isOpen={isCreateStoryOpen}
        onClose={() => setIsCreateStoryOpen(false)}
      />

      <Modal
        open={isVersionOpen}
        onClose={() => setIsVersionOpen(false)}
        title="版本历史"
        size="lg"
      >
        <VersionPanel characterId={character.id} />
      </Modal>

      <BackLink to={routes.characters.mine}>我的角色</BackLink>
      <div className="mb-6 rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <div className="flex items-start gap-5 sm:gap-8">
          <div className="group/img relative shrink-0">
            <CharacterAvatar
              character={character}
              className="h-24 w-24 rounded-2xl shadow-lg transition-transform duration-300 group-hover/img:scale-[1.05] sm:h-28 sm:w-28"
              fallbackClassName="text-4xl shadow-lg shadow-purple-200"
            />
            <span className="absolute -top-1.5 -right-1.5 px-2 py-0.5 text-3xs bg-surface border border-border rounded-full shadow-sm text-ink-muted inline-flex items-center gap-0.5">
              <Eye className="h-3 w-3" strokeWidth={1.75} />
              {(character.view_count ?? 0) > 999
                ? `${((character.view_count ?? 0) / 1000).toFixed(1)}k`
                : (character.view_count ?? 0)}
            </span>
          </div>

          <div className="min-w-0 flex-1 self-center">
            <h1 className="text-2xl font-bold text-ink mb-1">{displayName}</h1>
            {cd?.anchor?.essence && (
              <p className="text-ink-muted mb-3 line-clamp-2">{cd.anchor.essence}</p>
            )}

            <div className="flex flex-wrap items-center gap-1.5 mb-4">
              {official && (
                <span className="inline-flex items-center gap-1 rounded-full border border-brand/30 bg-brand/5 px-2.5 py-1 text-xs text-brand">
                  官方 · 只读
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs ${character.is_public ? "border-emerald-200 bg-emerald-50 text-emerald-600" : "border-border bg-canvas text-ink-muted"}`}
              >
                {character.is_public ? (
                  <Globe className="h-3 w-3" strokeWidth={1.75} />
                ) : (
                  <Lock className="h-3 w-3" strokeWidth={1.75} />
                )}
                {character.is_public ? "公开" : "私有"}
              </span>
              {character.tags.length > 0 && <span className="mx-1 h-4 w-px bg-border" />}
              {character.tags.map((tag) => (
                <span
                  key={tag.id}
                  className="px-2.5 py-1 text-xs font-medium rounded-full border"
                  style={{
                    color: tag.color,
                    borderColor: tag.color + "40",
                    backgroundColor: tag.color + "10",
                  }}
                >
                  {tag.name}
                </span>
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs text-ink-muted flex-wrap">
              <button
                onClick={handleCopyId}
                className="flex items-center gap-1 text-ink-muted hover:text-brand transition-colors"
              >
                <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                {copiedId ? "✓ 已复制" : copyIdFailed ? "复制失败，请手动选中" : "复制 ID"}
              </button>
              <span className="text-border">·</span>
              {character.fork_from ? (
                <span>
                  Fork{" "}
                  <Link
                    to={routes.characters.detail(character.fork_from)}
                    className="text-brand hover:opacity-80"
                  >
                    原始角色
                  </Link>
                </span>
              ) : (
                <span className="text-ink-muted/40">原始角色</span>
              )}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
          {!localOnly && (
            <Button
              variant="ghost"
              size="sm"
              icon={<History className="h-3.5 w-3.5" strokeWidth={1.75} />}
              onClick={() => setIsVersionOpen(true)}
            >
              {versionsCount} 个版本
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            icon={<Share2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
            onClick={async () => {
              await copyText(window.location.href);
              setCopiedLink(true);
              setTimeout(() => setCopiedLink(false), 2000);
            }}
          >
            {copiedLink ? "已复制链接" : "分享"}
          </Button>
          {!official && (
            <Button
              as="link"
              to={routes.characters.edit(character.id)}
              variant="ghost"
              size="sm"
              icon={<Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />}
            >
              编辑
            </Button>
          )}
          {!official && (
            <Button
              as="link"
              to={`${routes.characters.edit(character.id)}#avatar`}
              variant="ghost"
              size="sm"
              icon={<ImageIcon className="h-3.5 w-3.5" strokeWidth={1.75} />}
            >
              调整头像
            </Button>
          )}
          {!localOnly && !official && (
            <Button
              onClick={() => setIsForkOpen(true)}
              variant="ghost"
              size="sm"
              icon={<GitFork className="h-3.5 w-3.5" strokeWidth={1.75} />}
            >
              Fork
            </Button>
          )}
          {!official && (
            <Button
              onClick={handleDelete}
              variant="ghost"
              size="sm"
              className="text-ink-muted hover:text-red-500"
              icon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
            >
              删除
            </Button>
          )}
          <span className="hidden flex-1 sm:block" />
          <Button
            variant="ghost"
            size="sm"
            disabled={copying}
            icon={<Copy className="h-3.5 w-3.5" strokeWidth={1.75} />}
            onClick={async () => {
              setCopying(true);
              setExportError(null);
              try {
                const md = await buildCharacterExport(character);
                await copyText(md);
                setCopiedText(true);
                setTimeout(() => setCopiedText(false), 2000);
              } catch (e) {
                setExportError(e instanceof Error ? e.message : String(e));
              } finally {
                setCopying(false);
              }
            }}
          >
            {copying ? "复制中..." : copiedText ? "已复制设定" : "设定复制"}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={exporting}
            icon={<Download className="h-3.5 w-3.5" strokeWidth={1.75} />}
            onClick={handleExportMarkdown}
          >
            {exporting ? "导出中..." : "设定导出"}
          </Button>
          {exportError && (
            <p role="alert" className="w-full text-xs text-danger">
              {exportError}
            </p>
          )}
        </div>
      </div>

      {/* Tab */}
      <div className="mb-6 flex gap-1 overflow-x-auto rounded-xl bg-canvas p-1">
        {visibleCharacterTabs(localOnly)
          .map(({ key, label, Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex min-w-[5rem] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg py-2.5 text-sm font-medium transition-colors duration-200 ${activeTab === key ? "bg-surface text-ink shadow-sm" : "text-ink-muted hover:text-ink"}`}
          >
            <Icon className="h-4 w-4" strokeWidth={1.75} />
            {label}
          </button>
        ))}
      </div>

      {/* 角色信息 */}
      {activeTab === "info" && (
        <div className="space-y-6">
          <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
            {layerTabs.map(({ key, label, Icon, color }) => (
              <button
                key={key}
                onClick={() => setActiveLayer(key)}
                className={`flex flex-col items-center px-4 py-2.5 rounded-xl text-sm font-medium transition-colors duration-200 border ${activeLayer === key ? color + " shadow-sm" : "border-border text-ink-muted hover:bg-canvas"}`}
              >
                <Icon className="mb-1 h-5 w-5" strokeWidth={1.75} />
                <span className="text-xs">{label}</span>
              </button>
            ))}
          </div>
          <div className="bg-surface rounded-2xl border border-border shadow-sm p-8 animate-fade-in">
            <h2 className="mb-6 flex items-center gap-2 text-lg font-semibold text-ink">
              {(() => {
                const layer = layerTabs.find((l) => l.key === activeLayer);
                if (!layer) return null;
                const LayerIcon = layer.Icon;
                return (
                  <>
                    <LayerIcon className="h-5 w-5" strokeWidth={1.75} />
                    {layer.label}
                  </>
                );
              })()}
            </h2>
            {renderLayerFields(activeLayer)}
          </div>
        </div>
      )}

      {/* 关系 */}
      {activeTab === "relations" && (
        <div className="space-y-6">
          <div className="bg-surface rounded-2xl border border-border shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-ink">关系图谱</h2>
              <Button size="sm" onClick={() => setIsAddRelationOpen(true)}>
                + 添加关系
              </Button>
            </div>
            <RelationGraph characterId={character.id} />
          </div>
          <div className="bg-surface rounded-2xl border border-border shadow-sm p-6">
            <h2 className="text-lg font-semibold text-ink mb-4">
              关系列表
            </h2>
            <RelationList characterId={character.id} />
          </div>
        </div>
      )}

      {/* 传记 */}
      {activeTab === "stories" && (
        <div className="bg-surface rounded-2xl border border-border shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-ink">人物传记</h2>
            <Button size="sm" onClick={() => setIsCreateStoryOpen(true)}>
              + 新建篇章
            </Button>
          </div>
          <StoryList />
        </div>
      )}

      {/* 立绘 */}
      {activeTab === "sprites" && (
        <CharacterSpriteGallery
          character={character}
          onEdit={() => navigate(`/studio/characters/${character.id}/edit`)}
          onAdjustAvatar={() =>
            navigate(`/studio/characters/${character.id}/edit#avatar`)
          }
        />
      )}

      <div className="mt-6 text-xs text-ink-muted/40 flex justify-between">
        <span>
          创建于 {new Date(character.created_at).toLocaleDateString()}
        </span>
        <span>
          更新于 {new Date(character.updated_at).toLocaleDateString()}
        </span>
      </div>
    </Shell>
  );
}

function FieldRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-ink-muted uppercase tracking-wide mb-1">
        {label}
      </dt>
      <dd className="text-sm text-ink leading-relaxed">{value}</dd>
    </div>
  );
}
