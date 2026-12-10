export interface ParsedMarkdownImage {
  src: string;
  alt: string;
  width?: number;
  height?: number;
}

export function parseMarkdownImage(
  rawSrc: string = "",
  rawAlt: string = "",
): ParsedMarkdownImage {
  let src = rawSrc.trim();
  let alt = rawAlt;
  let width: number | undefined;
  let height: number | undefined;

  // 1. Parsitaan mahdolliset URL-parametrit (?w=800&h=600 tai ?width=800&height=600)
  const queryIndex = src.indexOf("?");
  if (queryIndex !== -1) {
    const basePath = src.slice(0, queryIndex);
    const params = new URLSearchParams(src.slice(queryIndex + 1));

    const w = params.get("w") ?? params.get("width");
    const h = params.get("h") ?? params.get("height");

    if (w && !Number.isNaN(Number(w))) width = Number(w);
    if (h && !Number.isNaN(Number(h))) height = Number(h);

    params.delete("w");
    params.delete("width");
    params.delete("h");
    params.delete("height");

    const remainingQuery = params.toString();
    src = remainingQuery ? `${basePath}?${remainingQuery}` : basePath;
  }

  // 2. Parsitaan alt-tekstin lopusta koko (esim. "Kuvaus | 800x600" tai "Kuvaus =800x600")
  const altSizeMatch = alt.match(
    /^(.*?)\s*(?:\||=)\s*(\d+)\s*[xX×]\s*(\d+)\s*$/,
  );
  if (altSizeMatch) {
    alt = altSizeMatch[1].trim();
    width = Number(altSizeMatch[2]);
    height = Number(altSizeMatch[3]);
  }

  return { src, alt, width, height };
}
