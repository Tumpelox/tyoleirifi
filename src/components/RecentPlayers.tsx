"use client";

import { useEffect, useState } from "react";
import { Player } from "@/models";

import { getSortedOnlinePlayers } from "@/services/online";
import { getSortedPlayers } from "@/services/playerProfile";

import PlayerCard from "./PlayerCard";
import { SortingFunctions } from "@/utils/sortingFunctions";

const RecentPlayers = ({
  initialOnlinePlayers,
  initialRecentPlayers,
}: {
  initialOnlinePlayers: Player[];
  initialRecentPlayers: Player[];
}) => {
  const [onlinePlayers, setOnlinePlayers] = useState<Player[]>(
    initialOnlinePlayers.sort(
      (a, b) =>
        new Date(b.lastJoinDate).getTime() - new Date(a.lastJoinDate).getTime(),
    ),
  );

  const [recentPlayers, setRecentPlayers] = useState<Player[]>(
    initialRecentPlayers
      .filter(
        (player) => !initialOnlinePlayers.some((p) => p.uuid === player.uuid),
      )
      .slice(
        0,
        initialRecentPlayers.length - initialOnlinePlayers.length > 16
          ? 16
          : 12,
      ),
  );

  useEffect(() => {
    const fetchPlayers = async () => {
      const onlinePlayers = await getSortedOnlinePlayers(
        null,
        SortingFunctions.sortPlayersByLastPlayed,
      );

      setOnlinePlayers(onlinePlayers);

      const players = await getSortedPlayers(
        null,
        SortingFunctions.sortPlayersByLastPlayed,
      );

      if (players === null) return;

      setRecentPlayers(
        players
          .filter(
            (player) => !onlinePlayers.some((p) => p.uuid === player.uuid),
          )
          .slice(0, players.length - onlinePlayers.length > 16 ? 16 : 12),
      );
    };

    fetchPlayers();

    const interval = setInterval(fetchPlayers, 1000 * 15);

    return () => clearInterval(interval);
  }, []);

  return (
    <>
      {onlinePlayers.length > 0 && (
        <h2 className="text-2xl font-bold">
          Paikalla nyt - {onlinePlayers.length}{" "}
          {onlinePlayers.length === 1 ? "pelaaja" : "pelaajaa"}
        </h2>
      )}
      <div className="grid grid-cols-2 @min-[280px]:grid-cols-3 @md:grid-cols-4 @lg:grid-cols-5 @2xl:grid-cols-6 @4xl:grid-cols-8 gap-4 w-full">
        {onlinePlayers.map((player, index) => {
          return <PlayerCard key={index} player={player} online />;
        })}
      </div>

      <h2 className="text-2xl font-bold">Viimeksi pelanneet</h2>

      <div className="grid grid-cols-2 @min-[280px]:grid-cols-3 @md:grid-cols-4 @lg:grid-cols-5 @2xl:grid-cols-6 @4xl:grid-cols-8 gap-4 w-full">
        {recentPlayers.map((player, index) => {
          return <PlayerCard key={index} player={player} full />;
        })}
      </div>
    </>
  );
};

export default RecentPlayers;
