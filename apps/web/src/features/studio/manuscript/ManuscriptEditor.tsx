import { Camera, LocateFixed } from "lucide-react";
import { manuscriptWordCount, type ManuscriptChapter } from "@axiforge/core";
import { Button } from "@/shared/components/ui";

interface ManuscriptEditorProps {
  chapter: ManuscriptChapter | null;
  totalWords: number;
  dirty: boolean;
  onChangeTitle: (title: string) => void;
  onChangeBody: (body: string) => void;
  onSnapshot: () => void;
  onOpenBeat: () => void;
}

export default function ManuscriptEditor({
  chapter,
  totalWords,
  dirty,
  onChangeTitle,
  onChangeBody,
  onSnapshot,
  onOpenBeat,
}: ManuscriptEditorProps) {
  if (!chapter) {
    return (
      <div className="flex flex-1 items-center justify-center text-sm text-ink-muted">
        选择或新建一个章节开始写。
      </div>
    );
  }
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-4 py-2">
        <input
          value={chapter.title}
          onChange={(event) => onChangeTitle(event.target.value)}
          aria-label="章节标题"
          className="min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-1 py-1 text-sm font-medium text-ink outline-none hover:border-border focus:border-border"
        />
        <span className="text-3xs text-ink-muted">
          本章 {manuscriptWordCount(chapter.body)} · 全稿 {totalWords} 字
        </span>
        {dirty && <span className="text-3xs text-amber-600">未保存</span>}
        <Button
          variant="ghost"
          size="toolbar"
          icon={<Camera className="h-3.5 w-3.5" />}
          onClick={onSnapshot}
        >
          存快照
        </Button>
        {chapter.beatId && (
          <Button
            variant="ghost"
            size="toolbar"
            icon={<LocateFixed className="h-3.5 w-3.5" />}
            onClick={onOpenBeat}
          >
            结构定位
          </Button>
        )}
      </div>
      <textarea
        value={chapter.body}
        onChange={(event) => onChangeBody(event.target.value)}
        aria-label="章节正文"
        placeholder="从这里开始写。"
        className="min-h-0 flex-1 resize-none bg-canvas px-6 py-5 font-serif text-sm leading-8 text-ink outline-none placeholder:text-ink-faint"
      />
    </div>
  );
}
