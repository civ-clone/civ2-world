import WorldChoices, {
  WorldChoice,
} from '@civ-clone/core-world-generator/Rules/WorldChoices';
/**
 * What Civilization II asks about a customised world, in its order (`game_setup.cpp` `setup_custom_world`): the game
 *  options `pick-generator` reads, any of which is rolled for when it's unset.
 */
export declare const choices: () => WorldChoice[];
export declare const getRules: () => WorldChoices[];
export default getRules;
