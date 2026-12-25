type Brand<K, T> = K & { __brand: T };

type UUID = Brand<string, "uuid">;

export type SignedPlayerUuid = `${UUID}.${string}` & {
  readonly __brand?: "SignedPlayerUuid";
};

export interface Player {
  uuid: SignedPlayerUuid;
  op: boolean;
  lastJoinDate: string;
  lastPlayDate: string;
  currentStreak: number;
  longestStreak: number;
  playTime: number;
  name: string;
}

export interface PlayerTextures {
  skin: string | null;
  cape: string | null;
}

export interface PlayerData {
  uuid: SignedPlayerUuid;
  key: string;
  value: number;
}

export interface PlaytimeLog {
  uuid: SignedPlayerUuid;
  startTime: number;
  endTime: number;
}
