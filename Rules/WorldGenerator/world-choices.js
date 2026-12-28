"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = exports.choices = void 0;
const WorldChoices_1 = require("@civ-clone/core-world-generator/Rules/WorldChoices");
const Effect_1 = require("@civ-clone/core-rule/Effect");
// A choice of three, whose values the original numbers from -1 to 1.
const choice = (key, ...values) => ({
    key,
    values: values.map((name, index) => ({ key: name, value: index - 1 })),
});
/**
 * What Civilization II asks about a customised world, in its order (`game_setup.cpp` `setup_custom_world`): the game
 *  options `pick-generator` reads, any of which is rolled for when it's unset.
 */
const choices = () => [
    choice('landMass', 'small', 'normal', 'large'),
    choice('landForm', 'archipelago', 'varied', 'continents'),
    choice('climate', 'dry', 'normal', 'wet'),
    choice('temperature', 'cool', 'temperate', 'warm'),
    choice('worldAge', 'young', 'middle', 'old'),
];
exports.choices = choices;
const getRules = () => [
    new WorldChoices_1.default(new Effect_1.default(exports.choices)),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=world-choices.js.map