// A lower rank is more powerful. You may act on a role only if it is strictly less powerful
// than yours, so nobody manages their own rank or above (ADR 0007).
export const outranks = (actorRank: number, targetRank: number): boolean => targetRank > actorRank;
