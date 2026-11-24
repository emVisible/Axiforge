import { CardGrid } from "@/shared/components/ui";
import type { ProjectResponse } from "@/shared/types/project";
import type { OfficialStory } from "@/shared/storage/officialStories";
import Pagination from "@/shared/components/Pagination";
import OfficialDivider from "@/shared/components/starter/OfficialDivider";
import ProjectCard from "./ProjectCard";
import OfficialStoryCards from "./OfficialStoryCards";

/** 官方剧本与个人剧本共用同一张网格：官方在前，个人分页，只隔一条说明线。 */
export default function ProjectLibraryGrid({
  projects,
  officialStories,
  page,
  pageCount,
  total,
  onPageChange,
  onOpenError,
  onDelete,
}: {
  projects: readonly ProjectResponse[];
  officialStories: readonly OfficialStory[];
  page: number;
  pageCount: number;
  total: number;
  onPageChange: (page: number) => void;
  onOpenError: (message: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <>
      <CardGrid stagger>
        {page === 1 && (
          <>
            <OfficialStoryCards onError={onOpenError} stories={officialStories} />
            {officialStories.length > 0 && projects.length > 0 && (
              <OfficialDivider hint="官方剧本只读，打开即得到可编辑副本" />
            )}
          </>
        )}
        {projects.map((project) => (
          <ProjectCard key={project.id} project={project} onDelete={() => onDelete(project.id)} />
        ))}
      </CardGrid>
      <Pagination
        page={page}
        pageCount={pageCount}
        total={total}
        onChange={onPageChange}
      />
    </>
  );
}
