import Link from "next/link";
import { getMarkdownPages } from "@/services/markdownPages";

const Footer = async () => {
  const pages = await getMarkdownPages();

  if (pages.length === 0) {
    return null;
  }

  return (
    <footer className="w-full px-2 sm:px-4 pb-6 flex justify-center relative z-10">
      <div className="w-full max-w-7xl rounded-sm bg-white/80 dark:bg-[#0e0e0ed6] backdrop-blur-sm text-tumma dark:text-[#db9c5a] px-6 py-4 shadow-lg flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm">
        <span className="font-semibold opacity-80">Tietosivut</span>
        <nav aria-label="Tietosivut" className="flex flex-wrap gap-x-5 gap-y-2">
          {pages.map((page) => (
            <Link
              key={page.slug}
              href={`/${page.slug}`}
              className="hover:underline hover:text-[#8a5219] dark:hover:text-[#ffff39] transition-colors"
            >
              {page.navTitle ?? page.title}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
};

export default Footer;
