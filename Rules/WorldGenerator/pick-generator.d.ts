import { Engine } from '@civ-clone/core-engine/Engine';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import PickGenerator from '@civ-clone/core-world-generator/Rules/PickGenerator';
import { GeneratedRivers } from '../../RandomWorldGenerator';
/**
 * Civilization II's own Earth, when the game asks for it (`earth`, as civ1-world's), or its own random world, whatever
 *  generators are registered (`GeneratorRegistry`): a package that brings another map gives its own `PickGenerator`
 *  rule, at a higher priority. The world's settings are the game's options `landMass`, `landForm`, `climate`,
 *  `temperature` and `worldAge`, each from -1 to 1, or at random when it has none (`RandomWorldGenerator`).
 */
export declare const getRules: (
  randomNumberGenerator?: () => number,
  engine?: Engine,
  ruleRegistry?: RuleRegistry,
  generatedRivers?: GeneratedRivers
) => PickGenerator[];
export default getRules;
