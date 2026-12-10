import { Grassland, Ocean, Plains } from '../Terrains';
import shapedRules, { RIVERS } from '../Rules/World/shaped';
import Built from '@civ-clone/core-world/Rules/Built';
import Effect from '@civ-clone/core-rule/Effect';
import GoodyHutRegistry from '@civ-clone/core-goody-hut/GoodyHutRegistry';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Shaped from '@civ-clone/core-world/Rules/Shaped';
import { Square } from './lib/world';
import TerrainFeatureRegistry from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import Tile from '@civ-clone/core-world/Tile';
import World from '@civ-clone/core-world/World';
import builtRules from '../Rules/World/built';
import { createRng } from '@civ-clone/core-random';
import { expect } from 'chai';
import { fixedWorld } from './lib/world';
import { hasRiver } from '../lib/river';

// A 24 by 24 island of Plains and Grassland in a 32 by 32 sea.
const island = (): Square[][] =>
  Array.from({ length: 32 }, (row, y) =>
    Array.from({ length: 32 }, (column, x): Square => {
      if (x < 4 || x >= 28 || y < 4 || y >= 28) {
        return [Ocean];
      }

      return [(x + y) % 2 ? Plains : Grassland];
    })
  );

describe('world rules', (): void => {
  it('lay the rivers as a `Shaped` rule, keeping its id, before any `Built` rule', async (): Promise<void> => {
    const ruleRegistry = new RuleRegistry(),
      terrainFeatureRegistry = new TerrainFeatureRegistry(),
      goodyHutRegistry = new GoodyHutRegistry(),
      seen: number[] = [];

    // Registered first, as a rule set registered ahead of this package (civ2-player, say) would be.
    ruleRegistry.register(
      new Built(
        new Effect((world: World): void => {
          seen.push(
            world.filter((tile: Tile): boolean =>
              hasRiver(tile, terrainFeatureRegistry)
            ).length
          );
        })
      ),
      ...builtRules(goodyHutRegistry, ruleRegistry),
      ...shapedRules(terrainFeatureRegistry, createRng(7))
    );

    const [rivers] = ruleRegistry.get(Shaped);

    expect(rivers.id()).to.equal(RIVERS);
    expect(RIVERS).to.equal('civ2-world:world/built/rivers');

    await fixedWorld(island(), terrainFeatureRegistry, ruleRegistry);

    expect(seen).to.have.lengthOf(1);
    expect(seen[0]).to.above(0);
  });
});
