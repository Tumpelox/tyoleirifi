"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import type { MarkdownImageItem } from "@/utils/pageImagePath";

interface LightboxProps {
  images: MarkdownImageItem[];
  activeIndex: number | null;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
}

export default function Lightbox({
  images,
  activeIndex,
  onClose,
  onNavigate,
}: LightboxProps) {
  const isOpen = activeIndex !== null && images[activeIndex] !== undefined;
  const total = images.length;

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      } else if (event.key === "ArrowLeft" && total > 1) {
        onNavigate((activeIndex - 1 + total) % total);
      } else if (event.key === "ArrowRight" && total > 1) {
        onNavigate((activeIndex + 1) % total);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, activeIndex, total, onClose, onNavigate]);

  if (!isOpen || activeIndex === null || typeof document === "undefined") {
    return null;
  }

  const current = images[activeIndex];
  const caption = current.title ?? current.alt;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={caption || "Kuvan esikatselu"}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Sulje esikatselu"
        className="absolute top-4 right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/85 focus-visible:outline-2 focus-visible:outline-white"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M6 6l12 12M18 6L6 18"
          />
        </svg>
      </button>

      {total > 1 && (
        <>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onNavigate((activeIndex - 1 + total) % total);
            }}
            aria-label="Edellinen kuva"
            className="absolute left-3 sm:left-5 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/85 focus-visible:outline-2 focus-visible:outline-white"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </button>

          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onNavigate((activeIndex + 1) % total);
            }}
            aria-label="Seuraava kuva"
            className="absolute right-3 sm:right-5 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/85 focus-visible:outline-2 focus-visible:outline-white"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 5l7 7-7 7"
              />
            </svg>
          </button>
        </>
      )}

      <figure
        className="flex max-h-[90dvh] max-w-5xl flex-col items-center gap-3"
        onClick={(event) => event.stopPropagation()}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={current.src}
          alt={current.alt}
          className="max-h-[78dvh] w-auto max-w-full rounded-md object-contain shadow-2xl"
        />
        {(caption || total > 1) && (
          <figcaption className="flex max-w-2xl flex-col items-center gap-1 text-center text-sm text-white/90">
            {caption && <span>{caption}</span>}
            {total > 1 && (
              <span className="text-xs text-white/60">
                {activeIndex + 1} / {total}
              </span>
            )}
          </figcaption>
        )}
      </figure>
    </div>,
    document.body,
  );
}
