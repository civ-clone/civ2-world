import Effect from '@civ-clone/core-rule/Effect';
import WorldChoices from '@civ-clone/core-world-generator/Rules/WorldChoices';
import { worldChoices } from '@civ-clone/base-random-world/worldChoices';

/**
 * What Civilization II asks about a customised world, in its order (`game_setup.cpp` `setup_custom_world`): the game
 *  options `pick-generator` reads, any of which is rolled for when it's unset.
 */
export const getRules = (): WorldChoices[] => [
  new WorldChoices(new Effect(worldChoices)),
];

export default getRules;
