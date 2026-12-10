import { readFile } from "fs/promises";
import { join } from "path";
import sharp from "sharp";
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

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapTitle(
  title: string,
  maxCharsPerLine = 24,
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
      ? 68
      : 82
    : lines.length === 2
      ? 60
      : 50;

  const lineHeight = Math.round(fontSize * 1.25);
  const longestLineChars = Math.max(...lines.map((l) => l.length));

  const estimatedTextWidth = Math.round(longestLineChars * fontSize * 0.56);
  const cardWidth = Math.min(1060, Math.max(520, estimatedTextWidth + 120));
  const cardHeight = lines.length * lineHeight + 90;

  const cardX = Math.round((size.width - cardWidth) / 2);
  const cardY = Math.round((size.height - cardHeight) / 2);

  const totalTextHeight = lines.length * lineHeight;
  const firstLineY = Math.round(
    (size.height - totalTextHeight) / 2 + fontSize * 0.82 + totalTextHeight / 5,
  );

  const tspans = lines
    .map(
      (line, i) =>
        `<tspan x="${size.width / 2}" y="${firstLineY + i * lineHeight}">${escapeXml(line)}</tspan>`,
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
      <text
        font-family="Georgia, 'Times New Roman', serif"
        font-size="${fontSize}"
        font-weight="700"
        fill="#2b1e16"
        text-anchor="middle"
      >
        ${tspans}
      </text>
    </svg>
  `;

  return Buffer.from(svg);
}

// Generoi OG-kuvat valmiiksi jo build-vaiheessa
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

      // --- TÄHÄN KOHTAAN MUUTOS (korvaa aiemmat logo.width / logo.height -rivit) ---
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
      // --- MUUTOS PÄÄTTYY ---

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
// ... escapeXml, wrapTitle ja createTitleCardSvg pysyvät ennallaan ...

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
