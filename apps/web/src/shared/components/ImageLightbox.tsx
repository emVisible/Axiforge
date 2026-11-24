import { useEffect, useRef } from "react";

interface ImageLightboxProps {
  src: string | null;
  alt: string;
  title?: string;
  onClose: () => void;
}

/** 全屏图片查看层：Esc 或点遮罩关闭；src 为空时不渲染 */
export default function ImageLightbox({ src, alt, title, onClose }: ImageLightboxProps) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!src) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [src]);

  if (!src) return null;
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title ?? alt}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div className="animate-overlay-in fixed inset-0 bg-ink/40 backdrop-blur-sm" aria-hidden />
      <div
        className="animate-modal-in relative z-10 flex max-h-full w-full max-w-4xl flex-col rounded-2xl border border-border bg-surface p-3 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-2 flex items-center justify-between gap-4 px-1">
          <span className="text-sm font-medium text-ink">{title ?? alt}</span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-xs text-ink-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          >
            关闭
          </button>
        </div>
        <img
          src={src}
          alt={alt}
          className="animate-fade-in mx-auto max-h-[78vh] w-auto max-w-full rounded-xl object-contain"
        />
      </div>
    </div>
  );
}
