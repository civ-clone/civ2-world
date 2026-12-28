import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import { WorldSettings } from './lib/generateWorld';
import Generator from '@civ-clone/core-world-generator/Generator';
import Terrain from '@civ-clone/core-terrain/Terrain';
/** What `RandomWorldGenerator#id()` says, and so what a world made from it records (`World#generatorId()`). */
export declare const randomWorldGeneratorId = 'civ2-random';
/**
 * Which tiles of a game's random world have a river, by their place in it (`y * width + x`), for its `Shaped` rule to
 *  lay. A generator can only hand its world a terrain for each tile, so `registerRules` gives the game's two rules the
 *  same one. By place, not by terrain, so another `Shaped` rule may change a tile's terrain first.
 */
export type GeneratedRivers = Set<number>;
/**
 * Civilization II's random world (`lib/generateWorld`), on any of the grids. The options `landMass`, `landForm`,
 *  `climate`, `temperature` and `age` (`WorldSettings`, each from -1 to 1) are the original's choices for a customised
 *  world; one that isn't given is chosen at random, as the original does for a world that isn't customised. The rivers
 *  are for the world's `Shaped` rule to lay (`Rules/World/shaped`).
 */
export declare class RandomWorldGenerator extends Generator {
  private _generatedRivers;
  private _randomNumberGenerator;
  private _ruleRegistry;
  constructor(
    height?: number,
    width?: number,
    options?: {
      [key: string]: any;
    },
    ruleRegistry?: RuleRegistry,
    randomNumberGenerator?: () => number,
    generatedRivers?: GeneratedRivers
  );
  id(): string;
  generate(): Promise<Terrain[]>;
  /** The settings that were given. */
  settings(): Partial<WorldSettings>;
}
export default RandomWorldGenerator;
