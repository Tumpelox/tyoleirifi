import { readFile } from "fs/promises";
import { join } from "path";
import sharp from "sharp";
import TextToSVG from "text-to-svg";
import {
  getMarkdownPage,
  getMarkdownPageSlugs,
} from "@/services/markdownPages";
import { resolvePageImageSrc } from "@/utils/pageImagePath";

export const alt = "Sivun esikatselukuva";
export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/webp";

// Ladataan staattinen Roboto Slab Bold -fontti muistiin.
// join(process.cwd(), ...) varmistaa, että Vercel sisällyttää tiedoston serverless-pakettiin.
const fontPath = join(process.cwd(), "src", "fonts", "RobotoSlab-Bold.ttf");
const textToSVG = TextToSVG.loadSync(fontPath);

function wrapTitle(
  title: string,
  maxCharsPerLine = 22,
  maxLines = 3,
): string[] {
  const words = title.trim().split(/\s+/);
  const lines: string[] = [];
  let currentLine = "";

  for (const word of words) {
    const candidate = currentLine ? `${currentLine} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      currentLine = candidate;
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
      if (lines.length === maxLines) break;
    }
  }

  if (currentLine && lines.length < maxLines) {
    lines.push(currentLine);
  }

  if (
    lines.length === maxLines &&
    words.join(" ").length > lines.join(" ").length
  ) {
    lines[maxLines - 1] =
      `${lines[maxLines - 1].slice(0, maxCharsPerLine - 1)}…`;
  }

  return lines;
}

function createTitleCardSvg(title: string): Buffer {
  const lines = wrapTitle(title);
  const isSingleLine = lines.length === 1;

  const fontSize = isSingleLine
    ? title.length > 18
      ? 64
      : 78
    : lines.length === 2
      ? 58
      : 48;

  const lineHeight = Math.round(fontSize * 1.28);

  // Lasketaan todellinen tekstin leveys Roboto Slabin metriikoilla
  const lineWidths = lines.map(
    (line) => textToSVG.getMetrics(line, { fontSize }).width,
  );
  const maxTextWidth = Math.max(...lineWidths, 0);

  const cardWidth = Math.min(
    1080,
    Math.max(520, Math.round(maxTextWidth + 120)),
  );
  const cardHeight = lines.length * lineHeight + 90;

  const cardX = Math.round((size.width - cardWidth) / 2);
  const cardY = Math.round((size.height - cardHeight) / 2);

  const totalTextHeight = lines.length * lineHeight;
  const firstLineY = Math.round(
    (size.height - totalTextHeight) / 2 + fontSize * 0.82 + totalTextHeight / 5,
  );

  const textPaths = lines
    .map((line, i) =>
      textToSVG.getPath(line, {
        x: size.width / 2,
        y: firstLineY + i * lineHeight,
        fontSize,
        anchor: "center baseline",
        attributes: { fill: "#2b1e16" },
      }),
    )
    .join("");

  const svg = `
    <svg width="${size.width}" height="${size.height}" xmlns="http://www.w3.org/2000/svg">
      <rect
        x="${cardX}"
        y="${cardY}"
        width="${cardWidth}"
        height="${cardHeight}"
        rx="14"
        ry="14"
        fill="rgba(255, 255, 255, 0.92)"
      />
      ${textPaths}
    </svg>
  `;

  return Buffer.from(svg);
}

export async function generateStaticParams() {
  const slugs = await getMarkdownPageSlugs();
  return slugs.map((slug) => ({ slug }));
}

let cachedAssetsPromise: Promise<{
  backgroundBuffer: Buffer;
  logoOverlay: { input: Buffer; left: number; top: number };
}> | null = null;

function getCachedAssets() {
  if (!cachedAssetsPromise) {
    cachedAssetsPromise = (async () => {
      const staticDir = join(process.cwd(), "src", "static_images");

      const [backgroundData, rawLogoData] = await Promise.all([
        readFile(join(staticDir, "2025.png")),
        readFile(join(staticDir, "tyoleirifi.png")),
      ]);

      const logoImage = sharp(rawLogoData);
      const logoMeta = await logoImage.metadata();

      const targetHeight = 64;
      const targetWidth = Math.round(
        targetHeight * ((logoMeta.width ?? 1) / (logoMeta.height ?? 1)),
      );
      const padding = 40;

      const [backgroundBuffer, resizedLogo] = await Promise.all([
        sharp(backgroundData)
          .resize(size.width, size.height)
          .blur(8)
          .png()
          .toBuffer(),
        logoImage
          .resize({ width: targetWidth, height: targetHeight, fit: "contain" })
          .png()
          .toBuffer(),
      ]);

      return {
        backgroundBuffer,
        logoOverlay: {
          input: resizedLogo,
          left: size.width - targetWidth - padding,
          top: size.height - targetHeight - padding,
        },
      };
    })();
  }
  return cachedAssetsPromise;
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await getMarkdownPage(slug);

  if (!page) {
    return new Response("Not found", { status: 404 });
  }

  const { backgroundBuffer, logoOverlay } = await getCachedAssets();
  let outputBuffer: Buffer | null = null;

  if (page.image) {
    try {
      const resolvedSrc = resolvePageImageSrc(slug, page.image);
      const imagePath = join(
        process.cwd(),
        "public",
        resolvedSrc.replace(/^\/+/, ""),
      );
      const headerData = await readFile(imagePath);

      outputBuffer = await sharp(headerData)
        .resize(size.width, size.height, { fit: "cover", position: "center" })
        .composite([{ ...logoOverlay, blend: "over" }])
        .webp({ quality: 82 })
        .toBuffer();
    } catch {
      outputBuffer = null;
    }
  }

  if (!outputBuffer) {
    const titleCardOverlay = createTitleCardSvg(page.title);

    outputBuffer = await sharp(backgroundBuffer)
      .composite([
        { input: titleCardOverlay, blend: "over" },
        { ...logoOverlay, blend: "over" },
      ])
      .webp({ quality: 82 })
      .toBuffer();
  }

  return new Response(outputBuffer.buffer as ArrayBuffer, {
    status: 200,
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=3600",
    },
  });
}
