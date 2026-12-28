import {
  Engine,
  instance as engineInstance,
} from '@civ-clone/core-engine/Engine';
import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import Earth from '@civ-clone/civ2-earth-generator/Earth';
import Effect from '@civ-clone/core-rule/Effect';
import PickGenerator from '@civ-clone/core-world-generator/Rules/PickGenerator';
import RandomWorldGenerator, {
  GeneratedRivers,
} from '../../RandomWorldGenerator';
import { instance as rngInstance } from '@civ-clone/core-random';

/**
 * Civilization II's own Earth, when the game asks for it (`earth`, as civ1-world's), or its own random world, whatever
 *  generators are registered (`GeneratorRegistry`): a package that brings another map gives its own `PickGenerator`
 *  rule, at a higher priority. The world's settings are the game's options `landMass`, `landForm`, `climate`,
 *  `temperature` and `worldAge`, each from -1 to 1, or at random when it has none (`RandomWorldGenerator`).
 */
export const getRules = (
  randomNumberGenerator: () => number = rngInstance,
  engine: Engine = engineInstance,
  ruleRegistry: RuleRegistry = ruleRegistryInstance,
  generatedRivers: GeneratedRivers = new WeakSet()
): PickGenerator[] => {
  // `startWorld` makes the generator from its class, a size and options of its own, so this one brings the game's
  //  options, rules and random numbers with it.
  class GameRandomWorldGenerator extends RandomWorldGenerator {
    constructor(
      height: number,
      width: number,
      options: { [key: string]: any } = {}
    ) {
      super(
        height,
        width,
        {
          landMass: engine.option('landMass'),
          landForm: engine.option('landForm'),
          climate: engine.option('climate'),
          temperature: engine.option('temperature'),
          age: engine.option('worldAge'),
          ...options,
        },
        ruleRegistry,
        randomNumberGenerator,
        generatedRivers
      );
    }
  }

  return [
    new PickGenerator(
      new Effect(() =>
        engine.option('earth', false) ? Earth : GameRandomWorldGenerator
      )
    ),
  ];
};

export default getRules;
