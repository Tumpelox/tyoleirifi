import "./globals.css";
import { Roboto_Slab } from "next/font/google";
import Image from "next/image";
import light_mode from "@/images/light_mode.png";
import dark_mode from "@/images/dark_mode.png";
import { Viewport } from "next";
import PlausibleProvider from "next-plausible";
import { Suspense } from "react";
import Footer from "@/components/Footer";
import LayoutWrapper from "@/components/LayoutWrapper";

const font = Roboto_Slab({ subsets: ["latin"] });

interface RootLayoutProps {
  children: React.ReactNode;
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1.0,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#503218" },
    { media: "(prefers-color-scheme: dark)", color: "#231912" },
  ],
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <PlausibleProvider src="https://analytics.motunix.fi/js/pa-mq8j4yK0ezZlwqjPDUBZR.js">
      <html lang="fi">
        <head>
          <link
            rel="apple-touch-icon"
            sizes="120x120"
            href="/apple-touch-icon.png"
          />
          <link rel="manifest" href="/site.webmanifest" />
        </head>
        <body className={`${font.className} min-h-dvh flex flex-col`}>
          <Image
            src={light_mode}
            className="light-bg"
            alt="Taustakuvana maisema minecraft maailmasta"
            sizes="(min-width: 808px) 50vw, 100vw"
            style={{
              objectFit: "cover",
              position: "fixed",
              height: "101vh",
              zIndex: "-10",
            }}
          />
          <Image
            src={dark_mode}
            className="dark-bg"
            alt="Taustakuvana maisema minecraft maailmasta"
            sizes="(min-width: 808px) 50vw, 100vw"
            style={{
              objectFit: "cover",
              position: "fixed",
              height: "101vh",
              zIndex: "-10",
            }}
          />

          <div className="flex-1 flex flex-col">
            <Suspense>
              <LayoutWrapper>{children}</LayoutWrapper>
            </Suspense>
          </div>
          <Suspense>
            <Footer />
          </Suspense>
        </body>
      </html>
    </PlausibleProvider>
  );
}
