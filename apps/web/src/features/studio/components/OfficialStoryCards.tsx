import { useRef, useState } from "react";
import { useNavigate } from "react-router";

import { Button, SuperCard } from "@/shared/components/ui";
import { getImageUrl } from "@/shared/lib/imageUrl";
import {
  OFFICIAL_STORIES,
  openOfficialStory,
  type OfficialStory,
} from "@/shared/storage/officialStories";
import { routes } from "@/shared/lib/routes";

/** 官方剧本卡：与个人剧本卡共用 SuperCard，只多「官方」标识与打开副本动作。 */
export default function OfficialStoryCards({
  onError,
  stories = OFFICIAL_STORIES,
}: {
  onError: (message: string) => void;
  stories?: readonly OfficialStory[];
}) {
  const navigate = useNavigate();
  const [opening, setOpening] = useState<string | null>(null);
  const openingRef = useRef(false);

  const open = async (file: string) => {
    if (openingRef.current) return;
    const story = OFFICIAL_STORIES.find((entry) => entry.file === file);
    if (!story) return;
    openingRef.current = true;
    setOpening(file);
    onError("");
    try {
      const id = await openOfficialStory(story);
      navigate(routes.project(id));
    } catch (cause) {
      onError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      openingRef.current = false;
      setOpening(null);
    }
  };

  return (
    <>
      {stories.map((story) => (
        <SuperCard
          key={story.file}
          onClick={() => open(story.file)}
          coverAspect="video"
          cover={
            <div className="relative h-full w-full">
              <img
                src={getImageUrl(story.cover) || ""}
                alt=""
                loading="lazy"
                decoding="async"
                draggable={false}
                className="h-full w-full object-cover"
              />
              <div className="absolute left-2 top-2 z-10 flex gap-1.5">
                <span className="rounded-full border border-ink-on-scrim/20 bg-black/55 px-2 py-0.5 text-3xs font-medium text-ink-on-scrim backdrop-blur-sm">
                  官方
                </span>
                <span className="rounded-full bg-amber-500/85 px-2 py-0.5 text-3xs font-medium text-white">
                  {story.badge}
                </span>
              </div>
              <span className="absolute bottom-2 right-2 z-10 rounded bg-black/45 px-1.5 py-0.5 text-3xs text-ink-on-scrim">
                约 {story.minutes} 分钟 · {story.endings} 结局
              </span>
            </div>
          }
          title={story.title}
          description={story.description}
          meta={`${story.difficulty} · 推荐 ${story.order}`}
          footer={
            <div className="flex justify-end">
              <Button
                size="sm"
                variant="secondary"
                loading={opening === story.file}
                onClick={(e) => {
                  e.stopPropagation();
                  open(story.file);
                }}
              >
                打开副本
              </Button>
            </div>
          }
        />
      ))}
    </>
  );
}
