import { readdir, readFile } from "fs/promises";
import { join } from "path";
import {
  collectPageImageMetadata,
  type PageImageMeta,
  resolvePageImageSrc,
} from "./pageImages";

const PAGES_DIR = join(process.cwd(), "src", "content", "pages");

export interface MarkdownPage {
  slug: string;
  title: string;
  navTitle?: string;
  metaTitle: string;
  description?: string;
  image?: string;
  imageAlt?: string;
  buttonUrl?: string;
  buttonLabel?: string;
  content: string;
  imageMeta: Record<string, PageImageMeta>;
}

interface FrontmatterData {
  title?: string;
  navTitle?: string;
  metaTitle?: string;
  description?: string;
  image?: string;
  imageAlt?: string;
  buttonUrl?: string;
  buttonLabel?: string;
}

function slugifyFilename(filename: string): string {
  return filename
    .replace(/\.md$/i, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function formatSlugAsTitle(slug: string): string {
  const words = slug.split("-").filter(Boolean);
  if (words.length === 0) return slug;
  return words
    .map((word, index) =>
      index === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word,
    )
    .join(" ");
}

function stripQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseFrontmatter(raw: string): {
  data: FrontmatterData;
  content: string;
} {
  const normalized = raw.replace(/\r\n/g, "\n");
  if (!normalized.startsWith("---\n")) {
    return { data: {}, content: normalized };
  }

  const endIndex = normalized.indexOf("\n---", 4);
  if (endIndex === -1) {
    return { data: {}, content: normalized };
  }

  const frontmatterBlock = normalized.slice(4, endIndex);
  const afterClose = normalized.slice(endIndex + 4);
  const content = afterClose.replace(/^\n+/, "");

  const data: FrontmatterData = {};
  for (const line of frontmatterBlock.split("\n")) {
    const colonIndex = line.indexOf(":");
    if (colonIndex === -1) continue;

    const key = line.slice(0, colonIndex).trim();
    const value = stripQuotes(line.slice(colonIndex + 1));
    if (!value) continue;

    if (
      key === "title" ||
      key === "navTitle" ||
      key === "metaTitle" ||
      key === "description" ||
      key === "image" ||
      key === "imageAlt" ||
      key === "buttonUrl" ||
      key === "buttonLabel"
    ) {
      data[key] = value;
    }
  }

  return { data, content };
}

function extractFirstHeading(markdown: string): string | undefined {
  const match = markdown.match(/^#\s+(.+)$/m);
  return match?.[1]?.trim();
}

export async function getMarkdownPageSlugs(): Promise<string[]> {
  try {
    const entries = await readdir(PAGES_DIR, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".md"))
      .map((entry) => slugifyFilename(entry.name))
      .filter(Boolean);
  } catch {
    return [];
  }
}

export async function getMarkdownPage(
  slug: string,
): Promise<MarkdownPage | null> {
  const normalizedSlug = slugifyFilename(slug);
  if (!normalizedSlug) return null;

  let entries;
  try {
    entries = await readdir(PAGES_DIR, { withFileTypes: true });
  } catch {
    return null;
  }

  const match = entries.find(
    (entry) =>
      entry.isFile() &&
      entry.name.toLowerCase().endsWith(".md") &&
      slugifyFilename(entry.name) === normalizedSlug,
  );

  if (!match) return null;

  const raw = await readFile(join(PAGES_DIR, match.name), "utf-8");
  const { data, content } = parseFrontmatter(raw);

  const title =
    data.title ?? extractFirstHeading(content) ?? formatSlugAsTitle(normalizedSlug);
  const metaTitle = data.metaTitle ?? `${title} - Työleiri.fi`;
  const resolvedImage = data.image
    ? resolvePageImageSrc(normalizedSlug, data.image)
    : undefined;
  const imageMeta = await collectPageImageMetadata(
    normalizedSlug,
    content,
    resolvedImage,
  );

  return {
    slug: normalizedSlug,
    title,
    navTitle: data.navTitle,
    metaTitle,
    description: data.description,
    image: resolvedImage,
    imageAlt: data.imageAlt,
    buttonUrl: data.buttonUrl,
    buttonLabel: data.buttonLabel,
    content,
    imageMeta,
  };
}

export async function getMarkdownPages(): Promise<MarkdownPage[]> {
  const slugs = await getMarkdownPageSlugs();
  const pages = await Promise.all(slugs.map((slug) => getMarkdownPage(slug)));
  return pages
    .filter((page): page is MarkdownPage => page !== null)
    .sort((a, b) =>
      (a.navTitle ?? a.title).localeCompare(b.navTitle ?? b.title, "fi"),
    );
}
