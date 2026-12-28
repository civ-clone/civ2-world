import WorldChoices, {
  WorldChoice,
} from '@civ-clone/core-world-generator/Rules/WorldChoices';
import Effect from '@civ-clone/core-rule/Effect';

// A choice of three, whose values the original numbers from -1 to 1.
const choice = (key: string, ...values: [string, string, string]) => ({
  key,
  values: values.map((name, index) => ({ key: name, value: index - 1 })),
});

/**
 * What Civilization II asks about a customised world, in its order (`game_setup.cpp` `setup_custom_world`): the game
 *  options `pick-generator` reads, any of which is rolled for when it's unset.
 */
export const choices = (): WorldChoice[] => [
  choice('landMass', 'small', 'normal', 'large'),
  choice('landForm', 'archipelago', 'varied', 'continents'),
  choice('climate', 'dry', 'normal', 'wet'),
  choice('temperature', 'cool', 'temperate', 'warm'),
  choice('worldAge', 'young', 'middle', 'old'),
];

export const getRules = (): WorldChoices[] => [
  new WorldChoices(new Effect(choices)),
];

export default getRules;
