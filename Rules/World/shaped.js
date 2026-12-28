"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = exports.RIVERS = void 0;
const TerrainFeatureRegistry_1 = require("@civ-clone/core-terrain-feature/TerrainFeatureRegistry");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Shaped_1 = require("@civ-clone/core-world/Rules/Shaped");
const earth_1 = require("../../lib/earth");
const RandomWorldGenerator_1 = require("../../RandomWorldGenerator");
const TerrainFeatures_1 = require("../../TerrainFeatures");
const placeRivers_1 = require("../../lib/placeRivers");
const core_random_1 = require("@civ-clone/core-random");
// The id is kept from when this was a `Built` rule, so anything naming it still finds it.
exports.RIVERS = 'civ2-world:world/built/rivers';
/**
 * Once the land is made, and before anyone is placed on it (`Built`): its rivers. On Civilization II's random world,
 *  the ones made with its land. On Earth, the map's own, and the specials and Grassland shields its seed places
 *  (`lib/earth`). On any other generator's world, `lib/placeRivers`' walk. A `Shaped` rule, so that
 *  what an add-on puts on the land later in this step (a natural wonder, say) is never covered by a river, and start
 *  squares are picked with the rivers already there.
 */
const getRules = (terrainFeatureRegistry = TerrainFeatureRegistry_1.instance, randomNumberGenerator = core_random_1.instance, generatedRivers = new Set()) => [
    new Shaped_1.default(exports.RIVERS, new Effect_1.default((world) => {
        const map = (0, earth_1.earthMapOf)(world);
        if (map !== null) {
            (0, earth_1.placeEarth)(world, map, terrainFeatureRegistry);
            return;
        }
        if (world.generatorId() === RandomWorldGenerator_1.randomWorldGeneratorId) {
            world
                .filter((tile) => generatedRivers.has(tile.y() * world.width() + tile.x()))
                .forEach((tile) => {
                terrainFeatureRegistry.register(new TerrainFeatures_1.River(tile.terrain()));
                // As `placeRivers` does: anything that asked for the tile's yields before asks again.
                tile.clearYieldCache(null);
            });
            return;
        }
        (0, placeRivers_1.default)(world, terrainFeatureRegistry, randomNumberGenerator);
    })),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=shaped.js.map