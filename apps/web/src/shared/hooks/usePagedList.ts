import { useEffect, useState } from "react";

/** 仓储式列表的分页：只渲染当前页，避免一次性把整库卡片塞进 DOM。 */
export function usePagedList<T>(items: readonly T[], pageSize = 12) {
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(page, pageCount);

  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  return {
    page: current,
    setPage,
    pageCount,
    total: items.length,
    pageItems: items.slice((current - 1) * pageSize, current * pageSize),
  };
}
