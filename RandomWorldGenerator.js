"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RandomWorldGenerator = exports.randomWorldGeneratorId = void 0;
const RandomWorldGenerator_1 = require("@civ-clone/base-random-world/RandomWorldGenerator");
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const core_random_1 = require("@civ-clone/core-random");
const terrainTable_1 = require("./lib/terrainTable");
/** What `RandomWorldGenerator#id()` says, and so what a world made from it records (`World#generatorId()`). */
exports.randomWorldGeneratorId = 'civ2-random';
const randomWorld = { id: exports.randomWorldGeneratorId, terrainTypes: terrainTable_1.terrainTypes };
/**
 * Civilization II's random world, on any of the grids: `@civ-clone/base-random-world`'s, of its own terrains. The rivers
 *  are for the world's `Shaped` rule to lay (`Rules/World/shaped`).
 */
class RandomWorldGenerator extends RandomWorldGenerator_1.default {
    constructor(height = 80, width = 50, options = {}, ruleRegistry = RuleRegistry_1.instance, randomNumberGenerator = core_random_1.instance, generatedRivers = new Set()) {
        super(height, width, options, randomWorld, ruleRegistry, randomNumberGenerator, generatedRivers);
    }
}
exports.RandomWorldGenerator = RandomWorldGenerator;
exports.default = RandomWorldGenerator;
//# sourceMappingURL=RandomWorldGenerator.js.map