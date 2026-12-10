import { join, parse } from "https://deno.land/std@0.224.0/path/mod.ts";
import { exists } from "https://deno.land/std@0.224.0/fs/mod.ts";
import { renderBlockIconBase64 } from "./blocks.ts";

// --- ASETUKSET ---

// Listaa tähän purettu Minecraft-versio sekä mahdolliset datapaketit / resource packit.
// Skripti yhdistää näiden data- ja assets-kansiot automaattisesti.
const PACK_ROOTS = [
  "C:/Users/Tumpe/AppData/Roaming/.minecraft/versions/26.4/unpack",
  // "C:/polku/omaan/datapackiin",
];

// Mihin tulokset tallennetaan
const OUTPUT_DIR = "./advancements";
const OUTPUT_LANG_DIR = join("./lang");

// ------------------

interface AdvancementData {
  parrent: string | null;
  frame: "task" | "goal" | "challenge";
  iconId: string | null;
  icon: {
    src: string | null;
    type: "blob" | "url";
  };
  title: string | null;
  description: string | null;
}

/**
 * Purkaa Minecraftin tekstikomponentin (esim. { translate: "..." }, { text: "..." } tai suora merkkijono)
 */
function extractTextComponent(
  component: unknown,
): { key: string; isTranslationKey: boolean } | null {
  if (!component) return null;

  if (typeof component === "string") {
    return { key: component, isTranslationKey: false };
  }

  if (typeof component === "object") {
    const obj = component as Record<string, unknown>;
    if (typeof obj.translate === "string") {
      return { key: obj.translate, isTranslationKey: true };
    }
    if (typeof obj.text === "string") {
      return { key: obj.text, isTranslationKey: false };
    }
  }

  return null;
}

/**
 * Lataa käännöstiedostot kaikista nimiavaruuksista (assets/<namespace>/lang/<lang>.json)
 */
async function loadAllLanguages(
  roots: string[],
  targetLanguages: string[],
): Promise<Record<string, Record<string, string>>> {
  const langData: Record<string, Record<string, string>> = {};
  for (const lang of targetLanguages) {
    langData[lang] = {};
  }

  for (const root of roots) {
    const assetsDir = join(root, "assets");
    if (!(await exists(assetsDir))) continue;

    // Käydään läpi kaikki nimiavaruudet assets-kansiossa (esim. minecraft, oma_paketti, jne.)
    for await (const nsEntry of Deno.readDir(assetsDir)) {
      if (!nsEntry.isDirectory) continue;

      const langDir = join(assetsDir, nsEntry.name, "lang");
      if (!(await exists(langDir))) continue;

      for (const lang of targetLanguages) {
        const langFilePath = join(langDir, `${lang}.json`);
        if (await exists(langFilePath)) {
          try {
            const fileContent = await Deno.readTextFile(langFilePath);
            const json = JSON.parse(fileContent);
            // Yhdistetään käännökset muiden nimiavaruuksien käännöksiin
            Object.assign(langData[lang], json);
            console.log(
              `Ladattu käännökset (${nsEntry.name}): ${langFilePath}`,
            );
          } catch (err) {
            console.error(
              `Virhe luettaessa kielitiedostoa ${langFilePath}:`,
              err,
            );
          }
        }
      }
    }
  }

  return langData;
}

async function main() {
  try {
    await Deno.mkdir(OUTPUT_DIR, { recursive: true });
    await Deno.mkdir(OUTPUT_LANG_DIR, { recursive: true });

    const targetLanguages = ["en_us", "fi_fi"];

    // 1. Ladataan käännökset kaikista nimiavaruuksista ja paketeista
    const langData = await loadAllLanguages(PACK_ROOTS, targetLanguages);
    const outputLangData: Record<string, Record<string, string>> = {};
    for (const lang of targetLanguages) {
      outputLangData[lang] = {};
    }

    // Rakenne: outputData[namespace][categoryName][advancementKey]
    const allOutputData: Record<
      string,
      Record<string, Record<string, AdvancementData>>
    > = {};

    // 2. Käydään läpi kaikki annetut pakettijuuret ja niiden nimiavaruudet
    for (const root of PACK_ROOTS) {
      const dataDir = join(root, "data");
      if (!(await exists(dataDir))) {
        console.warn(`Huom: data-kansiota ei löytynyt polusta: ${dataDir}`);
        continue;
      }

      // Käydään läpi kaikki nimiavaruudet data-kansiossa (esim. "minecraft", "terralith", "oma_datapack")
      for await (const nsEntry of Deno.readDir(dataDir)) {
        if (!nsEntry.isDirectory) continue;

        const namespace = nsEntry.name;
        const advancementsDir = join(dataDir, namespace, "advancement");

        if (!(await exists(advancementsDir))) continue;

        console.log(
          `\nLuetaan nimiavaruutta "${namespace}" hakemistosta: ${advancementsDir}`,
        );

        if (!allOutputData[namespace]) {
          allOutputData[namespace] = {};
        }

        // 3. Käydään läpi advancement-kansion alihakemistot (esim. "story", "nether" tai custom-kategoria)
        for await (const dirEntry of Deno.readDir(advancementsDir)) {
          if (!dirEntry.isDirectory) continue;

          const categoryName = dirEntry.name;
          const subDirPath = join(advancementsDir, categoryName);

          console.log(
            `  Käsitellään kategoriaa: ${namespace}:${categoryName}...`,
          );

          if (!allOutputData[namespace][categoryName]) {
            allOutputData[namespace][categoryName] = {};
          }

          // 4. Käydään läpi JSON-tiedostot alihakemistossa
          for await (const fileEntry of Deno.readDir(subDirPath)) {
            if (!fileEntry.isFile || !fileEntry.name.endsWith(".json")) {
              continue;
            }

            const filePath = join(subDirPath, fileEntry.name);

            try {
              const fileContent = await Deno.readTextFile(filePath);
              const json = JSON.parse(fileContent);
              const fileNameNoExt = parse(fileEntry.name).name;

              // Avain muodostetaan nyt kansion todellisen nimiavaruuden mukaan
              const key = `${namespace}:${categoryName}/${fileNameNoExt}`;

              if (json.display) {
                const iconId =
                  json.display.icon?.item || json.display.icon?.id || null;

                let localTexturePath = null;
                if (iconId) {
                  localTexturePath = await findAndCopyTexture(
                    iconId,
                    PACK_ROOTS,
                  );
                }

                const titleComp = extractTextComponent(json.display.title);
                const descComp = extractTextComponent(json.display.description);

                const title = titleComp?.key ?? null;
                const description = descComp?.key ?? null;

                // Tallennetaan käännökset (tai suorat tekstit) kielitiedostoihin
                for (const lang of targetLanguages) {
                  if (title) {
                    outputLangData[lang][title] = titleComp?.isTranslationKey
                      ? (langData[lang][title] ?? title)
                      : title;
                  }
                  if (description) {
                    outputLangData[lang][description] =
                      descComp?.isTranslationKey
                        ? (langData[lang][description] ?? description)
                        : description;
                  }
                }

                allOutputData[namespace][categoryName][key] = {
                  parrent: json.parent || null,
                  frame: json.display.frame || "task",
                  iconId: iconId,
                  icon: {
                    src: localTexturePath
                      ? `data:image/png;base64, ${localTexturePath}`
                      : null,
                    type: localTexturePath ? "blob" : "url",
                  },
                  title: title,
                  description: description,
                };
              } else {
                console.warn(
                  `    Varoitus: Tiedostolla ei ole display-osaa: ${key}`,
                );
              }
            } catch (err) {
              console.error(`Virhe tiedostossa ${filePath}:`, err);
            }
          }
        }
      }
    }

    // 5. Järjestetään puut ja tallennetaan kategorioiden JSON-tiedostot
    for (const [namespace, categories] of Object.entries(allOutputData)) {
      for (const [categoryName, items] of Object.entries(categories)) {
        if (Object.keys(items).length === 0) continue;

        const sortedNodes = sortMinecraftTree(items);

        const sortedCategoryData = sortedNodes.reduce(
          (acc: Record<string, AdvancementData>, cur) => {
            if (items[cur]) {
              acc[cur] = items[cur];
            }
            return acc;
          },
          {},
        );

        const outputFileName = join(
          OUTPUT_DIR,
          `${namespace}_${categoryName}.json`,
        );
        await Deno.writeTextFile(
          outputFileName,
          JSON.stringify(sortedCategoryData, null, 2),
        );
        console.log(`-> Luotu JSON: ${outputFileName}`);
      }
    }

    // 6. Tallennetaan kielitiedostot
    for (const lang of targetLanguages) {
      const outputLangFile = join(OUTPUT_LANG_DIR, `${lang}.json`);
      await Deno.writeTextFile(
        outputLangFile,
        JSON.stringify(outputLangData[lang], null, 2),
      );
      console.log(`-> Luotu kielitiedosto: ${outputLangFile}`);
    }
  } catch (error) {
    console.error("Odottamaton virhe:", error);
  }
}

// --- APUFUNKTIO: Puun järjestäminen ---
function sortMinecraftTree(items: Record<string, AdvancementData>): string[] {
  const childrenMap: Record<string, string[]> = {};
  const allNodes = new Set<string>(Object.keys(items));
  const childrenNodes = new Set<string>();

  for (const [key, item] of Object.entries(items)) {
    const parent = item.parrent;
    // Huomioidaan vanhempi puurakenteessa vain, jos se kuuluu tähän samaan kategoriaan
    if (parent && items[parent]) {
      if (!childrenMap[parent]) {
        childrenMap[parent] = [];
      }
      childrenMap[parent].push(key);
      childrenNodes.add(key);
    }
  }

  // Juuria voivat olla kaikki solmut, joilla ei ole vanhempaa tässä kategoriassa
  const roots = Array.from(allNodes).filter((node) => !childrenNodes.has(node));

  const depths = new Map<string, number>();
  const queue: string[] = [];

  for (const root of roots) {
    depths.set(root, 0);
    queue.push(root);
  }

  while (queue.length > 0) {
    const current = queue.shift()!;
    const currentDepth = depths.get(current) ?? 0;

    for (const child of childrenMap[current] || []) {
      depths.set(child, currentDepth + 1);
      queue.push(child);
    }
  }

  return Array.from(allNodes).sort((a, b) => {
    const depthA = depths.get(a) ?? 999;
    const depthB = depths.get(b) ?? 999;
    if (depthA !== depthB) {
      return depthA - depthB;
    }
    return b.localeCompare(a);
  });
}

// --- APUFUKTIO: Tekstuurin etsintä kaikista nimiavaruuksista ---
async function findAndCopyTexture(
  namespacedId: string,
  roots: string[],
): Promise<string | null> {
  const [namespace, itemPath] = namespacedId.includes(":")
    ? namespacedId.split(":", 2)
    : ["minecraft", namespacedId];

  for (const root of roots) {
    // 1. Jos tekstuuri on item-kansiossa, käytetään sitä sellaisenaan (2D)
    const itemTexturePath = join(
      root,
      "assets",
      namespace,
      "textures",
      "item",
      `${itemPath}.png`,
    );
    if (await exists(itemTexturePath)) {
      return (await Deno.readFile(itemTexturePath)).toBase64();
    }

    // 2. Jos tekstuuri on block-kansiossa, renderöidään se 3D-palikaksi
    const blockTexturePath = join(
      root,
      "assets",
      namespace,
      "textures",
      "block",
      `${itemPath}.png`,
    );
    if (await exists(blockTexturePath)) {
      return await renderBlockIconBase64(blockTexturePath, { size: 32 });
    }
  }

  return null;
}

if (import.meta.main) {
  main();
}
