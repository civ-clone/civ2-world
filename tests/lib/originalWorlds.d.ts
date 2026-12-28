/** Seed, tiles across, rows, land mass, land form, climate, temperature and age; then its rolls, and its map's SHA-1. */
export type OriginalWorld = [
  number,
  number,
  number,
  -1 | 0 | 1,
  -1 | 0 | 1,
  -1 | 0 | 1,
  -1 | 0 | 1,
  -1 | 0 | 1,
  number,
  string
];
export declare const originalWorlds: OriginalWorld[];
/** Seed 13, 20 across and 50 down, every setting 0, in full. */
export declare const smallestWorld: {
  seed: number;
  width: number;
  height: number;
  rolls: number;
  map: string;
};
