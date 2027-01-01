import BaseRandomWorldGenerator, {
  GeneratedRivers,
  RandomWorld,
} from '@civ-clone/base-random-world/RandomWorldGenerator';
import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import { instance as rngInstance } from '@civ-clone/core-random';
import { terrainTypes } from './lib/terrainTable';

export { GeneratedRivers };

/** What `RandomWorldGenerator#id()` says, and so what a world made from it records (`World#generatorId()`). */
export const randomWorldGeneratorId = 'civ2-random';

const randomWorld: RandomWorld = { id: randomWorldGeneratorId, terrainTypes };

/**
 * Civilization II's random world, on any of the grids: `@civ-clone/base-random-world`'s, of its own terrains. The rivers
 *  are for the world's `Shaped` rule to lay (`Rules/World/shaped`).
 */
export class RandomWorldGenerator extends BaseRandomWorldGenerator {
  constructor(
    height: number = 80,
    width: number = 50,
    options: { [key: string]: any } = {},
    ruleRegistry: RuleRegistry = ruleRegistryInstance,
    randomNumberGenerator: () => number = rngInstance,
    generatedRivers: GeneratedRivers = new Set()
  ) {
    super(
      height,
      width,
      options,
      randomWorld,
      ruleRegistry,
      randomNumberGenerator,
      generatedRivers
    );
  }
}

export default RandomWorldGenerator;
