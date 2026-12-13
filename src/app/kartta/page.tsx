import defaultMetadata from "@/app/metadata";
import { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  ...defaultMetadata,
  title: "Työleiri.fi - Kartta",
  description: "Tutustu servun karttaan ja rakennelmiin.",
  openGraph: {
    ...defaultMetadata.openGraph,
    title: "Työleiri.fi - Kartta",
    description: "Tutustu servun karttaan ja rakennelmiin.",
  },
  twitter: {
    ...defaultMetadata.twitter,
    title: "Työleiri.fi - Kartta",
    description: "Tutustu servun karttaan ja rakennelmiin.",
  },
};
<iframe
  src="https://kartta.työleiri.fi/"
  className="w-[calc(100%+var(--spacing)*8)] sm:w-[calc(100%+var(--spacing)*12)] lg:w-[calc(100%+var(--spacing)*16)] h-screen -m-4 sm:-m-6 lg:-m-8"
  title="Työleiri.fi - Kartta"
/>;

export default async function Home() {
  return (
    <div className="relative w-[calc(100%+var(--spacing)*8)] sm:w-[calc(100%+var(--spacing)*12)] lg:w-[calc(100%+var(--spacing)*16)] h-screen max-h-[calc(100svh-var(--spacing)*24)] md:max-h-[calc(100vh-var(--spacing)*26)] lg:max-h-[calc(100vh-var(--spacing)*34)] -m-4 sm:-m-6 lg:-m-8 flex flex-col">
      <div className="flex justify-end items-center">
        <div className="absolute top-16 sm:top-12 right-4 rounded-sm bg-white/80 dark:bg-[#0e0e0ed6] backdrop-blur-sm">
          <Link
            href="https://kartta.työleiri.fi"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex gap-4 items-center px-3 py-1 rounded-sm bg-tumma/5 dark:bg-[#db9c5a]/10 hover:bg-tumma/15 dark:hover:bg-[#db9c5a]/20 hover:text-[#8a5219] dark:hover:text-[#ffff39] font-medium transition-colors cursor-pointer"
          >
            <span>Avaa kartta uuteen ikkunaan</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
              <polyline points="15 3 21 3 21 9"></polyline>
              <line x1="10" y1="14" x2="21" y2="3"></line>
            </svg>
          </Link>
        </div>
      </div>

      <iframe
        src="https://kartta.työleiri.fi"
        title="Työleiri.fi 3D Kartta"
        className="w-full h-full"
        loading="lazy"
        allowFullScreen
      ></iframe>
    </div>
  );
}
