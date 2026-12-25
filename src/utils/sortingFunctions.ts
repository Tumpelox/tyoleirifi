import { Player } from "@/models";

export const SortingFunctions = {
  sortPlayersByName: "sortPlayersByName",
  sortPlayersByLastPlayed: "sortPlayersByLastPlayed",
};

export const sortPlayersByName = (a: Player, b: Player) => {
  const nameA = a.name.toUpperCase();
  const nameB = b.name.toUpperCase();
  if (nameA < nameB) return -1;
  else return 1;
};

export const sortPlayersByLastPlayed = (a: Player, b: Player) => {
  return (
    new Date(b.lastPlayDate).getTime() - new Date(a.lastPlayDate).getTime()
  );
};

export const getSorted = (
  functionName: (typeof SortingFunctions)[keyof typeof SortingFunctions],
) => {
  switch (functionName) {
    case SortingFunctions.sortPlayersByName:
      return sortPlayersByName;
    default:
      return sortPlayersByLastPlayed;
  }
};
