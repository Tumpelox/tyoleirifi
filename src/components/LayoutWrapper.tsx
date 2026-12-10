"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import logo from "@/images/tyoleirifi.png";
import Sidebar from "./Sidebar";
import MobileNav from "./MobileNav";

interface LayoutWrapperProps {
  children: React.ReactNode;
}

const LayoutWrapper = ({ children }: LayoutWrapperProps) => {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const logoLinkRef = useRef<HTMLAnchorElement | null>(null);

  useEffect(() => {
    const el = logoLinkRef.current;
    if (!isHome || !el) return;

    // Prefer compositor-thread CSS Scroll-Driven Animations when supported
    const supportsScrollTimeline =
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("animation-timeline", "scroll()");

    if (supportsScrollTimeline) {
      el.style.transform = "";
      el.style.filter = "";
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReducedMotion) return;

    let rafId = 0;

    const updateLogoStyle = () => {
      rafId = 0;
      const maxScroll = Math.max(280, window.innerHeight * 0.65);
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      const logoScale = 1 - progress * 0.36;
      const logoTranslateY = -progress * 4;
      const shadowAlpha = 0.32 + progress * 0.23;

      el.style.transform = `translate3d(0, ${logoTranslateY.toFixed(2)}px, 0) scale(${logoScale.toFixed(4)})`;
      el.style.filter = `drop-shadow(0 6px 14px rgba(0, 0, 0, ${shadowAlpha.toFixed(2)}))`;
    };

    const handleScroll = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateLogoStyle);
      }
    };

    updateLogoStyle();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });
    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [isHome]);

  if (isHome) {
    return (
      <div className="w-full min-h-dvh flex flex-col items-center">
        <MobileNav />
        {/* Half-sticky logo: uses CSS Scroll-Driven Animations (compositor thread) with rAF DOM fallback */}
        <div className="sticky top-0 z-40 w-full flex justify-center pointer-events-none pt-5 sm:pt-7 pb-6 px-4">
          {/* Subtle top blur & dark tint that fades smoothly into the clear center */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-28 sm:h-36 -z-10 backdrop-blur-[3px] bg-linear-to-b from-black/45 via-black/20 to-transparent"
            style={{
              maskImage:
                "linear-gradient(to bottom, black 0%, rgba(0, 0, 0, 0.7) 45%, transparent 100%)",
              WebkitMaskImage:
                "linear-gradient(to bottom, black 0%, rgba(0, 0, 0, 0.7) 45%, transparent 100%)",
            }}
          />
          <Link
            ref={logoLinkRef}
            href="/"
            className="pointer-events-auto inline-block origin-top will-change-transform logo-scroll-shrink"
          >
            <Image
              src={logo}
              priority
              className="max-h-[3.5rem] sm:max-h-[4.25rem] lg:max-h-[5.25rem] w-auto object-contain brightness-110 dark:brightness-90"
              alt="Minecraft yhteisöpalvelimen logo"
            />
          </Link>
        </div>

        {children}
      </div>
    );
  }

  return (
    <>
      <MobileNav />
      <div
        className="backdrop-blur-sm"
        style={{
          position: "fixed",
          height: "101vh",
          zIndex: "-9",
          width: "100%",
        }}
      />
      <div className="w-full flex flex-col items-center px-2 sm:px-4 py-6 gap-4">
        <Link href="/">
          <Image
            src={logo}
            className="max-h-[3rem] lg:max-h-[5rem] w-auto object-contain brightness-110 dark:brightness-90"
            alt="Minecraft yhteisöpalvelimen logo"
          />
        </Link>

        <div className="w-full h-fit min-h-[calc(100dvh-10rem)] z-10 flex flex-col lg:flex-row lg:justify-center gap-8">
          <Sidebar />
          <main className="@container w-full h-fit min-h-60 py-8 px-8 flex flex-col gap-5 relative rounded-sm bg-white/80 dark:bg-[#0e0e0ed6] backdrop-blur-sm dark:backdrop-grayscale-0 overflow-hidden text-tumma dark:text-[#db9c5a] max-w-7xl">
            {children}
          </main>
        </div>
      </div>
    </>
  );
};

export default LayoutWrapper;
