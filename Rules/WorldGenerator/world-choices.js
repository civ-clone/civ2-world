"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const Effect_1 = require("@civ-clone/core-rule/Effect");
const WorldChoices_1 = require("@civ-clone/core-world-generator/Rules/WorldChoices");
const worldChoices_1 = require("@civ-clone/base-random-world/worldChoices");
/**
 * What Civilization II asks about a customised world, in its order (`game_setup.cpp` `setup_custom_world`): the game
 *  options `pick-generator` reads, any of which is rolled for when it's unset.
 */
const getRules = () => [
    new WorldChoices_1.default(new Effect_1.default(worldChoices_1.worldChoices)),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=world-choices.js.map