import Link from "next/link";
import { getMarkdownPages } from "@/services/markdownPages";

const Footer = async () => {
  const pages = await getMarkdownPages();

  if (pages.length === 0) {
    return null;
  }

  return (
    <footer className="w-full px-2 sm:px-4 pt-2 pb-6 flex justify-center relative z-10">
      <div className="w-full max-w-[100rem] rounded-sm bg-white/80 dark:bg-[#0e0e0ed6] backdrop-blur-sm text-tumma dark:text-[#db9c5a] px-6 sm:px-8 py-4 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-6 text-sm">
        <div className="flex items-center gap-2 font-bold tracking-tight">
          <span>Työleiri.fi</span>
        </div>

        <nav
          aria-label="Tietosivut"
          className="flex flex-wrap items-center justify-center sm:justify-end gap-2"
        >
          {pages.map((page) => (
            <Link
              key={page.slug}
              href={`/${page.slug}`}
              className="px-3 py-1 rounded-sm bg-tumma/5 dark:bg-[#db9c5a]/10 hover:bg-tumma/15 dark:hover:bg-[#db9c5a]/20 hover:text-[#8a5219] dark:hover:text-[#ffff39] font-medium transition-colors"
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
