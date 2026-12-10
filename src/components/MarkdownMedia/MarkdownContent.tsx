"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ComponentPropsWithoutRef,
} from "react";
import Link from "next/link";
import Markdown, { type Components } from "react-markdown";
import type { MarkdownPage } from "@/services/markdownPages"; // Tarkista polku tiedostosi sijainnin mukaan
import {
  type MarkdownImageItem,
  type PageImageMeta,
  resolvePageImageSrc,
} from "@/utils/pageImagePath";
import { parseMarkdownImage } from "@/utils/parseMarkdownImage";
import Lightbox from "./Lightbox";
import MarkdownImageCard, {
  type ImageDisplayVariant,
} from "./MarkdownImageCard";
import remarkImageGallery from "./remarkImageGallery";

interface MarkdownContentProps {
  page: MarkdownPage;
}

const MediaVariantContext = createContext<ImageDisplayVariant>("inline");

function extractOrderedImages(
  slug: string,
  content: string,
  imageMeta: Record<string, PageImageMeta>,
  heroImage?: string,
  heroAlt?: string,
): MarkdownImageItem[] {
  const items: MarkdownImageItem[] = [];

  if (heroImage) {
    const parsedHero = parseMarkdownImage(heroImage, heroAlt ?? "");
    const resolvedHero = resolvePageImageSrc(slug, parsedHero.src);
    const meta = imageMeta[resolvedHero];
    if (!meta || meta.exists) {
      items.push({
        src: resolvedHero,
        alt: parsedHero.alt,
        meta,
      });
    }
  }

  const imageRegex =
    /!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+(?:"([^"]*)"|'([^']*)'))?\s*\)/g;

  for (const match of content.matchAll(imageRegex)) {
    const rawAlt = match[1] ?? "";
    const rawUrl = match[2]?.trim();
    const title = match[3] ?? match[4];
    if (!rawUrl) continue;

    const parsed = parseMarkdownImage(rawUrl, rawAlt);
    const src = resolvePageImageSrc(slug, parsed.src);
    const meta = imageMeta[src];
    if (meta && !meta.exists) continue;

    items.push({ src, alt: parsed.alt, title, meta });
  }

  return items;
}

type DivProps = ComponentPropsWithoutRef<"div"> & {
  "data-markdown-media"?: string;
  "data-media-count"?: string;
};

interface MarkdownImageSlotProps {
  src?: string | Blob;
  alt?: string;
  title?: string;
  slug: string;
  imageMeta: Record<string, PageImageMeta>;
  onOpen: (src: string) => void;
}

function MarkdownImageSlot({
  src,
  alt,
  title,
  slug,
  imageMeta,
  onOpen,
}: MarkdownImageSlotProps) {
  const variant = useContext(MediaVariantContext);
  if (typeof src !== "string" || !src) return null;

  const parsed = parseMarkdownImage(src, alt ?? "");
  const resolvedSrc = resolvePageImageSrc(slug, parsed.src);

  return (
    <MarkdownImageCard
      src={resolvedSrc}
      alt={parsed.alt}
      title={title}
      width={parsed.width}
      height={parsed.height}
      meta={imageMeta[resolvedSrc]}
      variant={variant}
      onOpen={onOpen}
    />
  );
}

export default function MarkdownContent({ page }: MarkdownContentProps) {
  const {
    slug,
    title,
    buttonUrl,
    buttonLabel,
    content,
    imageMeta,
    image: heroImage,
    imageAlt: heroAlt,
  } = page;

  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const lightboxImages = useMemo(
    () => extractOrderedImages(slug, content, imageMeta, heroImage, heroAlt),
    [slug, content, imageMeta, heroImage, heroAlt],
  );

  const openLightboxBySrc = useCallback(
    (src: string) => {
      const index = lightboxImages.findIndex((item) => item.src === src);
      if (index !== -1) {
        setActiveIndex(index);
      }
    },
    [lightboxImages],
  );

  const components = useMemo<Components>(() => {
    const MarkdownDiv = ({
      "data-markdown-media": mediaType,
      "data-media-count": mediaCountRaw,
      children,
      ...rest
    }: DivProps) => {
      if (mediaType !== "group") {
        return <div {...rest}>{children}</div>;
      }

      const count = Number(mediaCountRaw ?? "1");
      if (count <= 1) {
        return (
          <MediaVariantContext.Provider value="single">
            <div>{children}</div>
          </MediaVariantContext.Provider>
        );
      }

      const gridCols =
        count === 2
          ? "grid-cols-1 sm:grid-cols-2"
          : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

      return (
        <MediaVariantContext.Provider value="gallery">
          <div className={`not-prose my-5 grid gap-3 ${gridCols}`}>
            {children}
          </div>
        </MediaVariantContext.Provider>
      );
    };

    return {
      img: ({ src, alt, title }) => (
        <MarkdownImageSlot
          src={src}
          alt={alt}
          title={title}
          slug={slug}
          imageMeta={imageMeta}
          onOpen={openLightboxBySrc}
        />
      ),
      div: MarkdownDiv,
    };
  }, [slug, imageMeta, openLightboxBySrc]);

  const parsedHero = heroImage
    ? parseMarkdownImage(heroImage, heroAlt ?? "")
    : undefined;
  const resolvedHero = parsedHero
    ? resolvePageImageSrc(slug, parsedHero.src)
    : undefined;

  return (
    <>
      {resolvedHero && parsedHero && (
        <MarkdownImageCard
          src={resolvedHero}
          alt={parsedHero.alt}
          width={parsedHero.width}
          height={parsedHero.height}
          meta={imageMeta[resolvedHero]}
          variant="hero"
          onOpen={openLightboxBySrc}
        />
      )}

      <h1 className="mb-4 text-2xl font-bold">{title}</h1>
      {buttonUrl && (
        <Link
          href={buttonUrl}
          className="bg-tumma mb-4 inline-block w-fit rounded-sm px-4 py-2 text-white"
        >
          {buttonLabel ?? "Lataa tiedosto"}
        </Link>
      )}
      <div className="prose max-w-none dark:text-secondary dark:prose-headings:text-secondary dark:prose-strong:text-secondary dark:prose-a:text-secondary">
        <Markdown remarkPlugins={[remarkImageGallery]} components={components}>
          {content}
        </Markdown>
      </div>

      <Lightbox
        images={lightboxImages}
        activeIndex={activeIndex}
        onClose={() => setActiveIndex(null)}
        onNavigate={setActiveIndex}
      />
    </>
  );
}
