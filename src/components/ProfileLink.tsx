"use client";

import { Player } from "@/models";
import Image from "next/image";
import Link from "next/link";
import PlayerStreak from "./PlayerStreak";
import { cn } from "@/utils/mergeClasses";

const ProfileLink = ({
  player,
  className = "",
  children,
  flex = false,
  online = false,
}: {
  player: Player;
  className?: string;
  children?: React.ReactNode;
  flex?: boolean;
  online?: boolean;
}) => {
  return (
    <Link
      href={`/pelaajat/${player.uuid.split(".")[0]}`}
      title={player.name}
      className={cn(`cursor-pointer relative mb-1`, className)}
    >
      {online && (
        <div
          title="Paikalla"
          className="absolute -translate-y-2 top-1 left-1 px-1 text-xs text-white w-auto border-4 border-emerald-600 bg-emerald-900 rounded-full shadow-sm z-10 flex items-center justify-center"
        >
          Paikalla
        </div>
      )}

      {player.op && flex ? (
        <svg
          className="w-16 absolute top-1 -translate-y-full"
          xmlns="http://www.w3.org/2000/svg"
          fillRule="evenodd"
          fill="#ffcd00"
          strokeLinejoin="round"
          strokeMiterlimit="2"
          clipRule="evenodd"
          viewBox="0 0 488 177"
        >
          <path
            d="M587.695 227.568l-93.33 93.331-84.508-84.508-64.311 64.311-64.325-64.325-84.522 84.522-93.33-93.331h-1.262v176.471h487.27V227.568h-1.682z"
            transform="translate(-102.107 -227.568)"
          ></path>
        </svg>
      ) : (
        <></>
      )}
      <div className="aspect-square w-full h-auto dark:brightness-[0.85] relative flex items-center justify-center overflow-hidden rounded-md">
        <Image
          src={`/api/pelaajat/${player.uuid}/textures/head`}
          unoptimized
          alt={`Pelaajan ${player?.name} kasvot`}
          style={{ imageRendering: "pixelated" }}
          width={80}
          height={80}
          className={cn(
            "w-full h-full object-cover dark:brightness-[0.85] relative z-0 transition-all duration-300 ease-out",
          )}
        />

        <PlayerStreak
          player={player}
          className="absolute -top-2 -right-1 z-20"
        />
      </div>
      {children}
    </Link>
  );
};

export default ProfileLink;
