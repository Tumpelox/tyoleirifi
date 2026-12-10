"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ComponentPropsWithoutRef,
} from "react";
import Markdown, { type Components } from "react-markdown";
import {
  type MarkdownImageItem,
  type PageImageMeta,
  resolvePageImageSrc,
} from "@/utils/pageImagePath";
import Lightbox from "./Lightbox";
import MarkdownImageCard, {
  type ImageDisplayVariant,
} from "./MarkdownImageCard";
import remarkImageGallery from "./remarkImageGallery";

interface MarkdownContentProps {
  slug: string;
  content: string;
  imageMeta: Record<string, PageImageMeta>;
  heroImage?: string;
  heroAlt?: string;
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
    const resolvedHero = resolvePageImageSrc(slug, heroImage);
    const meta = imageMeta[resolvedHero];
    if (!meta || meta.exists) {
      items.push({
        src: resolvedHero,
        alt: heroAlt ?? "",
        meta,
      });
    }
  }

  const imageRegex =
    /!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+(?:"([^"]*)"|'([^']*)'))?\s*\)/g;

  for (const match of content.matchAll(imageRegex)) {
    const alt = match[1] ?? "";
    const rawUrl = match[2]?.trim();
    const title = match[3] ?? match[4];
    if (!rawUrl) continue;

    const src = resolvePageImageSrc(slug, rawUrl);
    const meta = imageMeta[src];
    if (meta && !meta.exists) continue;

    items.push({ src, alt, title, meta });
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

  const resolvedSrc = resolvePageImageSrc(slug, src);
  return (
    <MarkdownImageCard
      src={resolvedSrc}
      alt={alt ?? ""}
      title={title}
      meta={imageMeta[resolvedSrc]}
      variant={variant}
      onOpen={onOpen}
    />
  );
}

export default function MarkdownContent({
  slug,
  content,
  imageMeta,
  heroImage,
  heroAlt,
}: MarkdownContentProps) {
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

  const resolvedHero = heroImage ? resolvePageImageSrc(slug, heroImage) : undefined;

  return (
    <>
      {resolvedHero && (
        <MarkdownImageCard
          src={resolvedHero}
          alt={heroAlt ?? ""}
          meta={imageMeta[resolvedHero]}
          variant="hero"
          onOpen={openLightboxBySrc}
        />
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
