import { type ReactNode, isValidElement, useState } from "react";
import { Link } from "react-router";
import ReactMarkdown, { defaultUrlTransform } from "react-markdown";
import remarkGfm from "remark-gfm";
import { routes } from "@/shared/lib/routes";

function slugifyHeading(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\w\u4e00-\u9fff-]/g, "");
}

function headingText(children: ReactNode): string {
  if (typeof children === "string") return children;
  if (Array.isArray(children)) return children.map(headingText).join("");
  if (isValidElement<{ children?: ReactNode }>(children)) {
    return headingText(children.props.children);
  }
  return "";
}

/**
 * 代码块原文：`pre` 的子节点是 `<code>`，文本埋在 props.children 里。
 * 复制按钮必须复制**原文**，不能把按钮文字或高亮结构带进去。
 */
function codeText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(codeText).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return codeText(node.props.children);
  return "";
}

/**
 * 带复制按钮的代码块。
 * 失败必须说出来：剪贴板在非安全上下文里会抛，静默失败等于让用户以为复制成功了。
 */
function CodeBlock({ children }: { children: ReactNode }) {
  const [state, setState] = useState<"idle" | "ok" | "fail">("idle");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(codeText(children));
      setState("ok");
    } catch {
      setState("fail");
    }
    window.setTimeout(() => setState("idle"), 1600);
  };

  return (
    <div className="group relative mb-4">
      <button
        type="button"
        onClick={copy}
        className="absolute right-2 top-2 rounded-md border border-border bg-surface px-2 py-1 text-2xs text-ink-muted transition-colors hover:border-border-strong hover:text-ink"
        aria-label="复制代码"
      >
        {state === "ok" ? "已复制" : state === "fail" ? "复制失败" : "复制"}
      </button>
      <pre className="overflow-x-auto rounded-lg border border-border bg-canvas p-4 pt-11">
        {children}
      </pre>
    </div>
  );
}

interface DocsMarkdownProps {
  source: string;
  /** 当前文档 slug；相对链接按它所在目录解析（`../writing/x` 才不会丢两层） */
  baseSlug?: string;
}

function resolveDocSlug(href: string, baseSlug?: string): string {
  const baseDir = baseSlug ? baseSlug.split("/").slice(0, -1) : [];
  const out: string[] = [];
  for (const segment of [...baseDir, ...href.split("/")]) {
    if (!segment || segment === ".") continue;
    if (segment === "..") out.pop();
    else out.push(segment);
  }
  return out.join("/");
}

export default function DocsMarkdown({ source, baseSlug }: DocsMarkdownProps) {
  return (
    <article className="docs-prose max-w-none text-ink">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        urlTransform={(url) => (url.startsWith("axiforge://") ? url : defaultUrlTransform(url))}
        components={{
          h1: ({ children }) => {
            const id = slugifyHeading(headingText(children));
            return (
              <h1 id={id} className="mb-6 text-2xl font-bold tracking-tight text-ink">
                {children}
              </h1>
            );
          },
          h2: ({ children }) => {
            const id = slugifyHeading(headingText(children));
            return (
              <h2
                id={id}
                className="mb-3 mt-10 border-b border-border pb-2 text-lg font-semibold text-ink"
              >
                {children}
              </h2>
            );
          },
          h3: ({ children }) => {
            const id = slugifyHeading(headingText(children));
            return (
              <h3 id={id} className="mb-2 mt-6 text-base font-semibold text-ink">
                {children}
              </h3>
            );
          },
          p: ({ children }) => (
            <p className="mb-4 leading-relaxed text-ink-muted">{children}</p>
          ),
          ul: ({ children }) => (
            <ul className="mb-4 list-disc space-y-1 pl-6 text-ink-muted">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="mb-4 list-decimal space-y-1 pl-6 text-ink-muted">{children}</ol>
          ),
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          a: ({ href, children }) => {
            if (href?.startsWith("http")) {
              return (
                <a
                  href={href}
                  className="text-brand underline-offset-2 hover:underline"
                  target="_blank"
                  rel="noreferrer"
                >
                  {children}
                </a>
              );
            }
            if (href?.startsWith("axiforge://")) {
              const path = `/${href.slice("axiforge://".length).replace(/^\/+/, "")}`;
              return (
                <Link to={path} className="text-brand underline-offset-2 hover:underline">
                  {children}
                </Link>
              );
            }
            if (href && !href.startsWith("#")) {
              // `/docs/...` 与相对路径都落在文档；其它 `/...` 是应用内路由（如教程启动页）
              if (href.startsWith("/docs")) {
                const slug = href.replace(/^\/docs\/?/, "");
                return (
                  <Link
                    to={routes.doc(slug)}
                    className="text-brand underline-offset-2 hover:underline"
                  >
                    {children}
                  </Link>
                );
              }
              if (href.startsWith("/")) {
                return (
                  <Link to={href} className="text-brand underline-offset-2 hover:underline">
                    {children}
                  </Link>
                );
              }
              const slug = resolveDocSlug(href.replace(/^\/+/, ""), baseSlug);
              return (
                <Link
                  to={routes.doc(slug)}
                  className="text-brand underline-offset-2 hover:underline"
                >
                  {children}
                </Link>
              );
            }
            return (
              <a href={href} className="text-brand underline-offset-2 hover:underline">
                {children}
              </a>
            );
          },
          tbody: ({ children }) => <tbody>{children}</tbody>,
          tr: ({ children }) => (
            <tr className="even:bg-canvas/40">{children}</tr>
          ),
          table: ({ children }) => (
            <div className="mb-4 overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-left text-sm">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="border-b border-border bg-canvas text-ink">{children}</thead>
          ),
          th: ({ children }) => (
            <th className="px-3 py-2 font-medium text-ink-muted">{children}</th>
          ),
          td: ({ children }) => (
            <td className="border-t border-border px-3 py-2 text-ink-muted">{children}</td>
          ),
          code: ({ className, children, ...props }) => {
            const isBlock = className?.includes("language-");
            if (isBlock) {
              return (
                <code
                  className={`font-mono text-xs leading-relaxed text-ink ${className ?? ""}`}
                  {...props}
                >
                  {children}
                </code>
              );
            }
            return (
              <code className="rounded bg-canvas px-1.5 py-0.5 font-mono text-xs text-ink">
                {children}
              </code>
            );
          },
          pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
          blockquote: ({ children }) => (
            <blockquote className="mb-4 border-l-4 border-brand/40 pl-4 text-ink-muted">
              {children}
            </blockquote>
          ),
        }}
      >
        {source}
      </ReactMarkdown>
    </article>
  );
}
