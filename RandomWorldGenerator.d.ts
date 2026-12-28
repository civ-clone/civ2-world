import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import { WorldSettings } from './lib/generateWorld';
import Generator from '@civ-clone/core-world-generator/Generator';
import Terrain from '@civ-clone/core-terrain/Terrain';
/** What `RandomWorldGenerator#id()` says, and so what a world made from it records (`World#generatorId()`). */
export declare const randomWorldGeneratorId = 'civ2-random';
/** Whether a `RandomWorldGenerator` made `terrain` for a tile with a river. */
export declare const hasGeneratedRiver: (terrain: Terrain) => boolean;
/**
 * Civilization II's random world (`lib/generateWorld`), on any of the grids. The options `landMass`, `landForm`,
 *  `climate`, `temperature` and `age` (`WorldSettings`, each from -1 to 1) are the original's choices for a customised
 *  world; one that isn't given is chosen at random, as the original does for a world that isn't customised. The rivers
 *  are for the world's `Shaped` rule to lay (`Rules/World/shaped`).
 */
export declare class RandomWorldGenerator extends Generator {
  private _randomNumberGenerator;
  private _ruleRegistry;
  constructor(
    height?: number,
    width?: number,
    options?: {
      [key: string]: any;
    },
    ruleRegistry?: RuleRegistry,
    randomNumberGenerator?: () => number
  );
  id(): string;
  generate(): Promise<Terrain[]>;
  /** The settings that were given. */
  settings(): Partial<WorldSettings>;
}
export default RandomWorldGenerator;
