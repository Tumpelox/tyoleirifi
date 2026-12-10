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

// Generoi kategorioiden OG-kuvat valmiiksi jo build-vaiheessa.
// Vaihda funktion nimi vastaamaan ../getCategory-tiedostosta löytyvää listaavaa funktiota.
export async function generateStaticParams() {
  // Esim. const categories = await getCategories();
  // return categories.map((cat) => ({ slug: cat.slug }));
  return [];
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

function createCategoryNameSvg(categoryName: string): Buffer {
  let fontSize = categoryName.length > 16 ? 48 : 58;
  let textWidth = textToSVG.getMetrics(categoryName, { fontSize }).width;

  // Pienennetään fonttia automaattisesti, jos nimi on erittäin pitkä,
  // jotta kortti ei ulotu oikean alakulman logon päälle (max leveys 780 px)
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

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const [category, { backgroundBuffer, logoOverlay }] = await Promise.all([
    getCategoryMetadata(slug),
    getCachedAssets(),
  ]);

  if (!category) {
    return new Response("Not found", { status: 404 });
  }

  const iconBuffer = Buffer.from(
    category.icon.src.split(",")[1].trim(),
    "base64",
  );

  const iconWidth = category.icon.width * 20;
  const iconHeight = category.icon.height * 20;

  const iconBufferResized = await sharp(iconBuffer)
    .resize({
      width: iconWidth,
      height: iconHeight,
      fit: "fill",
      kernel: sharp.kernel.nearest,
    })
    .png()
    .toBuffer();

  // Muuta tarvittaessa kenttä (esim. category.title), jos objektissa on eri kenttänimi
  const categoryName = category.title ?? slug;
  const nameOverlay = createCategoryNameSvg(categoryName);

  // Keskitetään ikoni yläosaan (keskipiste y = 240) nimikortin yläpuolelle
  const iconLeft = Math.round((size.width - iconWidth) / 2);
  const iconTop = Math.max(40, Math.round(240 - iconHeight / 2));

  const compositeImage = await sharp(backgroundBuffer)
    .composite([
      {
        input: iconBufferResized,
        blend: "over",
        left: iconLeft,
        top: iconTop,
      },
      { input: nameOverlay, blend: "over" },
      { ...logoOverlay, blend: "over" },
    ])
    .webp({ quality: 80 })
    .toBuffer();

  return new Response(compositeImage.buffer as ArrayBuffer, {
    status: 200,
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=3600",
    },
  });
}
