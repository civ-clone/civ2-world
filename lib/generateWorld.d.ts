import WorldGrid from './worldGrid';
export type Setting = -1 | 0 | 1;
/** What a new game chooses about its world, each from -1 to 1 (`setup_custom_world`). */
export interface WorldSettings {
  /** How much land: small, normal or large. */
  landMass: Setting;
  /** How it lies: an archipelago, varied, or continents. */
  landForm: Setting;
  /** Arid, normal or wet. */
  climate: Setting;
  /** Cool, temperate or warm. */
  temperature: Setting;
  /** Three, four or five billion years. */
  age: Setting;
}
export interface GeneratedWorld {
  /** Each tile's terrain, as its row in `data/terrain`, row by row. */
  terrain: Uint8Array;
  /** 1 on each tile with a river. */
  river: Uint8Array;
}
/**
 * The settings of a world nobody chose any for: each at random, but the land's form is varied two times in three, and
 *  otherwise goes with how much there is of it (`game_setup.cpp` `setup_net_random_world`, and the same for a game alone). Any that are `chosen` are kept, and not
 *  rolled for.
 */
export declare const rollSettings: (
  randomNumberGenerator: () => number,
  chosen?: Partial<WorldSettings>
) => WorldSettings;
/** A world on `grid`, as `settings` say, from `randomNumberGenerator`'s rolls. */
export declare const generateWorld: (
  grid: WorldGrid,
  settings: WorldSettings,
  randomNumberGenerator: () => number
) => GeneratedWorld;
export default generateWorld;
