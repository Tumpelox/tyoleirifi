import { access } from "fs/promises";
import { join, normalize, sep } from "path";
import sharp from "sharp";
import {
  type PageImageMeta,
  resolvePageImageSrc,
} from "@/utils/pageImagePath";

export type { PageImageMeta };
export { resolvePageImageSrc };

const PUBLIC_DIR = join(process.cwd(), "public");

/**
 * Extracts raw image URLs from Markdown `![alt](url "title")` syntax.
 */
export function extractMarkdownImageUrls(markdown: string): string[] {
  const urls: string[] = [];
  const imageRegex = /!\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g;

  for (const match of markdown.matchAll(imageRegex)) {
    const url = match[1]?.trim();
    if (url) {
      urls.push(url);
    }
  }

  return urls;
}

async function getPublicImageMeta(resolvedSrc: string): Promise<PageImageMeta> {
  if (
    resolvedSrc.startsWith("http://") ||
    resolvedSrc.startsWith("https://") ||
    resolvedSrc.startsWith("data:")
  ) {
    return { src: resolvedSrc, exists: true };
  }

  const relativePath = resolvedSrc.replace(/^\/+/, "");
  const filePath = normalize(join(PUBLIC_DIR, relativePath));

  if (!filePath.startsWith(PUBLIC_DIR + sep)) {
    return { src: resolvedSrc, exists: false };
  }

  try {
    await access(filePath);
  } catch {
    return { src: resolvedSrc, exists: false };
  }

  try {
    const metadata = await sharp(filePath).metadata();
    return {
      src: resolvedSrc,
      width: metadata.width,
      height: metadata.height,
      exists: true,
    };
  } catch {
    return { src: resolvedSrc, exists: true };
  }
}

/**
 * Collects existence and dimension metadata for all images referenced on a Markdown page.
 */
export async function collectPageImageMetadata(
  slug: string,
  markdown: string,
  heroImage?: string,
): Promise<Record<string, PageImageMeta>> {
  const rawUrls = extractMarkdownImageUrls(markdown);
  if (heroImage) {
    rawUrls.unshift(heroImage);
  }

  const uniqueResolved = Array.from(
    new Set(
      rawUrls
        .map((url) => resolvePageImageSrc(slug, url))
        .filter(Boolean),
    ),
  );

  const entries = await Promise.all(
    uniqueResolved.map(async (src) => [src, await getPublicImageMeta(src)] as const),
  );

  return Object.fromEntries(entries);
}
