"use server";

import { Player } from "@/models";
import { getSorted, SortingFunctions } from "@/utils/sortingFunctions";
import { signPlayerUuid } from "@/utils/uuidVerify";

export const getOnlinePlayers = async () => {
  try {
    const playersResponse = await fetch(
      `${process.env.API_URL}/players/online`,
      {
        headers: {
          Authorization: process.env.API_KEY ?? "",
        },
      },
    );

    if (!playersResponse.ok) {
      return [];
    }

    const players: Player[] = await playersResponse.json();

    return Promise.all(
      players.map(async (p) => ({
        ...p,
        uuid: await signPlayerUuid(p.uuid),
      })),
    );
  } catch (e) {
    console.error("getOnlinePlayers ", e);
    return [];
  }
};

export const getSortedOnlinePlayers = async (
  limit: number | null = null,
  sortFunction: (typeof SortingFunctions)[keyof typeof SortingFunctions] = SortingFunctions.sortPlayersByName,
) => {
  try {
    const players = await getOnlinePlayers();

    const playerProfiles = await Promise.all(
      players.sort(getSorted(sortFunction)).slice(0, limit ?? players.length),
    );

    return playerProfiles.filter((profile) => profile !== null);
  } catch (e) {
    console.log("getOnlinePlayerProfiles ", e);
    return [];
  }
};
