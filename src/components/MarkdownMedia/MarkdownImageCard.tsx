"use client";

import Image from "next/image";
import type { PageImageMeta } from "@/utils/pageImagePath";

export type ImageDisplayVariant = "hero" | "single" | "gallery" | "inline";

const ALLOWED_IMAGE_HOSTS = new Set([
  "storage.googleapis.com",
  // Lisää tänne muut next.config-tiedostossa sallitut verkkotunnukset
]);

function isAllowedNextImageSrc(src: string): boolean {
  if (!src || src.startsWith("data:") || src.startsWith("blob:")) {
    return false;
  }

  if (src.startsWith("/") && !src.startsWith("//")) {
    return true;
  }

  try {
    const parsed = new URL(src);
    return (
      (parsed.protocol === "https:" || parsed.protocol === "http:") &&
      ALLOWED_IMAGE_HOSTS.has(parsed.hostname)
    );
  } catch {
    return false;
  }
}

interface MarkdownImageCardProps {
  src: string;
  alt: string;
  title?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  category?: string;
  width?: number;
  height?: number;
  meta?: PageImageMeta;
  variant?: ImageDisplayVariant;
  onOpen?: (src: string) => void;
}

export default function MarkdownImageCard({
  src,
  alt,
  title,
  heroTitle,
  heroSubtitle,
  category,
  width,
  height,
  meta,
  variant = "single",
  onOpen,
}: MarkdownImageCardProps) {
  if (meta && !meta.exists) {
    return (
      <figure className="not-prose my-4 rounded-md border border-dashed border-black/25 bg-black/5 px-4 py-6 text-center text-sm text-black/65 dark:border-white/25 dark:bg-white/5 dark:text-white/65">
        <p className="font-medium">Kuvaa ei löytynyt</p>
        <p className="mt-1 break-all font-mono text-xs opacity-80">{src}</p>
        {alt && <p className="mt-1 text-xs italic">{alt}</p>}
      </figure>
    );
  }

  const resolvedWidth = width ?? meta?.width;
  const resolvedHeight = height ?? meta?.height;
  const hasKnownDimensions = Boolean(resolvedWidth && resolvedHeight);
  const isAllowedSource = isAllowedNextImageSrc(src);

  // NÄYTTÄVÄ HERO-BANNERI (saumaton häivytys kortin taustaan)
  if (variant === "hero") {
    return (
      <header className="not-prose relative -mx-4 sm:-mx-6 lg:-mx-8 -mt-4 sm:-mt-6 lg:-mt-8 mb-5 overflow-hidden rounded-t-sm">
        <div className="group relative h-[calc(var(--spacing)*52)] w-full [mask-image:linear-gradient(to_bottom,black_75%,transparent_100%)] sm:h-[calc(var(--spacing)*80)] md:h-[calc(var(--spacing)*96)] lg:h-[calc(var(--spacing)*108)] xl:h-[calc(var(--spacing)*120)]">
          {isAllowedSource ? (
            <Image
              src={src}
              alt={alt}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 1024px"
              className="object-cover object-center transition duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={src}
              alt={alt}
              loading="eager"
              className="h-full w-full object-cover object-center transition duration-500 group-hover:scale-[1.03]"
            />
          )}
        </div>

        {/* Suurennuskuvake oikeassa yläkulmassa */}
        {onOpen && (
          <button
            type="button"
            onClick={() => onOpen(src)}
            aria-label={
              alt ? `Suurenna kansikuva: ${alt}` : "Suurenna kansikuva"
            }
            className="absolute top-3.5 right-3.5 z-10 flex h-9 w-9 cursor-zoom-in items-center justify-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-md transition hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <circle cx="11" cy="11" r="7" />
              <path strokeLinecap="round" d="M21 21l-4.35-4.35M11 8v6M8 11h6" />
            </svg>
          </button>
        )}

        {/* Otsikko ja kategoria alareunassa */}
        {(category || heroTitle || heroSubtitle) && (
          <div className="relative z-10 -mt-12 flex flex-col justify-end px-6 pb-2 sm:-mt-16 sm:px-8">
            {category && (
              <span className="mb-2.5 inline-flex w-fit items-center rounded-md border border-amber-700/25 bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold tracking-wider text-amber-950 uppercase backdrop-blur-xs">
                {category}
              </span>
            )}

            {heroTitle && (
              <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl md:text-4xl">
                {heroTitle}
              </h1>
            )}

            {heroSubtitle && (
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-neutral-700 sm:text-base">
                {heroSubtitle}
              </p>
            )}
          </div>
        )}
      </header>
    );
  }

  if (variant === "inline") {
    const canOptimizeInline = isAllowedSource && hasKnownDimensions;

    return (
      <button
        type="button"
        onClick={() => onOpen?.(src)}
        className="inline-block cursor-zoom-in align-middle transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-secondary"
        aria-label={alt ? `Suurenna kuva: ${alt}` : "Suurenna kuva"}
      >
        {canOptimizeInline ? (
          <Image
            src={src}
            alt={alt}
            title={title}
            width={resolvedWidth!}
            height={resolvedHeight!}
            sizes="96px"
            className="inline max-h-24 w-auto rounded-xs object-contain"
          />
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={src}
            alt={alt}
            title={title}
            loading="lazy"
            className="inline max-h-24 w-auto rounded-xs object-contain"
          />
        )}
      </button>
    );
  }

  // YHTENÄINEN TYYLI SEKÄ SINGLE- ETTÄ GALLERY-KUVILLE
  const isGallery = variant === "gallery";

  const sizes = isGallery
    ? "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
    : "(max-width: 768px) 100vw, 900px";

  const imageClass =
    "object-cover transition duration-300 group-hover:scale-[1.02]";

  return (
    <figure
      className={
        isGallery ? "not-prose flex flex-col" : "not-prose my-5 flex flex-col"
      }
    >
      <button
        type="button"
        onClick={() => onOpen?.(src)}
        aria-label={alt ? `Suurenna kuva: ${alt}` : "Suurenna kuva"}
        className="group relative block aspect-video w-full cursor-zoom-in overflow-hidden rounded-md text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary"
      >
        {isAllowedSource ? (
          <Image
            src={src}
            alt={alt}
            fill
            sizes={sizes}
            className={imageClass}
          />
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={src}
            alt={alt}
            loading="lazy"
            className={`h-full w-full ${imageClass}`}
          />
        )}

        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 bottom-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-black/55 text-white opacity-0 shadow-xs transition duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
          >
            <circle cx="11" cy="11" r="7" />
            <path strokeLinecap="round" d="M21 21l-4.35-4.35M11 8v6M8 11h6" />
          </svg>
        </span>
      </button>

      {title && (
        <figcaption className="mt-2 text-center text-xs text-black/70 dark:text-secondary/80">
          {title}
        </figcaption>
      )}
    </figure>
  );
}
