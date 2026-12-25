import { getPlayerHead } from "@/services/playerProfile";
import { verifyPlayerUuid } from "@/utils/uuidVerify";
import { NextRequest, NextResponse } from "next/server";
import { SignedPlayerUuid } from "@/models";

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
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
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

    const skinUrl = data?.textures?.SKIN?.url || null;

    if (skinUrl === null) {
      return new Response("Player not found", { status: 404 });
    }

    const playerHead = await getPlayerHead(skinUrl);

    if (!playerHead) {
      return new Response("Player head not found", { status: 404 });
    }

    return new Response(playerHead.buffer as ArrayBuffer, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=1800",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "fetch_failed" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
