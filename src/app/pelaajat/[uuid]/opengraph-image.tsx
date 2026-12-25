import { UUID } from "@/models";
import { getPlayerHead, getPlayerTextures } from "@/services/playerProfile";
import { readFile } from "fs/promises";
import { join } from "path";
import sharp from "sharp";
import TextToSVG from "text-to-svg";
import { getPlayer } from "@/services/playerData";

// Image metadata
export const alt = "Pelaajan profiilikuva";
export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/webp";

const fontPath = join(process.cwd(), "src", "fonts", "RobotoSlab-Bold.ttf");
const textToSVG = TextToSVG.loadSync(fontPath);

function createPlayerNameSvg(playerName: string): Buffer {
  const fontSize = playerName.length > 14 ? 48 : 58;
  const textWidth = textToSVG.getMetrics(playerName, { fontSize }).width;

  const cardWidth = Math.min(780, Math.max(360, Math.round(textWidth + 96)));
  const cardHeight = 96;

  const cardX = Math.round((size.width - cardWidth) / 2);
  const cardY = 445;

  const textY = Math.round(cardY + cardHeight / 2 + fontSize * 0.34);

  const textPath = textToSVG.getPath(playerName, {
    x: size.width / 2,
    y: textY,
    fontSize,
    anchor: "center baseline",
    attributes: { fill: "#2b1e16" },
  });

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
      ${textPath}
    </svg>
  `;

  return Buffer.from(svg);
}

async function generateCachedPlayerOgImage(
  uuid: string,
): Promise<Uint8Array | null> {
  "use cache";

  const player = await getPlayer(uuid as UUID);

  if (!player || !player.uuid) {
    return null;
  }

  const textures = await getPlayerTextures(player?.uuid);

  if (!textures?.skin) {
    return null;
  }

  const staticDir = join(process.cwd(), "src", "static_images");

  const [playerHead, backgroundData, rawLogoData] = await Promise.all([
    getPlayerHead(textures?.skin),
    readFile(join(staticDir, "light_mode.png")),
    readFile(join(staticDir, "tyoleirifi.png")),
  ]);

  if (!playerHead) {
    return null;
  }

  const logoImage = sharp(rawLogoData);
  const logoMeta = await logoImage.metadata();

  const targetHeight = 64;
  const targetWidth = Math.round(
    targetHeight * ((logoMeta.width ?? 1) / (logoMeta.height ?? 1)),
  );
  const padding = 40;
  const headSize = 300;

  const [resizedPlayerHead, backgroundBuffer, resizedLogo] = await Promise.all([
    sharp(playerHead)
      .resize({
        width: headSize,
        height: headSize,
        fit: "fill",
        kernel: sharp.kernel.nearest,
      })
      .png()
      .toBuffer(),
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

  const playerName = player.name ?? uuid;
  const nameOverlay = createPlayerNameSvg(playerName);

  const outputBuffer = await sharp(backgroundBuffer)
    .composite([
      {
        input: resizedPlayerHead,
        blend: "over",
        left: Math.round((size.width - headSize) / 2),
        top: 90,
      },
      { input: nameOverlay, blend: "over" },
      {
        input: resizedLogo,
        blend: "over",
        left: size.width - targetWidth - padding,
        top: size.height - targetHeight - padding,
      },
    ])
    .webp({ nearLossless: true, quality: 90 })
    .toBuffer();

  return new Uint8Array(outputBuffer);
}

export default async function Image({
  params,
}: {
  params: Promise<{ uuid: string }>;
}) {
  const { uuid } = await params;
  const imageBytes = await generateCachedPlayerOgImage(uuid);

  if (!imageBytes) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(imageBytes.buffer as ArrayBuffer, {
    status: 200,
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=3600",
    },
  });
}
