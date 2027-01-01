import BaseRandomWorldGenerator, {
  GeneratedRivers,
} from '@civ-clone/base-random-world/RandomWorldGenerator';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
export { GeneratedRivers };
/** What `RandomWorldGenerator#id()` says, and so what a world made from it records (`World#generatorId()`). */
export declare const randomWorldGeneratorId = 'civ2-random';
/**
 * Civilization II's random world, on any of the grids: `@civ-clone/base-random-world`'s, of its own terrains. The rivers
 *  are for the world's `Shaped` rule to lay (`Rules/World/shaped`).
 */
export declare class RandomWorldGenerator extends BaseRandomWorldGenerator {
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
}
export default RandomWorldGenerator;
