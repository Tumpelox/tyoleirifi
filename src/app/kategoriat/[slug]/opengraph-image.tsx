import { getCategoryMetadata } from "../getCategory";
import { readFile } from "fs/promises";
import { join } from "path";
import sharp from "sharp";
import TextToSVG from "text-to-svg";

// Image metadata
export const alt = "Kategoria";
export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/webp";

const fontPath = join(process.cwd(), "src", "fonts", "RobotoSlab-Bold.ttf");
const textToSVG = TextToSVG.loadSync(fontPath);

export async function generateStaticParams() {
  // Palauta kategorioiden slugit, esim:
  // const categories = await getCategories();
  // return categories.map((cat) => ({ slug: cat.slug }));
  return [];
}

function createCategoryNameSvg(categoryName: string): Buffer {
  let fontSize = categoryName.length > 16 ? 48 : 58;
  let textWidth = textToSVG.getMetrics(categoryName, { fontSize }).width;

  const maxCardWidth = 780;
  while (textWidth + 96 > maxCardWidth && fontSize > 32) {
    fontSize -= 2;
    textWidth = textToSVG.getMetrics(categoryName, { fontSize }).width;
  }

  const cardWidth = Math.min(
    maxCardWidth,
    Math.max(360, Math.round(textWidth + 96)),
  );
  const cardHeight = 96;

  const cardX = Math.round((size.width - cardWidth) / 2);
  const cardY = 445;

  const textY = Math.round(cardY + cardHeight / 2 + fontSize * 0.34);

  const textPath = textToSVG.getPath(categoryName, {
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

async function generateCachedCategoryOgImage(
  slug: string,
): Promise<Uint8Array | null> {
  "use cache";

  const staticDir = join(process.cwd(), "src", "static_images");

  const [category, backgroundData, rawLogoData] = await Promise.all([
    getCategoryMetadata(slug),
    readFile(join(staticDir, "light_mode.png")),
    readFile(join(staticDir, "tyoleirifi.png")),
  ]);

  if (!category) {
    return null;
  }

  const logoImage = sharp(rawLogoData);
  const logoMeta = await logoImage.metadata();

  const targetHeight = 64;
  const targetWidth = Math.round(
    targetHeight * ((logoMeta.width ?? 1) / (logoMeta.height ?? 1)),
  );
  const padding = 40;

  const iconBuffer = Buffer.from(
    category.icon.src.split(",")[1].trim(),
    "base64",
  );
  const iconWidth = category.icon.width * 20;
  const iconHeight = category.icon.height * 20;

  const [backgroundBuffer, resizedLogo, iconBufferResized] = await Promise.all([
    sharp(backgroundData)
      .resize(size.width, size.height)
      .blur(8)
      .png()
      .toBuffer(),
    logoImage
      .resize({ width: targetWidth, height: targetHeight, fit: "contain" })
      .png()
      .toBuffer(),
    sharp(iconBuffer)
      .resize({
        width: iconWidth,
        height: iconHeight,
        fit: "fill",
        kernel: sharp.kernel.nearest,
      })
      .png()
      .toBuffer(),
  ]);

  const categoryName = category.title ?? slug;
  const nameOverlay = createCategoryNameSvg(categoryName);

  const iconLeft = Math.round((size.width - iconWidth) / 2);
  const iconTop = Math.max(40, Math.round(240 - iconHeight / 2));

  const outputBuffer = await sharp(backgroundBuffer)
    .composite([
      {
        input: iconBufferResized,
        blend: "over",
        left: iconLeft,
        top: iconTop,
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
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const imageBytes = await generateCachedCategoryOgImage(slug);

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
