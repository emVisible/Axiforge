import { ScrollText } from "lucide-react";

import { Badge, CardIcon, SuperCard } from "@/shared/components/ui";
import { getImageUrl } from "@/shared/lib/imageUrl";
import type { ProjectResponse } from "@/shared/types/project";

/**
 * 剧本列表的卡片：纯展示，字段口径与传输态 `ProjectResponse` 一致。
 * 卡片结构由 `SuperCard` 统一，封面可选；没有封面时用图标底座保持行高稳定。
 */
export default function ProjectCard({
  project,
  worldName,
  onDelete,
}: {
  project: ProjectResponse;
  worldName?: string;
  onDelete: () => void;
}) {
  const cover = getImageUrl(project.cover_image);
  return (
    <SuperCard
      to={`/studio/projects/${project.id}`}
      onDelete={onDelete}
      cover={
        cover ? (
          <img
            src={cover}
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            className="h-full w-full object-cover"
          />
        ) : undefined
      }
      leading={
        cover ? undefined : (
          <CardIcon>
            <ScrollText className="h-5 w-5" strokeWidth={1.75} />
          </CardIcon>
        )
      }
      title={project.title}
      description={project.description || "暂无描述"}
      badges={
        <>
          {project.is_meta && (
            <Badge variant="amber" size="sm">
              元剧本
            </Badge>
          )}
          <Badge variant={project.is_public ? "emerald" : "default"} size="sm">
            {project.is_public ? "公开" : "私有"}
          </Badge>
          {worldName && (
            <Badge variant="brand" size="sm">
              <span className="max-w-[10rem] truncate">世界 · {worldName}</span>
            </Badge>
          )}
          {project.mechanism && (
            <Badge variant="default" size="sm">
              {project.mechanism}
            </Badge>
          )}
          {project.genre && (
            <Badge variant="default" size="sm">
              {project.genre}
            </Badge>
          )}
          {project.theme_tags.slice(0, 3).map((t) => (
            <Badge key={t} variant="brand" size="sm">
              {t}
            </Badge>
          ))}
        </>
      }
      meta={
        [
          project.scenes?.length ? `${project.scenes.length} 章节` : "",
          project.roles?.length ? `${project.roles.length} 角色` : "",
        ]
          .filter(Boolean)
          .join(" · ") || undefined
      }
    />
  );
}
