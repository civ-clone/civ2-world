import {
  TerrainFeatureRegistry,
  instance as terrainFeatureRegistryInstance,
} from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import Effect from '@civ-clone/core-rule/Effect';
import Shaped from '@civ-clone/core-world/Rules/Shaped';
import World from '@civ-clone/core-world/World';
import { earthMapOf, placeEarth } from '../../lib/earth';
import placeRivers from '../../lib/placeRivers';
import { instance as rngInstance } from '@civ-clone/core-random';

// The id is kept from when this was a `Built` rule, so anything naming it still finds it.
export const RIVERS = 'civ2-world:world/built/rivers';

/**
 * Once the land is made, and before anyone is placed on it (`Built`): its rivers. On Earth, the map's own rivers, and
 *  the specials and Grassland shields its seed places (`lib/earth`), in place of the walk. A `Shaped` rule, so that
 *  what an add-on puts on the land later in this step (a natural wonder, say) is never covered by a river, and start
 *  squares are picked with the rivers already there.
 */
export const getRules = (
  terrainFeatureRegistry: TerrainFeatureRegistry = terrainFeatureRegistryInstance,
  randomNumberGenerator: () => number = rngInstance
): Shaped[] => [
  new Shaped(
    RIVERS,
    new Effect((world: World): void => {
      const map = earthMapOf(world);

      if (map !== null) {
        placeEarth(world, map, terrainFeatureRegistry);

        return;
      }

      placeRivers(world, terrainFeatureRegistry, randomNumberGenerator);
    })
  ),
];

export default getRules;
