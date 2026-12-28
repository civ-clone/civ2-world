import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import {
  Setting,
  WorldSettings,
  generateWorld,
  rollSettings,
} from './lib/generateWorld';
import Generator from '@civ-clone/core-world-generator/Generator';
import Terrain from '@civ-clone/core-terrain/Terrain';
import WorldGrid from './lib/worldGrid';
import { instance as rngInstance } from '@civ-clone/core-random';
import { terrainTypes } from './lib/terrainTable';

/** What `RandomWorldGenerator#id()` says, and so what a world made from it records (`World#generatorId()`). */
export const randomWorldGeneratorId = 'civ2-random';

/**
 * Which tiles of a game's random world have a river, by their place in it (`y * width + x`), for its `Shaped` rule to
 *  lay. A generator can only hand its world a terrain for each tile, so `registerRules` gives the game's two rules the
 *  same one. By place, not by terrain, so another `Shaped` rule may change a tile's terrain first.
 */
export type GeneratedRivers = Set<number>;

/** A setting as an option may hold it: a number or a word for one, kept to -1, 0 or 1. `undefined` for anything else. */
const asSetting = (value: unknown): Setting | undefined => {
  const number =
    value === null || value === undefined || value === '' ? NaN : Number(value);

  return Number.isNaN(number)
    ? undefined
    : (Math.max(-1, Math.min(1, Math.round(number))) as Setting);
};

/**
 * Civilization II's random world (`lib/generateWorld`), on any of the grids. The options `landMass`, `landForm`,
 *  `climate`, `temperature` and `age` (`WorldSettings`, each from -1 to 1) are the original's choices for a customised
 *  world; one that isn't given is chosen at random, as the original does for a world that isn't customised. The rivers
 *  are for the world's `Shaped` rule to lay (`Rules/World/shaped`).
 */
export class RandomWorldGenerator extends Generator {
  private _generatedRivers: GeneratedRivers;
  private _randomNumberGenerator: () => number;
  private _ruleRegistry: RuleRegistry;

  constructor(
    height: number = 80,
    width: number = 50,
    options: { [key: string]: any } = {},
    ruleRegistry: RuleRegistry = ruleRegistryInstance,
    randomNumberGenerator: () => number = rngInstance,
    generatedRivers: GeneratedRivers = new Set()
  ) {
    super(height, width, { topologyId: 'staggered-iso', ...options });

    this._generatedRivers = generatedRivers;
    this._ruleRegistry = ruleRegistry;
    this._randomNumberGenerator = randomNumberGenerator;
  }

  id(): string {
    return randomWorldGeneratorId;
  }

  async generate(): Promise<Terrain[]> {
    const { terrain, river } = generateWorld(
      new WorldGrid(this.topology(), this.width(), this.height()),
      rollSettings(this._randomNumberGenerator, this.settings()),
      this._randomNumberGenerator
    );

    this._generatedRivers.clear();
    river.forEach((value, index) => {
      if (value) {
        this._generatedRivers.add(index);
      }
    });

    return Array.from(
      terrain,
      (type) => new terrainTypes[type](this._ruleRegistry)
    );
  }

  /** The settings that were given. */
  settings(): Partial<WorldSettings> {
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

export default RandomWorldGenerator;
