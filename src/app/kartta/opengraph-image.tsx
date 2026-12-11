import { readFile } from "fs/promises";
import { join } from "path";
import sharp from "sharp";
import TextToSVG from "text-to-svg";

// Pakottaa kuvan generoinnin build-vaiheessa staattiseksi
export const dynamic = "force-static";

// Image metadata
export const alt = "Haastekategoriat - Työleiri.fi";
export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/webp";

const fontPath = join(process.cwd(), "src", "fonts", "RobotoSlab-Bold.ttf");
const textToSVG = TextToSVG.loadSync(fontPath);

export default async function Image() {
  const staticDir = join(process.cwd(), "src", "static_images");

  // Vaihda "bundle.png" vastaamaan kuvatiedostosi nimeä
  const [backgroundData, rawIconData] = await Promise.all([
    readFile(join(staticDir, "light_mode.png")),
    readFile(join(staticDir, "bundle.png")),
  ]);

  const title = "Haastekategoriat";
  const fontSize = 90;
  const textMetrics = textToSVG.getMetrics(title, { fontSize });

  // Kortin ja sisällön mitat
  const cardWidth = 1020;
  const cardHeight = 220;
  const cardX = Math.round((size.width - cardWidth) / 2);
  const cardY = Math.round((size.height - cardHeight) / 2);

  const iconHeight = 132;
  const iconMeta = await sharp(rawIconData).metadata();
  const iconWidth = Math.round(
    iconHeight * ((iconMeta.width ?? 1) / (iconMeta.height ?? 1)),
  );
  const gap = 32;

  // Keskitetään tekstin ja ikonin yhdistelmä vaakasuunnassa
  const contentWidth = textMetrics.width + gap + iconWidth;
  const contentStartX = Math.round((size.width - contentWidth) / 2);

  const textY = Math.round(size.height / 2 + fontSize * 0.34);
  const iconLeft = Math.round(contentStartX + textMetrics.width + gap);
  const iconTop = Math.round((size.height - iconHeight) / 2);

  const textPath = textToSVG.getPath(title, {
    x: contentStartX,
    y: textY,
    fontSize,
    anchor: "left baseline",
    attributes: { fill: "#2b1e16" },
  });

  const cardSvg = Buffer.from(`
    <svg width="${size.width}" height="${size.height}" xmlns="http://www.w3.org/2000/svg">
      <rect
        x="${cardX}"
        y="${cardY}"
        width="${cardWidth}"
        height="${cardHeight}"
        rx="16"
        ry="16"
        fill="rgba(255, 255, 255, 0.92)"
      />
      ${textPath}
    </svg>
  `);

  const [backgroundBuffer, resizedIcon] = await Promise.all([
    sharp(backgroundData)
      .resize(size.width, size.height, { fit: "cover" })
      .blur(8)
      .png()
      .toBuffer(),
    sharp(rawIconData)
      .resize({
        width: iconWidth,
        height: iconHeight,
        fit: "inside",
        kernel: sharp.kernel.nearest,
      })
      .png()
      .toBuffer(),
  ]);

  const outputBuffer = await sharp(backgroundBuffer)
    .composite([
      { input: cardSvg, blend: "over" },
      {
        input: resizedIcon,
        blend: "over",
        left: iconLeft,
        top: iconTop,
      },
    ])
    .webp({ nearLossless: true, quality: 90 })
    .toBuffer();

  return new Response(new Uint8Array(outputBuffer), {
    status: 200,
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
