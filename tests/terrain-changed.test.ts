import {
  Buffalo,
  Pheasant,
  River,
  Shield,
  Silk,
  Wheat,
} from '../TerrainFeatures';
import { Forest, Grassland, Plains, Swamp } from '../Terrains';
import {
  specialOf,
  specialResourceTypes,
  specialSlot,
} from '../lib/terrainTable';
import AvailableTerrainFeatureRegistry from '@civ-clone/core-terrain-feature/AvailableTerrainFeatureRegistry';
import Engine from '@civ-clone/core-engine/Engine';
import { Food } from '../Yields';
import { PLAINS } from '../data/terrain';
import Player from '@civ-clone/core-player/Player';
import PlayerRegistry from '@civ-clone/core-player/PlayerRegistry';
import TileImprovementRegistry from '@civ-clone/core-tile-improvement/TileImprovementRegistry';
import tileYield from '../Rules/Tile/yield';
import created from '../Rules/Terrain/created';
import { createRng } from '@civ-clone/core-random';
import feature from '../Rules/Terrain/feature';
import { Square, fixedWorld } from './lib/world';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Terrain from '@civ-clone/core-terrain/Terrain';
import TerrainFeatureRegistry from '@civ-clone/core-terrain-feature/TerrainFeatureRegistry';
import Tile from '@civ-clone/core-world/Tile';
import { expect } from 'chai';
import terrainChanged from '../Rules/Tile/terrain-changed';

const setUp = async (rows: Square[][]) => {
  const ruleRegistry = new RuleRegistry(),
    terrainFeatureRegistry = new TerrainFeatureRegistry(),
    world = await fixedWorld(rows, terrainFeatureRegistry, ruleRegistry);

  // A draw that never rolls a Grassland shield, so a square's features are only what it carries over.
  ruleRegistry.register(
    ...terrainChanged(terrainFeatureRegistry, undefined, (): number => 0.99)
  );

  const names = (terrain: Terrain): string[] =>
    terrainFeatureRegistry
      .getByTerrain(terrain)
      .map((feature) => feature.constructor.name);

  return { names, ruleRegistry, terrainFeatureRegistry, world };
};

describe('tile:terrain-changed', (): void => {
  it('keeps the special in its slot and the river with the square', async (): Promise<void> => {
    const { names, ruleRegistry, terrainFeatureRegistry, world } = await setUp([
        [
          [Forest, Pheasant, River],
          [Forest, Silk],
          [Forest, Pheasant],
          [Forest, River],
        ],
      ]),
      [pheasant, silk, toGrassland, river] = world.tiles(),
      before = pheasant.terrain();

    pheasant.setTerrain(new Plains(ruleRegistry));
    silk.setTerrain(new Plains(ruleRegistry));
    toGrassland.setTerrain(new Grassland(ruleRegistry));
    river.setTerrain(new Swamp(ruleRegistry));

    expect(names(pheasant.terrain())).to.deep.equal(['River', 'Buffalo']);
    expect(names(silk.terrain())).to.deep.equal(['Wheat']);
    expect(names(toGrassland.terrain())).to.deep.equal([]);
    expect(names(river.terrain())).to.deep.equal(['River']);
    // Nothing is left on the old terrain.
    expect(terrainFeatureRegistry.getByTerrain(before)).to.deep.equal([]);
  });

  it('takes off whatever the new terrain was given when made, and rolls a Grassland shield once', async (): Promise<void> => {
    const outcomes = await Promise.all(
      [0, 0.99].map(async (draw: number): Promise<string[][]> => {
        const ruleRegistry = new RuleRegistry(),
          terrainFeatureRegistry = new TerrainFeatureRegistry(),
          world = await fixedWorld(
            [[[Forest], [Swamp], [Swamp]]],
            terrainFeatureRegistry,
            ruleRegistry
          ),
          [forest, swamp, swampWithRiver] = world.tiles(),
          plains = new Plains(ruleRegistry),
          grassland = new Grassland(ruleRegistry),
          riverGrassland = new Grassland(ruleRegistry);
        let draws = 0;

        ruleRegistry.register(
          ...terrainChanged(terrainFeatureRegistry, undefined, (): number => {
            draws++;

            return draw;
          })
        );

        // What the terrains rolled when they were made: a Wheat, and two shields (one of them a conversion's own).
        terrainFeatureRegistry.register(
          new Wheat(plains),
          new Shield(grassland),
          new Shield(riverGrassland),
          new River(swampWithRiver.terrain())
        );

        forest.setTerrain(plains);
        swamp.setTerrain(grassland);
        swampWithRiver.setTerrain(riverGrassland);

        // One draw for each square that became Grassland, none for the Plains.
        expect(draws).to.equal(2);

        return [forest, swamp, swampWithRiver].map((tile) =>
          terrainFeatureRegistry
            .getByTerrain(tile.terrain())
            .map((feature) => feature.constructor.name)
        );
      })
    );

    expect(outcomes).to.deep.equal([
      [[], ['Shield'], ['River', 'Shield']],
      [[], [], ['River']],
    ]);
  });

  it('carries a special from a terrain with one to the same slot of another', async (): Promise<void> => {
    const { names, ruleRegistry, world } = await setUp([[[Plains, Buffalo]]]),
      [tile]: Tile[] = world.tiles();

    tile.setTerrain(new Forest(ruleRegistry));

    expect(names(tile.terrain())).to.deep.equal(['Pheasant']);
  });
});

describe('tile:terrain-changed, with the real Created and Feature rules', (): void => {
  it('leaves a square with its own special, in its slot, or none: never one the new terrain rolled as well', async (): Promise<void> => {
    let squares = 0,
      rolledOnPlains = 0;

    for (let seed = 1; seed <= 60; seed++) {
      const ruleRegistry = new RuleRegistry(),
        available = new AvailableTerrainFeatureRegistry(),
        terrainFeatureRegistry = new TerrainFeatureRegistry();

      available.register(...specialResourceTypes, Shield, River);

      ruleRegistry.register(
        ...created(ruleRegistry, available),
        ...feature(terrainFeatureRegistry, createRng(seed))
      );

      const world = await fixedWorld(
        [
          Array.from(
            { length: 20 },
            (column, x): Square =>
              x % 3 === 0
                ? [Forest, Pheasant]
                : x % 3 === 1
                ? [Forest, Silk]
                : [Forest]
          ),
        ],
        terrainFeatureRegistry,
        ruleRegistry
      );

      // The world's own Forests may have rolled a special too: what each square starts with is what it holds now.
      const before = world
        .tiles()
        .map((tile) => specialOf(tile.terrain(), terrainFeatureRegistry));

      ruleRegistry.register(...terrainChanged(terrainFeatureRegistry));

      world.tiles().forEach((tile, x) => {
        const plains = new Plains(ruleRegistry);

        rolledOnPlains += specialOf(plains, terrainFeatureRegistry) ? 1 : 0;

        tile.setTerrain(plains);

        const specials = terrainFeatureRegistry
            .getByTerrain(tile.terrain())
            .filter((feature) => specialSlot(PLAINS, feature) !== 0),
          expected = before[x] ? [[Buffalo, Wheat][before[x]![1] - 1]] : [];

        expect(
          specials.map((feature) => feature.constructor),
          `seed ${seed}, square ${x}`
        ).to.deep.equal(expected);

        squares++;
      });
    }

    expect(squares).to.equal(1200);
    // The hazard is real: some new Plains rolled a special of their own, which the rule took off again.
    expect(rolledOnPlains).to.above(20);
  });
});

describe('tile:terrain-changed, yields', (): void => {
  it('works the square’s yields out again, for nobody and for each player', async (): Promise<void> => {
    const ruleRegistry = new RuleRegistry(),
      terrainFeatureRegistry = new TerrainFeatureRegistry(),
      playerRegistry = new PlayerRegistry(),
      player = new Player(ruleRegistry),
      world = await fixedWorld(
        [[[Forest]]],
        terrainFeatureRegistry,
        ruleRegistry
      ),
      [tile] = world.tiles(),
      food = (who: Player | null): number =>
        tile
          .yields(who)
          .filter((tileYield) => tileYield instanceof Food)
          .reduce((total, tileYield) => total + tileYield.value(), 0);

    playerRegistry.register(player);
    ruleRegistry.register(
      ...tileYield(new TileImprovementRegistry(), terrainFeatureRegistry),
      ...terrainChanged(terrainFeatureRegistry, playerRegistry)
    );

    expect([food(null), food(player)]).to.deep.equal([1, 1]);

    tile.setTerrain(new Grassland(ruleRegistry));

    expect([food(null), food(player)]).to.deep.equal([2, 2]);
  });
});

describe('tile:terrain-changed, event', (): void => {
  it('says the square has changed once its features and yields are the new terrain’s', async (): Promise<void> => {
    const ruleRegistry = new RuleRegistry(),
      terrainFeatureRegistry = new TerrainFeatureRegistry(),
      engine = new Engine(),
      heard: [Tile, Terrain, Terrain, string[], number][] = [],
      world = await fixedWorld(
        [[[Forest, Pheasant]]],
        terrainFeatureRegistry,
        ruleRegistry
      ),
      [tile] = world.tiles(),
      from = tile.terrain(),
      to = new Plains(ruleRegistry),
      food = (): number =>
        tile
          .yields()
          .filter((tileYield) => tileYield instanceof Food)
          .reduce((total, tileYield) => total + tileYield.value(), 0);

    ruleRegistry.register(
      ...tileYield(new TileImprovementRegistry(), terrainFeatureRegistry),
      ...terrainChanged(
        terrainFeatureRegistry,
        new PlayerRegistry(),
        (): number => 0.99,
        engine
      )
    );

    const before = food();

    engine.on(
      'tile:terrain-changed',
      (changed: Tile, was: Terrain, is: Terrain): void => {
        heard.push([
          changed,
          was,
          is,
          terrainFeatureRegistry
            .getByTerrain(is)
            .map((feature) => feature.constructor.name),
          food(),
        ]);
      }
    );

    tile.setTerrain(to);
    // The terrain it already has: no change, and nothing said.
    tile.setTerrain(to);

    expect(heard).to.have.length(1);

    const [[changed, was, is, features, after]] = heard;

    expect([changed === tile, was === from, is === to]).to.deep.equal([
      true,
      true,
      true,
    ]);
    expect(features).to.deep.equal(['Buffalo']);
    expect(after).to.not.equal(before);
    expect(after).to.equal(food());
  });
});
