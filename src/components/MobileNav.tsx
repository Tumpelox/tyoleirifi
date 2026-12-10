"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import valikko from "@/images/menu_background.png";
import { cn } from "@/utils/mergeClasses";

const NAV_LINKS = [
  { href: "/", label: "Etusivu" },
  { href: "/kategoriat", label: "Kategoriat" },
  { href: "/pelaajat", label: "Pelaajat" },
  { href: "https://kartta.työleiri.fi", label: "Kartta" },
];

const MobileNav = () => {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close menu on route change
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Close on Escape key and lock body scroll while open
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      {/* Hamburger toggle button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="mobile-navigation-drawer"
        aria-label={open ? "Sulje valikko" : "Avaa valikko"}
        className="fixed top-4 right-4 z-50 w-11 h-11 aspect-square rounded-sm shadow-lg flex items-center justify-center text-white overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffff39] cursor-pointer"
      >
        <Image
          src={valikko}
          alt=""
          fill
          sizes="44px"
          className="object-cover dark:brightness-50 -z-10"
        />
        <span className="relative w-5 h-4 flex flex-col justify-between">
          <span
            className={cn(
              "block h-0.5 w-full bg-white rounded-full transition-transform duration-200 origin-center",
              open && "translate-y-[7px] rotate-45",
            )}
          />
          <span
            className={cn(
              "block h-0.5 w-full bg-white rounded-full transition-opacity duration-150",
              open && "opacity-0",
            )}
          />
          <span
            className={cn(
              "block h-0.5 w-full bg-white rounded-full transition-transform duration-200 origin-center",
              open && "-translate-y-[7px] -rotate-45",
            )}
          />
        </span>
      </button>

      {/* Backdrop (always mounted for smooth fade-in and fade-out) */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={cn(
          "fixed inset-0 z-40 bg-black/55 backdrop-blur-xs transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          open
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none",
        )}
      />

      {/* Golden-ratio sized aspect-square wooden menu panel */}
      <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none p-4">
        <nav
          id="mobile-navigation-drawer"
          aria-label="Mobiilivalikko"
          aria-hidden={!open}
          className={cn(
            "relative w-[clamp(260px,61.8vw,61.8dvh)] aspect-square rounded-sm shadow-2xl overflow-hidden text-white transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[opacity,transform]",
            open
              ? "opacity-100 scale-100 pointer-events-auto"
              : "opacity-0 scale-90 pointer-events-none",
          )}
        >
          <Image
            src={valikko}
            alt="Valikon taustalla kuva minecraft puusta"
            fill
            sizes="(max-width: 1024px) 62vw, 40vw"
            className="object-cover dark:brightness-50 -z-10"
          />
          <div className="w-full h-full flex flex-col items-center justify-center p-6 gap-4 text-xl sm:text-2xl">
            {NAV_LINKS.map((link) => {
              const isActive =
                link.href === "/"
                  ? pathname === "/"
                  : !link.href.startsWith("http") &&
                    pathname.startsWith(link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  tabIndex={open ? 0 : -1}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "drop-shadow-md py-1 transition-colors hover:text-[#ffff39]",
                    isActive && "text-[#ffff39] font-bold",
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
};

export default MobileNav;
