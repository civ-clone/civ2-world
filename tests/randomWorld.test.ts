import RandomWorldGenerator, {
  randomWorldGeneratorId,
} from '../RandomWorldGenerator';
import BaseGenerator from '@civ-clone/simple-world-generator/BaseGenerator';
import Built from '@civ-clone/core-world/Rules/Built';
import Earth from '@civ-clone/civ2-earth-generator/Earth';
import Effect from '@civ-clone/core-rule/Effect';
import { Game } from '@civ-clone/core-game';
import PickGenerator from '@civ-clone/core-world-generator/Rules/PickGenerator';
import PickStartTile from '@civ-clone/core-world-generator/Rules/PickStartTile';
import Player from '@civ-clone/core-player/Player';
import { River } from '../TerrainFeatures';
import High from '@civ-clone/core-rule/Priorities/High';
import Shaped from '@civ-clone/core-world/Rules/Shaped';
import Terrain from '@civ-clone/core-terrain/Terrain';
import Start from '@civ-clone/core-engine/Rules/Start';
import {
  WorldSettings,
  generateWorld,
  rollSettings,
} from '@civ-clone/base-random-world/lib/generateWorld';
import WorldGrid from '@civ-clone/base-random-world/lib/worldGrid';
import { createRng } from '@civ-clone/core-random';
import Tile from '@civ-clone/core-world/Tile';
import World from '@civ-clone/core-world/World';
import { worldChoices } from '@civ-clone/core-world-generator/Rules/WorldChoices';
import { expect } from 'chai';
import { hasRiver } from '../lib/river';
import { instance as rngInstance } from '@civ-clone/core-random';
import { register } from '../registerRules';
import { terrainIndex } from '../lib/terrainTable';

const newGame = (
    seed: number,
    options: { [key: string]: unknown } = {}
  ): Game => {
    const game = new Game();

    register(game);
    game.rng.restore(seed, 0);
    Object.entries(options).forEach(([name, value]) =>
      game.engine.setOption(name, value)
    );

    return game;
  },
  start = (game: Game): Promise<World> =>
    new Promise<World>((resolve): void => {
      game.rules.register(
        new Built(new Effect((world: World): void => resolve(world)))
      );
      game.rules.process(Start);
    }),
  terrainOf = (world: World): number[] =>
    world.tiles().map((tile: Tile): number => terrainIndex(tile.terrain()));

describe("Civilization II's random world", function (): void {
  // Slow on a busy machine.
  this.timeout(120000);

  it('is what a game is played on, whatever generators are registered, unless it asks for the Earth', (): void => {
    const game = newGame(1);

    game.generators.register(BaseGenerator);

    const [Picked] = game.rules.process(PickGenerator);

    expect(new Picked(50, 40).id()).to.equal(randomWorldGeneratorId);
    // Nothing was rolled to choose it, and it isn't left where another rule set would find it.
    expect(game.rng.calls()).to.equal(0);
    expect(game.generators.entries()).to.deep.equal([BaseGenerator]);

    game.engine.setOption('earth', true);

    expect(game.rules.process(PickGenerator)[0]).to.equal(Earth);
  });

  it("is made with the game's own random numbers, the same for a seed", async (): Promise<void> => {
    const calls = rngInstance.calls(),
      [first, again, other] = await Promise.all(
        [1, 1, 2].map((seed) => start(newGame(seed)))
      );

    expect(terrainOf(first)).to.deep.equal(terrainOf(again));
    expect(terrainOf(first)).not.to.deep.equal(terrainOf(other));
    expect(rngInstance.calls()).to.equal(calls);
  });

  it("takes the game's settings, as numbers or as words for them", async (): Promise<void> => {
    const landOf = async (options: { [key: string]: unknown }) =>
        (await start(newGame(1, options))).filter((tile: Tile) => tile.isLand())
          .length,
      settings = { landForm: 0, climate: 0, temperature: 0, worldAge: 0 };

    expect(await landOf({ ...settings, landMass: -1 })).to.be.lessThan(
      await landOf({ ...settings, landMass: '1' })
    );
    expect(
      new RandomWorldGenerator(50, 40, {
        landMass: '1',
        landForm: 7,
        climate: '',
        temperature: 'warm',
        age: -1,
      }).settings()
    ).to.deep.equal({
      landMass: 1,
      landForm: 1,
      climate: undefined,
      temperature: undefined,
      age: -1,
    });
  });

  it('offers each of its settings as a choice of three, whose option reaches the generator, and rolls for one that is unset again', (): void => {
    const game = newGame(1),
      settings = () =>
        Object.values(
          (
            new (game.rules.process(PickGenerator)[0])(
              50,
              40
            ) as RandomWorldGenerator
          ).settings()
        ),
      offered = worldChoices(game.rules);

    expect(offered.map(({ key }) => key)).to.deep.equal([
      'landMass',
      'landForm',
      'climate',
      'temperature',
      'worldAge',
    ]);

    offered.forEach(({ key, values }, index) => {
      expect(values.map(({ value }) => value)).to.deep.equal([-1, 0, 1]);

      values.forEach(({ value }) => {
        game.engine.setOption(key, value);

        // Its own setting, and no other.
        expect(settings(), key).to.deep.equal(
          offered.map((_, other) => (other === index ? value : undefined))
        );
      });

      // What was chosen for a game before goes.
      game.engine.setOption(key, null);
      expect(settings()).to.deep.equal(offered.map(() => undefined));
    });
  });

  it('is laid with its own rivers, once each, before anyone is placed on it', async (): Promise<void> => {
    const game = newGame(1);
    let atBuilt = -1;

    // Registered after this package's, and still sees them.
    game.rules.register(
      new Built(
        new Effect((world: World): void => {
          atBuilt = world.filter((tile: Tile) =>
            hasRiver(tile, game.terrainFeatures)
          ).length;
        })
      )
    );

    const world = await start(game),
      random = createRng(1),
      { river } = generateWorld(
        new WorldGrid(world.topology(), world.width(), world.height()),
        rollSettings(random),
        random
      ),
      made = world.filter(
        (tile: Tile) => river[tile.y() * world.width() + tile.x()] === 1
      );

    expect(world.generatorId()).to.equal(randomWorldGeneratorId);
    expect(made.length).to.above(20);
    expect(
      world.filter((tile: Tile) => hasRiver(tile, game.terrainFeatures))
    ).to.deep.equal(made);
    expect(
      game.terrainFeatures.entries().filter((one) => one instanceof River)
    ).to.have.length(made.length);
    expect(atBuilt).to.equal(made.length);
  });

  it('keeps its rivers when another `Shaped` rule changes the terrains first', async (): Promise<void> => {
    const riversOf = (game: Game, world: World): number[][] =>
        world
          .filter((tile: Tile) => hasRiver(tile, game.terrainFeatures))
          .map((tile: Tile) => [tile.x(), tile.y()]),
      plain = newGame(1),
      changed = newGame(1);

    changed.rules.register(
      new Shaped(
        new High(),
        new Effect((world: World): void =>
          world.forEach((tile: Tile): void =>
            tile.setTerrain(
              new (tile.terrain().constructor as typeof Terrain)(changed.rules)
            )
          )
        )
      )
    );

    const expected = riversOf(plain, await start(plain));

    expect(expected.length).to.above(20);
    expect(riversOf(changed, await start(changed))).to.deep.equal(expected);
  });

  // Each of the game's options, with the generator's own name for it.
  (
    [
      ['landMass', 'landMass'],
      ['landForm', 'landForm'],
      ['climate', 'climate'],
      ['temperature', 'temperature'],
      ['worldAge', 'age'],
    ] as const
  ).forEach(([option, setting]) =>
    it(`is made with the game's \`${option}\``, async (): Promise<void> => {
      const normal: WorldSettings = {
          landMass: 0,
          landForm: 0,
          climate: 0,
          temperature: 0,
          age: 0,
        },
        world = await start(
          newGame(1, {
            landMass: 0,
            landForm: 0,
            climate: 0,
            temperature: 0,
            worldAge: 0,
            [option]: 1,
          })
        ),
        made = (settings: WorldSettings): number[] =>
          Array.from(
            generateWorld(
              new WorldGrid(world.topology(), world.width(), world.height()),
              settings,
              createRng(1)
            ).terrain
          );

      expect(terrainOf(world)).to.deep.equal(made({ ...normal, [setting]: 1 }));
      expect(terrainOf(world)).not.to.deep.equal(made(normal));
    })
  );

  // Seven civilizations, and as many as two city states for each (the City states add-on).
  (
    [
      ['staggered-iso', 40, 50],
      ['square', 64, 40],
      ['hex-odd-r', 61, 42],
    ] as const
  ).forEach(([topologyId, width, height]) =>
    it(`has room for 21 starts, the first seven apart, at ${width} by ${height} on the ${topologyId} grid`, async (): Promise<void> => {
      for (let seed = 1; seed <= 10; seed++) {
        // The least land there can be.
        const game = newGame(seed, {
            topologyId,
            width,
            height,
            landMass: -1,
            landForm: -1,
          }),
          world = await start(game),
          used: Tile[] = [];

        for (let i = 0; i < 21; i++) {
          const [tile] = game.rules.process(
            PickStartTile,
            world,
            new Player(),
            used
          );

          expect(tile, `seed ${seed}, start ${i}`).to.instanceOf(Tile);

          used.forEach((other) =>
            expect(
              world.topology().steps(tile.x(), tile.y(), other.x(), other.y()),
              `seed ${seed}, start ${i}`
            ).to.at.least(i < 7 ? 4 : 2)
          );
          used.push(tile);
        }
      }
    })
  );
});
