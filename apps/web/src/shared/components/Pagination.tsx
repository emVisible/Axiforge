import { Button } from "@/shared/components/ui";

interface PaginationProps {
  page: number;
  pageCount: number;
  total: number;
  onChange: (page: number) => void;
}

/** 列表底部的页码条：个人库分页，官方内容保持常驻不参与分页。 */
export default function Pagination({ page, pageCount, total, onChange }: PaginationProps) {
  if (total === 0) return null;
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs text-ink-muted">
      <span>
        共 {total} 条 · 第 {page} / {pageCount} 页
      </span>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="ghost"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          上一页
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={page >= pageCount}
          onClick={() => onChange(page + 1)}
        >
          下一页
        </Button>
      </div>
    </div>
  );
}
