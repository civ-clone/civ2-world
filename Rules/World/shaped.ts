import {
  TerrainFeatureRegistry,
  instance as terrainFeatureRegistryInstance,
} from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import Effect from '@civ-clone/core-rule/Effect';
import Shaped from '@civ-clone/core-world/Rules/Shaped';
import World from '@civ-clone/core-world/World';
import { earthMapOf, placeEarth } from '../../lib/earth';
import {
  GeneratedRivers,
  randomWorldGeneratorId,
} from '../../RandomWorldGenerator';
import { River } from '../../TerrainFeatures';
import Tile from '@civ-clone/core-world/Tile';
import placeRivers from '../../lib/placeRivers';
import { instance as rngInstance } from '@civ-clone/core-random';

// The id is kept from when this was a `Built` rule, so anything naming it still finds it.
export const RIVERS = 'civ2-world:world/built/rivers';

/**
 * Once the land is made, and before anyone is placed on it (`Built`): its rivers. On Civilization II's random world,
 *  the ones made with its land. On Earth, the map's own, and the specials and Grassland shields its seed places
 *  (`lib/earth`). On any other generator's world, `lib/placeRivers`' walk. A `Shaped` rule, so that
 *  what an add-on puts on the land later in this step (a natural wonder, say) is never covered by a river, and start
 *  squares are picked with the rivers already there.
 */
export const getRules = (
  terrainFeatureRegistry: TerrainFeatureRegistry = terrainFeatureRegistryInstance,
  randomNumberGenerator: () => number = rngInstance,
  generatedRivers: GeneratedRivers = new Set()
): Shaped[] => [
  new Shaped(
    RIVERS,
    new Effect((world: World): void => {
      const map = earthMapOf(world);

      if (map !== null) {
        placeEarth(world, map, terrainFeatureRegistry);

        return;
      }

      if (world.generatorId() === randomWorldGeneratorId) {
        world
          .filter((tile: Tile): boolean =>
            generatedRivers.has(tile.y() * world.width() + tile.x())
          )
          .forEach((tile: Tile): void => {
            terrainFeatureRegistry.register(new River(tile.terrain()));

            // As `placeRivers` does: anything that asked for the tile's yields before asks again.
            tile.clearYieldCache(null);
          });

        return;
      }

      placeRivers(world, terrainFeatureRegistry, randomNumberGenerator);
    })
  ),
];

export default getRules;
