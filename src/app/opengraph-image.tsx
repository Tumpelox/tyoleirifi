import { readFile } from "fs/promises";
import { join } from "path";
import sharp from "sharp";

// Pakottaa kuvan generoinnin build-vaiheessa staattiseksi
export const dynamic = "force-static";

// Image metadata
export const alt = "Työleiri.fi";
export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/webp";

export default async function Image() {
  const staticDir = join(process.cwd(), "src", "static_images");

  const [backgroundData, rawLogoData] = await Promise.all([
    readFile(join(staticDir, "light_mode.png")),
    readFile(join(staticDir, "tyoleirifi.png")),
  ]);

  // Skaalataan logo n. 75 % leveydestä (900 px) ja säilytetään kuvasuhde
  const targetLogoWidth = 900;

  const [backgroundBuffer, resizedLogo] = await Promise.all([
    sharp(backgroundData)
      .resize(size.width, size.height, { fit: "cover" })
      .blur(8)
      .png()
      .toBuffer(),
    sharp(rawLogoData)
      .resize({
        width: targetLogoWidth,
        height: 450,
        fit: "inside",
      })
      .png()
      .toBuffer(),
  ]);

  const outputBuffer = await sharp(backgroundBuffer)
    .composite([
      {
        input: resizedLogo,
        gravity: "center",
        blend: "over",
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
