"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RandomWorldGenerator = exports.hasGeneratedRiver = exports.randomWorldGeneratorId = void 0;
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const generateWorld_1 = require("./lib/generateWorld");
const Generator_1 = require("@civ-clone/core-world-generator/Generator");
const worldGrid_1 = require("./lib/worldGrid");
const core_random_1 = require("@civ-clone/core-random");
const terrainTable_1 = require("./lib/terrainTable");
/** What `RandomWorldGenerator#id()` says, and so what a world made from it records (`World#generatorId()`). */
exports.randomWorldGeneratorId = 'civ2-random';
// The terrains made for a tile with a river, until the world's `Shaped` rule lays them (`hasGeneratedRiver`). A
//  generator can only hand its world a terrain for each tile. It says something of those objects alone, and goes when
//  they do.
const withRivers = new WeakSet();
/** Whether a `RandomWorldGenerator` made `terrain` for a tile with a river. */
const hasGeneratedRiver = (terrain) => withRivers.has(terrain);
exports.hasGeneratedRiver = hasGeneratedRiver;
/** A setting as an option may hold it: a number or a word for one, kept to -1, 0 or 1. `undefined` for anything else. */
const asSetting = (value) => {
    const number = value === null || value === undefined || value === '' ? NaN : Number(value);
    return Number.isNaN(number)
        ? undefined
        : Math.max(-1, Math.min(1, Math.round(number)));
};
/**
 * Civilization II's random world (`lib/generateWorld`), on any of the grids. The options `landMass`, `landForm`,
 *  `climate`, `temperature` and `age` (`WorldSettings`, each from -1 to 1) are the original's choices for a customised
 *  world; one that isn't given is chosen at random, as the original does for a world that isn't customised. The rivers
 *  are for the world's `Shaped` rule to lay (`Rules/World/shaped`).
 */
class RandomWorldGenerator extends Generator_1.default {
    constructor(height = 80, width = 50, options = {}, ruleRegistry = RuleRegistry_1.instance, randomNumberGenerator = core_random_1.instance) {
        super(height, width, { topologyId: 'staggered-iso', ...options });
        this._ruleRegistry = ruleRegistry;
        this._randomNumberGenerator = randomNumberGenerator;
    }
    id() {
        return exports.randomWorldGeneratorId;
    }
    async generate() {
        const { terrain, river } = (0, generateWorld_1.generateWorld)(new worldGrid_1.default(this.topology(), this.width(), this.height()), (0, generateWorld_1.rollSettings)(this._randomNumberGenerator, this.settings()), this._randomNumberGenerator);
        return Array.from(terrain, (type, index) => {
            const made = new terrainTable_1.terrainTypes[type](this._ruleRegistry);
            if (river[index]) {
                withRivers.add(made);
            }
            return made;
        });
    }
    /** The settings that were given. */
    settings() {
        const { landMass, landForm, climate, temperature, age } = this.options();
        return {
            landMass: asSetting(landMass),
            landForm: asSetting(landForm),
            climate: asSetting(climate),
            temperature: asSetting(temperature),
            age: asSetting(age),
        };
    }
}
exports.RandomWorldGenerator = RandomWorldGenerator;
exports.default = RandomWorldGenerator;
//# sourceMappingURL=RandomWorldGenerator.js.map