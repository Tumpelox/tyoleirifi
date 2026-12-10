"use client";

import Image from "next/image";
import type { PageImageMeta } from "@/utils/pageImagePath";

export type ImageDisplayVariant = "hero" | "single" | "gallery" | "inline";

interface MarkdownImageCardProps {
  src: string;
  alt: string;
  title?: string;
  meta?: PageImageMeta;
  variant?: ImageDisplayVariant;
  onOpen?: (src: string) => void;
}

export default function MarkdownImageCard({
  src,
  alt,
  title,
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

  if (variant === "inline") {
    return (
      <button
        type="button"
        onClick={() => onOpen?.(src)}
        className="inline-block cursor-zoom-in align-middle transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-secondary"
        aria-label={alt ? `Suurenna kuva: ${alt}` : "Suurenna kuva"}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          title={title}
          loading="lazy"
          className="inline max-h-24 w-auto rounded-xs object-contain"
        />
      </button>
    );
  }

  const isGallery = variant === "gallery";
  const isHero = variant === "hero";

  const frameClass = isHero
    ? "relative w-full overflow-hidden rounded-md border border-black/10 bg-black/5 shadow-sm dark:border-white/10 dark:bg-white/5 aspect-video max-h-80"
    : isGallery
      ? "relative w-full overflow-hidden rounded-md border border-black/10 bg-black/5 shadow-sm dark:border-white/10 dark:bg-white/5 aspect-video"
      : "relative w-full overflow-hidden rounded-md border border-black/10 bg-black/5 shadow-sm dark:border-white/10 dark:bg-white/5";

  const imageClass =
    isHero || isGallery
      ? "h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
      : "h-auto max-h-[32rem] w-full object-contain transition duration-300 group-hover:scale-[1.01]";

  const sizes = isGallery
    ? "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
    : "(max-width: 768px) 100vw, 800px";

  const hasKnownDimensions = Boolean(meta?.width && meta?.height);

  return (
    <figure className={isGallery ? "not-prose flex flex-col" : "not-prose my-5 flex flex-col"}>
      <button
        type="button"
        onClick={() => onOpen?.(src)}
        aria-label={alt ? `Suurenna kuva: ${alt}` : "Suurenna kuva"}
        className={`group block w-full cursor-zoom-in text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary ${frameClass}`}
      >
        {hasKnownDimensions ? (
          <Image
            src={src}
            alt={alt}
            width={meta!.width!}
            height={meta!.height!}
            sizes={sizes}
            className={imageClass}
            priority={isHero}
          />
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={src}
            alt={alt}
            loading={isHero ? "eager" : "lazy"}
            className={imageClass}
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
