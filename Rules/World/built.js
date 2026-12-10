"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = exports.HUTS = exports.RIVERS = void 0;
const GoodyHutRegistry_1 = require("@civ-clone/core-goody-hut/GoodyHutRegistry");
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const Built_1 = require("@civ-clone/core-world/Rules/Built");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const placement_1 = require("@civ-clone/base-goody-hut/lib/placement");
// The rivers are laid before this step now, by a `Shaped` rule (`Rules/World/shaped`).
var shaped_1 = require("./shaped");
Object.defineProperty(exports, "RIVERS", { enumerable: true, get: function () { return shaped_1.RIVERS; } });
exports.HUTS = 'civ2-world:world/built/huts';
/**
 * Once the world is built, with its rivers already laid (`Rules/World/shaped`): its huts (`Rules/GoodyHut/distribution`).
 */
const getRules = (goodyHutRegistry = GoodyHutRegistry_1.instance, ruleRegistry = RuleRegistry_1.instance) => [
    new Built_1.default(exports.HUTS, new Effect_1.default((0, placement_1.distributeHuts)(goodyHutRegistry, ruleRegistry))),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=built.js.map