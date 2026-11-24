import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

import { Button, ErrorDisplay, LoadingSpinner } from "@/shared/components/ui";
import { routes } from "@/shared/lib/routes";
import { OFFICIAL_STORIES, openOfficialStory } from "@/shared/storage/officialStories";

const TUTORIAL = OFFICIAL_STORIES.find((story) => story.file === "tutorial-echo.axsp")!;

/**
 * 「打开官方教程剧本」的落点：已有同名作品就直接打开，没有才导入随包副本。
 * 两态共用：桌面走 SQLite，浏览器走 HTTP Provider。
 */
export default function TutorialStartPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const id = await openOfficialStory(TUTORIAL);
        if (!cancelled) navigate(routes.project(id), { replace: true });
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  if (!error) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }
  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-4 p-8 text-center">
      <ErrorDisplay message={error} />
      <Button as="link" to={routes.docs}>
        返回文档
      </Button>
    </div>
  );
}
