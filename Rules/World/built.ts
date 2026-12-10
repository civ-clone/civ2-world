import {
  GoodyHutRegistry,
  instance as goodyHutRegistryInstance,
} from '@civ-clone/core-goody-hut/GoodyHutRegistry';
import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import Built from '@civ-clone/core-world/Rules/Built';
import Effect from '@civ-clone/core-rule/Effect';
import { distributeHuts } from '@civ-clone/base-goody-hut/lib/placement';

// The rivers are laid before this step now, by a `Shaped` rule (`Rules/World/shaped`).
export { RIVERS } from './shaped';

export const HUTS = 'civ2-world:world/built/huts';

/**
 * Once the world is built, with its rivers already laid (`Rules/World/shaped`): its huts (`Rules/GoodyHut/distribution`).
 */
export const getRules = (
  goodyHutRegistry: GoodyHutRegistry = goodyHutRegistryInstance,
  ruleRegistry: RuleRegistry = ruleRegistryInstance
): Built[] => [
  new Built(HUTS, new Effect(distributeHuts(goodyHutRegistry, ruleRegistry))),
];

export default getRules;
