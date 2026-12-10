import { GoodyHutRegistry } from '@civ-clone/core-goody-hut/GoodyHutRegistry';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import Built from '@civ-clone/core-world/Rules/Built';
export { RIVERS } from './shaped';
export declare const HUTS = 'civ2-world:world/built/huts';
/**
 * Once the world is built, with its rivers already laid (`Rules/World/shaped`): its huts (`Rules/GoodyHut/distribution`).
 */
export declare const getRules: (
  goodyHutRegistry?: GoodyHutRegistry,
  ruleRegistry?: RuleRegistry
) => Built[];
export default getRules;
