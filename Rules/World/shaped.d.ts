import { TerrainFeatureRegistry } from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import Shaped from '@civ-clone/core-world/Rules/Shaped';
import { GeneratedRivers } from '../../RandomWorldGenerator';
export declare const RIVERS = 'civ2-world:world/built/rivers';
/**
 * Once the land is made, and before anyone is placed on it (`Built`): its rivers. On Civilization II's random world,
 *  the ones made with its land. On Earth, the map's own, and the specials and Grassland shields its seed places
 *  (`lib/earth`). On any other generator's world, `lib/placeRivers`' walk. A `Shaped` rule, so that
 *  what an add-on puts on the land later in this step (a natural wonder, say) is never covered by a river, and start
 *  squares are picked with the rivers already there.
 */
export declare const getRules: (
  terrainFeatureRegistry?: TerrainFeatureRegistry,
  randomNumberGenerator?: () => number,
  generatedRivers?: GeneratedRivers
) => Shaped[];
export default getRules;
