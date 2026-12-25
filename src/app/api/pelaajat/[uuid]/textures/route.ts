import { verifyPlayerUuid } from "@/utils/uuidVerify";
import { NextRequest, NextResponse } from "next/server";
import { PlayerTextures, SignedPlayerUuid } from "@/models";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ uuid: string }> },
) {
  const { uuid } = await context.params;

  if (!uuid) {
    return NextResponse.json({ error: "missing_uuid" }, { status: 400 });
  }

  const verifiedUuid = await verifyPlayerUuid(uuid as SignedPlayerUuid);

  if (!verifiedUuid) {
    return NextResponse.json({ error: "invalid_uuid" }, { status: 400 });
  }

  try {
    const res = await fetch(
      `https://sessionserver.mojang.com/session/minecraft/profile/${verifiedUuid}`,
      {
        headers: {
          "Content-Type": "application/json",
        },
        next: { revalidate: 3600 },
      },
    );

    if (res.status !== 200) {
      return new Response(res.statusText, { status: res.status });
    }

    const responseJson = await res.json();

    const data = JSON.parse(atob(responseJson.properties[0].value ?? ""));

    const skinUrl = data?.textures?.SKIN?.url;
    const capeUrl = data?.textures?.CAPE?.url;

    const playerProfile: PlayerTextures = {
      skin: skinUrl,
      cape: capeUrl,
    };

    return NextResponse.json(playerProfile, {
      status: 200,
      headers: {
        // Browser caches for 1h; CDN/edge can serve stale while revalidating
        "Cache-Control":
          "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "fetch_failed" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
