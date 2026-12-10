import sharp from "npm:sharp@0.33.5";

export interface BlockRenderOptions {
  /** Lopullisen kuvakkeen leveys ja korkeus pikseleinä (oletus: 32) */
  size?: number;
  /** Erikseen määritellyt tekstuurit eri sivuille, jos palikalla on eri ylä-/sivutekstuuri */
  textures?: {
    top?: Uint8Array | string;
    left?: Uint8Array | string;
    right?: Uint8Array | string;
  };
}

/**
 * Luo litteästä Minecraft-palikkatekstuurista kolmiulotteisen isometrisen kuvakkeen (PNG).
 */
export async function renderBlockIcon(
  defaultTexture: Uint8Array | string,
  options: BlockRenderOptions = {},
): Promise<Uint8Array> {
  const size = options.size ?? 32;

  const topInput = options.textures?.top ?? defaultTexture;
  const leftInput = options.textures?.left ?? defaultTexture;
  const rightInput = options.textures?.right ?? defaultTexture;

  // Haetaan tekstuurin leveys ja rajataan neliöksi (esim. animoidut tekstuurit kuten magma/prismarine)
  const meta = await sharp(topInput).metadata();
  const texSize = meta.width ?? 16;

  const prepareFace = async (
    input: Uint8Array | string,
    brightness: number,
  ): Promise<Buffer> => {
    return await sharp(input)
      .extract({ left: 0, top: 0, width: texSize, height: texSize })
      .ensureAlpha()
      .modulate({ brightness })
      .toBuffer();
  };

  // Minecraftin käyttöliittymän suuntavalaistus eri tahkoille
  const [topTex, leftTex, rightTex] = await Promise.all([
    prepareFace(topInput, 1.0), // Yläpinta: 100 % kirkkaus
    prepareFace(leftInput, 0.8), // Vasen sivu: 80 % kirkkaus
    prepareFace(rightInput, 0.6), // Oikea sivu: 60 % kirkkaus
  ]);

  // Isometrisen projektion mittasuhteet (2:1 pikselisuhde pitää reunat terävinä)
  const dx = Math.floor(size * 0.44); // Puolikas leveys
  const dy = Math.floor(dx * 0.5); // Yläpinnan pystysuuntainen nousu
  const h = Math.round(dx * 1.12); // Pystysärmän korkeus

  const totalWidth = dx * 2;
  const totalHeight = dy * 2 + h;

  // Keskitetään kuutio lopulliselle kuvapohjalle
  const offsetX = Math.floor((size - totalWidth) / 2);
  const offsetY = Math.floor((size - totalHeight) / 2);

  const affineOptions = {
    background: { r: 0, g: 0, b: 0, alpha: 0 },
    interpolator: sharp.interpolators.nearest,
  };

  // 1. Yläpinta (vinoneliö)
  const topFace = await sharp(topTex)
    .affine(
      [
        [dx / texSize, -dx / texSize],
        [dy / texSize, dy / texSize],
      ],
      affineOptions,
    )
    .toBuffer();

  // 2. Vasen etusivu (suunnikas)
  const leftFace = await sharp(leftTex)
    .affine(
      [
        [dx / texSize, 0],
        [dy / texSize, h / texSize],
      ],
      affineOptions,
    )
    .toBuffer();

  // 3. Oikea etusivu (suunnikas)
  const rightFace = await sharp(rightTex)
    .affine(
      [
        [dx / texSize, 0],
        [-dy / texSize, h / texSize],
      ],
      affineOptions,
    )
    .toBuffer();

  // Yhdistetään tahkot läpinäkyvälle pohjalle
  const outputBuffer = await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([
      { input: topFace, left: offsetX, top: offsetY },
      { input: leftFace, left: offsetX, top: offsetY + dy },
      { input: rightFace, left: offsetX + dx, top: offsetY + dy },
    ])
    .png()
    .toBuffer();

  return new Uint8Array(outputBuffer);
}

/**
 * Apufunktio, joka palauttaa valmiin Base64-merkkijonon suoraan JSON-tiedostoa varten.
 */
export async function renderBlockIconBase64(
  defaultTexture: Uint8Array | string,
  options?: BlockRenderOptions,
): Promise<string> {
  const pngBytes = await renderBlockIcon(defaultTexture, options);
  return pngBytes.toBase64();
}
