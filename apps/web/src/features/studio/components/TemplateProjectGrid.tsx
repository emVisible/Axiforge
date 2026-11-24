import { ScrollText } from "lucide-react";

import { Badge, Button, CardGrid, CardIcon, SuperCard } from "@/shared/components/ui";
import Pagination from "@/shared/components/Pagination";
import { usePagedList } from "@/shared/hooks/usePagedList";
import type { ProjectResponse } from "@/shared/types/project";

/** 模板列表：与个人剧本卡同一个 SuperCard，只多「模板」标识与「以此创建」。 */
export default function TemplateProjectGrid({
  templates,
  forkingId,
  onFork,
}: {
  templates: readonly ProjectResponse[];
  forkingId: string | null;
  onFork: (id: string) => void;
}) {
  const paged = usePagedList(templates, 9);
  return (
    <>
      <CardGrid stagger>
        {paged.pageItems.map((project) => (
          <SuperCard
            key={project.id}
            to={`/studio/projects/${project.id}`}
            leading={
              <CardIcon>
                <ScrollText className="h-5 w-5" strokeWidth={1.75} />
              </CardIcon>
            }
            title={project.title}
            description={project.description || "暂无描述"}
            badges={
              <Badge variant="amber" size="sm">
                模板
              </Badge>
            }
            footer={
              <Button
                size="sm"
                variant="secondary"
                loading={forkingId === project.id}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onFork(project.id);
                }}
              >
                {forkingId === project.id ? "创建中..." : "以此创建"}
              </Button>
            }
          />
        ))}
      </CardGrid>
      <Pagination
        page={paged.page}
        pageCount={paged.pageCount}
        total={paged.total}
        onChange={paged.setPage}
      />
    </>
  );
}
