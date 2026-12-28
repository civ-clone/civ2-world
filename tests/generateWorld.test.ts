import {
  WorldSettings,
  generateWorld,
  rollSettings,
} from '../lib/generateWorld';
import { originalWorlds, smallestWorld } from './lib/originalWorlds';
import WorldGrid from '../lib/worldGrid';
import { GLACIER, MOUNTAINS, OCEAN, TUNDRA } from '../data/terrain';
import { createHash } from 'crypto';
import { createRng } from '@civ-clone/core-random';
import createTopology from '@civ-clone/core-world/topologies';
import { expect } from 'chai';
import { terrainLetters } from '@civ-clone/civ2-earth-generator';

const gridOf = (topologyId: string, width: number, height: number) =>
    new WorldGrid(createTopology(topologyId, width, height), width, height),
  normal: WorldSettings = {
    landMass: 0,
    landForm: 0,
    climate: 0,
    temperature: 0,
    age: 0,
  },
  // The C runtime's `rand()`, which the original rolls with, counting its calls.
  originalRandom = (seed: number) => {
    let state = seed;
    const random = (): number => {
      random.calls++;
      state = (Math.imul(state, 214013) + 2531011) >>> 0;

      return ((state >>> 16) & 0x7fff) / 0x8000;
    };

    random.calls = 0;

    return random;
  },
  // A letter a tile, in lower case with a river, a line for each row.
  asText = (
    { terrain, river }: ReturnType<typeof generateWorld>,
    width: number
  ): string =>
    Array.from(terrain, (type, index) => {
      const letter = terrainLetters[type];

      return (
        (index > 0 && index % width === 0 ? '\n' : '') +
        (river[index] ? letter.toLowerCase() : letter)
      );
    }).join('');

describe('generateWorld', function (): void {
  // Slow on a busy machine.
  this.timeout(120000);

  it("makes the original's world, tile for tile, with its random numbers", (): void => {
    const { seed, width, height, rolls, map } = smallestWorld,
      random = originalRandom(seed);

    expect(
      asText(
        generateWorld(gridOf('staggered-iso', width, height), normal, random),
        width
      )
    ).to.equal(map);
    expect(random.calls).to.equal(rolls);
  });

  originalWorlds.forEach(
    ([
      seed,
      width,
      height,
      landMass,
      landForm,
      climate,
      temperature,
      age,
      rolls,
      hash,
    ]) =>
      it(`makes the original's ${width} by ${height} world from seed ${seed}, with land ${landMass} and ${landForm}, climate ${climate}, temperature ${temperature} and age ${age}`, (): void => {
        const random = originalRandom(seed),
          text = asText(
            generateWorld(
              gridOf('staggered-iso', width, height),
              { landMass, landForm, climate, temperature, age },
              random
            ),
            width
          );

        expect(createHash('sha1').update(text).digest('hex')).to.equal(hash);
        expect(random.calls).to.equal(rolls);
      })
  );

  // The original has no such worlds: these are as this package first made them, so that a change to how the walks, the
  //  gaps or the rivers follow these grids' edges shows.
  (
    [
      ['square', 64, 40, 'bff3e1e5145f36afba6d851bd54aece7d635d1e6'],
      ['hex-odd-r', 61, 42, 'f10737dc5faa037e1b1601f25200083c3b1161ee'],
    ] as const
  ).forEach(([topologyId, width, height, hash]) =>
    it(`makes the same ${width} by ${height} ${topologyId} world from a seed as it always has`, (): void => {
      const text = asText(
        generateWorld(
          gridOf(topologyId, width, height),
          normal,
          originalRandom(1)
        ),
        width
      );

      expect(createHash('sha1').update(text).digest('hex')).to.equal(hash);
    })
  );

  // Each grid at the smallest and a larger size New Game offers on it.
  (
    [
      ['staggered-iso', 40, 50],
      ['staggered-iso', 75, 120],
      ['square', 40, 25],
      ['square', 80, 50],
      ['hex-odd-r', 38, 26],
      ['hex-odd-r', 74, 54],
    ] as const
  ).forEach(([topologyId, width, height]) =>
    it(`makes a playable ${width} by ${height} ${topologyId} world from any seed`, (): void => {
      const grid = gridOf(topologyId, width, height),
        seeds = width * height > 2000 ? 10 : 40;
      let mountains = 0,
        allLand = 0;

      for (let seed = 1; seed <= seeds; seed++) {
        const random = createRng(seed),
          { terrain, river } = generateWorld(
            grid,
            rollSettings(random),
            random
          ),
          land = terrain.filter((type) => type !== OCEAN).length,
          isPole = (index: number): boolean =>
            index < width || index >= width * (height - 1);

        expect(land / terrain.length, `seed ${seed}`).to.be.within(0.2, 0.65);
        expect(river.some((value) => value === 1)).to.true;

        mountains += terrain.filter((type) => type === MOUNTAINS).length;
        allLand += land;

        terrain.forEach((type, index) => {
          if (isPole(index)) {
            expect([GLACIER, TUNDRA]).to.include(type);
          }

          if (river[index]) {
            expect(isPole(index)).to.false;
            expect([OCEAN, MOUNTAINS]).not.to.include(type);
          }
        });
      }

      expect(mountains / allLand).to.be.lessThan(0.2);
    })
  );

  it('makes more land for a larger land mass, and keeps the sea clear beside one pole', (): void => {
    const land = ([-1, 0, 1] as const).map((landMass) => {
      let total = 0;

      for (let seed = 1; seed <= 10; seed++) {
        const { terrain } = generateWorld(
          gridOf('staggered-iso', 50, 80),
          { ...normal, landMass },
          createRng(seed)
        );

        total += terrain.filter((type) => type !== OCEAN).length;

        // Past the dots of Tundra on the row next to the pole, and what filling a gap may reach.
        const isClear = (row: number): boolean =>
          terrain
            .slice(row * 50, (row + 1) * 50)
            .every((type): boolean => type === OCEAN);

        expect(isClear(2) || isClear(77)).to.true;
      }

      return total;
    });

    expect(land[0]).to.be.lessThan(land[1]);
    expect(land[1]).to.be.lessThan(land[2]);
  });

  it('finishes on a map with no room to search', (): void => {
    [
      [8, 6],
      [10, 10],
      [4, 12],
    ].forEach(([width, height]) =>
      expect(
        generateWorld(
          gridOf('staggered-iso', width, height),
          normal,
          createRng(1)
        ).terrain
      ).to.have.length(width * height)
    );
  });
});

describe('rollSettings', (): void => {
  it('rolls every setting, and lets the land lie as there is of it, or varied', (): void => {
    const random = createRng(1),
      rolled = Array.from({ length: 300 }, () => rollSettings(random));

    (Object.keys(normal) as (keyof WorldSettings)[]).forEach((name) =>
      expect(
        [...new Set(rolled.map((settings) => settings[name]))].sort(
          (a, b) => a - b
        ),
        name
      ).to.deep.equal([-1, 0, 1])
    );

    expect(
      rolled.every(
        ({ landForm, landMass }) => landForm === 0 || landForm === landMass
      )
    ).to.true;
  });

  it('keeps those chosen, and rolls for the rest alone', (): void => {
    const random = createRng(1);

    expect(
      rollSettings(random, {
        landMass: 1,
        landForm: -1,
        climate: 0,
        age: -1,
      })
    ).to.deep.include({ landMass: 1, landForm: -1, climate: 0, age: -1 });
    expect(random.calls()).to.equal(1);
  });
});
