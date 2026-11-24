import { useRef, useState } from "react";
import { useNavigate } from "react-router";

import { Badge, Button, CardIcon, SuperCard } from "@/shared/components/ui";
import {
  OFFICIAL_STORIES,
  openOfficialStory,
  type OfficialStory,
} from "@/shared/storage/officialStories";
import { routes } from "@/shared/lib/routes";
import { BookOpen } from "lucide-react";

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
          leading={
            <CardIcon>
              <BookOpen className="h-5 w-5" strokeWidth={1.75} />
            </CardIcon>
          }
          title={story.title}
          description={story.description}
          badges={
            <>
              <Badge variant="brand" size="sm">
                官方
              </Badge>
              <Badge variant="amber" size="sm">
                {story.badge}
              </Badge>
            </>
          }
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
