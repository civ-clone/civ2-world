"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const Engine_1 = require("@civ-clone/core-engine/Engine");
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const Earth_1 = require("@civ-clone/civ2-earth-generator/Earth");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const PickGenerator_1 = require("@civ-clone/core-world-generator/Rules/PickGenerator");
const RandomWorldGenerator_1 = require("../../RandomWorldGenerator");
const core_random_1 = require("@civ-clone/core-random");
/**
 * Civilization II's own Earth, when the game asks for it (`earth`, as civ1-world's), or its own random world, whatever
 *  generators are registered (`GeneratorRegistry`): a package that brings another map gives its own `PickGenerator`
 *  rule, at a higher priority. The world's settings are the game's options `landMass`, `landForm`, `climate`,
 *  `temperature` and `worldAge`, each from -1 to 1, or at random when it has none (`RandomWorldGenerator`).
 */
const getRules = (randomNumberGenerator = core_random_1.instance, engine = Engine_1.instance, ruleRegistry = RuleRegistry_1.instance, generatedRivers = new WeakSet()) => {
    // `startWorld` makes the generator from its class, a size and options of its own, so this one brings the game's
    //  options, rules and random numbers with it.
    class GameRandomWorldGenerator extends RandomWorldGenerator_1.default {
        constructor(height, width, options = {}) {
            super(height, width, {
                landMass: engine.option('landMass'),
                landForm: engine.option('landForm'),
                climate: engine.option('climate'),
                temperature: engine.option('temperature'),
                age: engine.option('worldAge'),
                ...options,
            }, ruleRegistry, randomNumberGenerator, generatedRivers);
        }
    }
    return [
        new PickGenerator_1.default(new Effect_1.default(() => engine.option('earth', false) ? Earth_1.default : GameRandomWorldGenerator)),
    ];
};
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=pick-generator.js.map