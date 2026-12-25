import { SignedPlayerUuid } from "@/models";

const encoder = new TextEncoder();

let cachedSecret: string | undefined;
let cachedSignKey: Promise<CryptoKey> | undefined;
let cachedVerifyKey: Promise<CryptoKey> | undefined;

const getHmacKey = (usage: "sign" | "verify"): Promise<CryptoKey> => {
  const secret = process.env.PLAYER_SIGNING_SECRET;
  if (!secret) {
    throw new Error("Missing PLAYER_SIGNING_SECRET");
  }

  if (cachedSecret !== secret) {
    cachedSecret = secret;
    cachedSignKey = undefined;
    cachedVerifyKey = undefined;
  }

  if (usage === "sign") {
    cachedSignKey ??= crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    return cachedSignKey;
  }

  cachedVerifyKey ??= crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  return cachedVerifyKey;
};

const toBase64Url = (bytes: Uint8Array): string => {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(
      bytes.buffer,
      bytes.byteOffset,
      bytes.byteLength,
    ).toString("base64url");
  }
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
};

const fromBase64UrlToBytes = (input: string): Uint8Array<ArrayBuffer> => {
  if (typeof Buffer !== "undefined") {
    const buf = Buffer.from(input, "base64url");
    const out = new Uint8Array(new ArrayBuffer(buf.byteLength));
    out.set(buf);
    return out;
  }
  const padded = input
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(input.length / 4) * 4, "=");
  const binary = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
};

export const signPlayerUuid = async (
  playerUuid: string,
): Promise<SignedPlayerUuid> => {
  const key = await getHmacKey("sign");
  const sigBuffer = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(playerUuid),
  );
  return `${playerUuid}.${toBase64Url(new Uint8Array(sigBuffer))}` as SignedPlayerUuid;
};

export const verifyPlayerUuid = async (
  signedUuid: SignedPlayerUuid,
): Promise<string | null> => {
  const dotIndex = signedUuid.indexOf(".");
  if (dotIndex <= 0 || signedUuid.indexOf(".", dotIndex + 1) !== -1) {
    return null;
  }

  const playerUuid = signedUuid.slice(0, dotIndex);
  const encodedSig = signedUuid.slice(dotIndex + 1);

  let key: CryptoKey;
  try {
    key = await getHmacKey("verify");
  } catch {
    return null;
  }

  const sigBytes = fromBase64UrlToBytes(encodedSig);
  const validSig = await crypto.subtle.verify(
    "HMAC",
    key,
    sigBytes,
    encoder.encode(playerUuid),
  );
  if (!validSig) return null;

  return playerUuid;
};
