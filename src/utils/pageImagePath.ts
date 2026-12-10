export interface PageImageMeta {
  src: string;
  width?: number;
  height?: number;
  exists: boolean;
}

export interface MarkdownImageItem {
  src: string;
  alt: string;
  title?: string;
  meta?: PageImageMeta;
}

/**
 * Resolves a Markdown or frontmatter image reference into a public URL path.
 * Relative paths (e.g. `taverna.png` or `./taverna.png`) resolve under `/images/pages/<slug>/`.
 */
export function resolvePageImageSrc(slug: string, rawSrc: string): string {
  const trimmed = rawSrc.trim();
  if (!trimmed) return "";

  if (
    trimmed.startsWith("/") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:")
  ) {
    return trimmed;
  }

  const cleaned = trimmed.replace(/^\.\//, "");
  return `/images/pages/${slug}/${cleaned}`;
}
