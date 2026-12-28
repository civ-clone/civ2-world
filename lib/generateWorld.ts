import {
  DESERT,
  FOREST,
  GLACIER,
  GRASSLAND,
  HILLS,
  JUNGLE,
  MOUNTAINS,
  OCEAN,
  PLAINS,
  SWAMP,
  TUNDRA,
  terrains,
} from '../data/terrain';
import WorldGrid, { Step } from './worldGrid';

// Civilization II's random world (OpenCiv2 `src/auto/map.cpp` `map_generate` and the `mapgen_*` it calls,
//  richardpenman/civ2@49f26ec), roll for roll: with the original's random numbers and settings it makes the original's
//  world, tile for tile (`tests/generateWorld.test`), on the original's staggered isometric grid.
//
// On the square and hexagonal grids the same steps are taken along those grids' own edges and corners (`WorldGrid`).
//
// The original's flat worlds, which don't wrap east to west, aren't offered.

export type Setting = -1 | 0 | 1;

/** What a new game chooses about its world, each from -1 to 1 (`setup_custom_world`). */
export interface WorldSettings {
  /** How much land: small, normal or large. */
  landMass: Setting;
  /** How it lies: an archipelago, varied, or continents. */
  landForm: Setting;
  /** Arid, normal or wet. */
  climate: Setting;
  /** Cool, temperate or warm. */
  temperature: Setting;
  /** Three, four or five billion years. */
  age: Setting;
}

export interface GeneratedWorld {
  /** Each tile's terrain, as its row in `data/terrain`, row by row. */
  terrain: Uint8Array;
  /** 1 on each tile with a river. */
  river: Uint8Array;
}

// The original looks for a free tile until it finds one. A map with none, which only a size too small for a game has,
//  would keep it looking for ever, so this gives up: far beyond any search on a real map.
const SEARCHES = 10000;

/** How many rivers are tried, at most. */
const RIVER_ATTEMPTS = 1024;

/** A roll from 0 to `sides` - 1, as `rand() % sides` gives, and no roll at all when there's only one answer. */
type Roll = (sides: number) => number;

const rollWith =
  (randomNumberGenerator: () => number): Roll =>
  (sides) =>
    sides <= 1 ? 0 : Math.floor(randomNumberGenerator() * 0x8000) % sides;

/**
 * The settings of a world nobody chose any for: each at random, but the land's form is varied two times in three, and
 *  otherwise goes with how much there is of it (`game_setup.cpp` `setup_net_random_world`, and the same for a game alone). Any that are `chosen` are kept, and not
 *  rolled for.
 */
export const rollSettings = (
  randomNumberGenerator: () => number,
  chosen: Partial<WorldSettings> = {}
): WorldSettings => {
  const roll = rollWith(randomNumberGenerator),
    any = (): Setting => (roll(3) - 1) as Setting,
    landMass = chosen.landMass ?? any(),
    landForm = chosen.landForm ?? (roll(3) === 0 ? landMass : 0),
    temperature = chosen.temperature ?? any(),
    climate = chosen.climate ?? any(),
    age = chosen.age ?? any();

  return { landMass, landForm, climate, temperature, age };
};

class WorldMaker {
  private readonly grid: WorldGrid;
  // How many landmasses cover each tile: none for sea, then flat land, hills and mountains.
  private readonly land: Uint8Array;
  private readonly river: Uint8Array;
  private readonly roll: Roll;
  private readonly settings: WorldSettings;
  private readonly terrain: Uint8Array;
  // The first and last rows land may be on. One pole or the other is kept clear.
  private firstRow = 0;
  private lastRow: number;

  constructor(
    grid: WorldGrid,
    settings: WorldSettings,
    randomNumberGenerator: () => number
  ) {
    const tiles = grid.tilesAcross * grid.height;

    this.grid = grid;
    this.settings = settings;
    this.roll = rollWith(randomNumberGenerator);
    this.land = new Uint8Array(tiles);
    this.river = new Uint8Array(tiles);
    this.terrain = new Uint8Array(tiles).fill(OCEAN);
    this.lastRow = grid.height - 1;
  }

  make(): GeneratedWorld {
    this.placeLand();
    this.fillDiagonalGaps();
    this.assignTerrain();
    this.applyRainfall();
    this.age();
    this.smooth();
    this.placeRivers();
    this.placePolarCaps();

    return { terrain: this.terrain, river: this.river };
  }

  /**
   * `count`, one of the original's that are the same whatever the map's size. They crowd a map smaller than its Small,
   *  2,000 tiles: at 1,000 more than half is land, and a third of that Mountains. That's its own way with such a size,
   *  and is kept on its own grid, but New Game's smallest maps on the other grids are 1,000 tiles, so there it's fewer in
   *  proportion.
   */
  private scaled(count: number): number {
    return this.grid.isOriginal
      ? count
      : Math.round(count * Math.min(1, this.land.length / 2000));
  }

  // --- Land --------------------------------------------------------------------------------------------------------

  /** Landmasses until there's enough land, then 63 islets (`mapgen_place_landmasses`). */
  private placeLand(): void {
    const { landMass, landForm } = this.settings,
      tiles = this.land.length,
      target = Math.floor(
        (Math.floor(tiles / 400) *
          ((landMass * 8 + 8 + Math.max(landForm, 0) * 8) * 5 + 80) *
          8) /
          10
      );

    if (this.roll(2) === 0) {
      this.lastRow = this.grid.height - 5;
    } else {
      this.firstRow = 4;
    }

    // Land laid over land counts again, so there's less of it than `target`. At least one tile is laid each time.
    let placed = 0,
      passes = 0;

    do {
      placed += this.addLandmass(false);
    } while (placed < target && ++passes < tiles);

    // As many as would make 64 with the landmasses there are; but the original counts those before any tile is land, so
    //  it always finds none.
    for (let i = 0; i < this.scaled(63); i++) {
      this.addLandmass(true);
    }
  }

  /** One landmass or islet, somewhere away from the edges; how many tiles it covers (`mapgen_add_landmass`). */
  private addLandmass(islet: boolean): number {
    const { grid, land, roll } = this,
      { landForm } = this.settings,
      margin = 4 * grid.columnsPerTile,
      covered = new Uint8Array(land.length);
    let x = 0,
      y = 0;

    for (let search = 0; search < SEARCHES; search++) {
      x = roll(grid.width - margin * 2) + margin;
      y = roll(grid.height - 8) + 4;

      // An archipelago's land always starts in the sea, as islets do; other land may start on land already there.
      if (!islet && roll(landForm + 2) !== 0) {
        break;
      }

      if (!this.isLand(x, y)) {
        break;
      }
    }

    if (!islet) {
      this.walkLand(covered, x, y);
    } else {
      const more = roll(10);

      this.walkIslet(covered, x, y);

      if (more > 6) {
        this.walkIslet(covered, x, y);
      }

      if (more > 8) {
        this.walkIslet(covered, x, y);
      }
    }

    let count = 0;

    covered.forEach((value, index) => {
      if (value) {
        land[index]++;
        count++;
      }
    });

    return count;
  }

  /** A walk over corners, three tiles wide, or wider for continents (`mapgen_land_walk`, `mapgen_land_walk_wide`). */
  private walkLand(covered: Uint8Array, x: number, y: number): void {
    const { corners } = this.grid,
      half = corners.length / 2,
      wide = this.settings.landForm === 1;
    let steps = this.roll(wide ? 48 : 64);

    if (this.isLand(x, y)) {
      steps >>= 1;
    }

    for (steps++; steps > 0 && this.isLandRow(y); steps--) {
      this.coverCluster(covered, x, y);

      if (wide) {
        // Each corner and the one opposite.
        for (let corner = 0; corner < half; corner++) {
          [corners[corner], corners[corner + half]].forEach(([dx, dy]) => {
            if (this.roll(4) === 0) {
              this.coverCluster(covered, x + dx, y + dy);
            }
          });
        }
      }

      const [dx, dy] = corners[this.roll(corners.length)];

      x += dx;
      y += dy;
    }
  }

  /** A short walk along edges, one tile wide (`mapgen_islet_walk`). */
  private walkIslet(covered: Uint8Array, x: number, y: number): void {
    const { edges } = this.grid;

    for (
      let steps = this.roll(16) + 1;
      steps > 0 && this.isLandRow(y);
      steps--
    ) {
      this.cover(covered, x, y);

      const [dx, dy] = edges[this.roll(edges.length)];

      x += dx;
      y += dy;
    }
  }

  /** A tile and the two across its first two edges (`mapgen_mark_tile_cluster`). */
  private coverCluster(covered: Uint8Array, x: number, y: number): void {
    const [first, second] = this.grid.edges;

    this.cover(covered, x, y);
    this.cover(covered, x + first[0], y + first[1]);
    this.cover(covered, x + second[0], y + second[1]);
  }

  private cover(covered: Uint8Array, x: number, y: number): void {
    const index = this.isLandRow(y)
      ? this.grid.indexAt(this.grid.wrap(x), y)
      : -1;

    if (index !== -1) {
      covered[index] = 1;
    }
  }

  private isLandRow(y: number): boolean {
    return y >= this.firstRow && y <= this.lastRow;
  }

  private isLand(x: number, y: number): boolean {
    const index = this.grid.indexAt(x, y);

    return index !== -1 && this.land[index] !== 0;
  }

  /**
   * Of four tiles that meet at a corner, two opposite ones that are land are joined by the others
   *  (`mapgen_fill_diagonal_gaps`), and the search goes back a little to see what that changed. Only three tiles meet
   *  on the hexagonal grid, so there are no such gaps.
   */
  private fillDiagonalGaps(): void {
    const { grid, land } = this,
      { columnsPerTile, edges, corners } = grid;

    if (edges.length !== 4) {
      return;
    }

    for (let y = 1; y < grid.height - 2; y++) {
      for (
        let x = grid.column(0, y);
        x < grid.width - columnsPerTile;
        x += columnsPerTile
      ) {
        const [near, first, second, far] = (
            [[0, 0], edges[0], edges[1], corners[0]] as Step[]
          ).map(([dx, dy]) => grid.indexAt(x + dx, y + dy)),
          alongSide = land[first] !== 0 && land[second] !== 0,
          across = land[near] !== 0 && land[far] !== 0,
          neither = land[first] === 0 && land[second] === 0,
          nor = land[near] === 0 && land[far] === 0;

        if (!((alongSide && nor) || (across && neither))) {
          continue;
        }

        land[first] = land[second] = land[far] = 1;

        if (y >= 2) {
          x += x >= columnsPerTile ? -1 : columnsPerTile - 1;
          y--;
        } else if (x >= columnsPerTile) {
          x -= columnsPerTile;
        }
      }
    }
  }

  // --- Terrain -----------------------------------------------------------------------------------------------------

  /** How many rows `y` is from the middle one. */
  private fromEquator(y: number): number {
    return Math.abs((this.grid.height >> 1) - y);
  }

  private isTropical(y: number): boolean {
    return this.fromEquator(y) < Math.floor((this.grid.height * 3) / 10);
  }

  /**
   * Hills where two landmasses overlap and Mountains where more do. Other land goes by how far from the equator it is,
   *  give or take, and how warm the world is: Desert, Plains, Tundra, then Glacier (`mapgen_assign_base_terrain`).
   */
  private assignTerrain(): void {
    const { grid, land, roll, terrain } = this,
      twelfth = Math.floor(grid.height / 12),
      band = twelfth < 3 ? 2 : twelfth,
      middle = (grid.height >> 1) + 8;

    terrain.forEach((_, index) => {
      if (land[index] === 0) {
        return;
      }

      if (land[index] > 1) {
        terrain[index] = land[index] === 2 ? HILLS : MOUNTAINS;

        return;
      }

      const y = Math.floor(index / grid.tilesAcross) + 1,
        // Which side of the equator it's on is one roll, and how far from it another.
        south = y + roll(16) >= middle,
        distance = (y + roll(16) - middle) * (south ? 1 : -1),
        latitude = Math.floor(
          Math.max(distance - this.settings.temperature * 3, 0) / band
        );

      terrain[index] =
        latitude === 0
          ? DESERT
          : latitude < 4
          ? PLAINS
          : latitude === 4
          ? roll(2) === 0
            ? PLAINS
            : TUNDRA
          : latitude < 7
          ? TUNDRA
          : GLACIER;
    });
  }

  /**
   * Rain, picked up over the sea and dropped on the land beyond it: along each row eastwards, then a row westwards
   *  (`mapgen_apply_rainfall`).
   */
  private applyRainfall(): void {
    const { grid, roll, terrain } = this,
      { climate } = this.settings,
      across = grid.tilesAcross;

    for (let y = 0; y < grid.height; y++) {
      const latitude = this.fromEquator(y),
        most = climate * 4 + 4 + Math.abs((grid.height >> 2) - latitude),
        start = y * across;
      let rain = most < 1 ? 0 : roll(most + 1);

      for (let index = start; index < start + across; index++) {
        const type = terrain[index];

        if (type === OCEAN) {
          if (rain < most) {
            rain++;
          }

          continue;
        }

        if (rain <= 0) {
          continue;
        }

        rain -= roll(7 - climate * 2);

        if (type === DESERT) {
          terrain[index] = PLAINS;
        } else if (type === PLAINS) {
          terrain[index] = GRASSLAND;
        } else if (type === HILLS || type === TUNDRA) {
          terrain[index] = FOREST;
        } else if (type === MOUNTAINS) {
          rain -= 3;
        }
      }

      // The original goes back over the row as far from the other pole, not this one, with this row's latitude.
      const last = terrain.length - 1 - start;

      rain = 0;

      for (let index = last; index > last - across; index--) {
        const type = terrain[index];

        if (type === OCEAN) {
          if (rain < (latitude >> 1) + climate + 1) {
            rain++;
          }

          continue;
        }

        if (rain <= 0) {
          continue;
        }

        rain -= roll(5 - climate * 2);

        if (type === DESERT || type === TUNDRA) {
          terrain[index] = PLAINS;
        } else if (type === PLAINS) {
          terrain[index] = GRASSLAND;
        } else if (type === GRASSLAND) {
          terrain[index] = !this.isTropical(y)
            ? FOREST
            : latitude < 10
            ? JUNGLE
            : SWAMP;
          rain -= 2;
        } else if (type === HILLS || type === SWAMP) {
          terrain[index] = FOREST;
        } else if (type === MOUNTAINS) {
          rain -= 3;
        }
      }
    }
  }

  /** A tile anywhere on the map. */
  private rollTile(): [number, number] {
    const y = this.roll(this.grid.height);

    return [this.grid.column(this.roll(this.grid.tilesAcross), y), y];
  }

  /** A tile anywhere, then one beside it, and so on, `count` in all; those off the map are passed over. */
  private wander(
    count: number,
    visit: (x: number, y: number, index: number) => void,
    startsAnew: () => void = () => {}
  ): void {
    const { grid } = this;
    let x = 0,
      y = 0;

    for (let i = 0; i < count; i++) {
      if (i % 2 === 0) {
        [x, y] = this.rollTile();
        startsAnew();
      } else {
        const [dx, dy] = grid.around[this.roll(grid.around.length)].step;

        x = grid.wrap(x + dx);
        y += dy;
      }

      const index = grid.indexAt(x, y);

      if (index !== -1) {
        visit(x, y, index);
      }
    }
  }

  /**
   * The world grows older, a tile at a time: Desert to Plains, Plains to Hills, Hills to Mountains, and so on, and a
   *  Mountain inland to a lake (`mapgen_age_terrain`). The same number of tiles whatever the map's size.
   */
  private age(): void {
    const { terrain } = this;

    this.wander(
      this.scaled((this.settings.age * 5 + 10) * 160),
      (x, y, index) => {
        switch (terrain[index]) {
          case DESERT:
            terrain[index] = PLAINS;

            break;

          case PLAINS:
          case TUNDRA:
            terrain[index] = HILLS;

            break;

          case GRASSLAND:
            terrain[index] = FOREST;

            break;

          case FOREST:
            terrain[index] = this.isTropical(y) ? JUNGLE : PLAINS;

            break;

          case HILLS:
          case GLACIER:
            terrain[index] = MOUNTAINS;

            break;

          case MOUNTAINS:
            if (this.canBeLake(x, y)) {
              terrain[index] = OCEAN;
            }

            break;

          case SWAMP:
            terrain[index] = GRASSLAND;

            break;

          case JUNGLE:
            terrain[index] = SWAMP;
        }
      }
    );
  }

  /** Whether the tiles over each corner of one are land, away from the map's edges (`mapgen_try_place_lake`). */
  private canBeLake(x: number, y: number): boolean {
    const { grid, terrain } = this;

    return (
      x >= grid.columnsPerTile &&
      x < grid.width - grid.columnsPerTile &&
      y >= 2 &&
      y < grid.height - 2 &&
      grid.corners.every(
        ([dx, dy]) => terrain[grid.indexAt(grid.wrap(x + dx), y + dy)] !== OCEAN
      )
    );
  }

  /**
   * Land becomes what most of the land around it is, less so the older the world is and not at all in the oldest; the
   *  climate and temperature have a say (`mapgen_smooth_terrain`).
   */
  private smooth(): void {
    const { grid, terrain } = this,
      { age, climate, temperature } = this.settings,
      leaning = new Array<number>(terrains.length).fill(0);

    if (climate === -1) {
      leaning[DESERT]++;
      leaning[PLAINS]++;
      leaning[SWAMP]--;
    } else if (climate === 1) {
      leaning[GRASSLAND]++;
      leaning[SWAMP]++;

      if (temperature > -1) {
        leaning[JUNGLE]++;
      }
    }

    if (temperature === -1) {
      leaning[TUNDRA]++;
      leaning[FOREST]++;
      leaning[DESERT]--;
    } else if (temperature === 1) {
      leaning[PLAINS]++;
      leaning[TUNDRA]--;
      leaning[GLACIER]--;

      if (climate === -1) {
        leaning[GRASSLAND]--;
        leaning[JUNGLE]--;
      }
    }

    // What the tile before became: the next is left alone if it's that already.
    let before = -1;

    this.wander(
      this.scaled((1 - age) * 800),
      (x, y, index) => {
        const own = terrain[index];

        if (own === OCEAN || own === before) {
          return;
        }

        const votes = [...leaning];

        grid.around.forEach(({ step: [dx, dy], edge }) => {
          const beside = grid.indexAt(grid.wrap(x + dx), y + dy),
            type = beside === -1 ? OCEAN : terrain[beside];

          if (type === OCEAN) {
            return;
          }

          // Anything but open land draws more of its own.
          if (type > GRASSLAND && own > GRASSLAND && votes[type] !== 0) {
            votes[type]++;
          }

          votes[type] += edge ? 2 : 1;
        });

        let most = 0;

        votes.forEach((count, type) => {
          if (count > most) {
            most = count;
            terrain[index] = before = type;
          }
        });
      },
      () => (before = -1)
    );
  }

  // --- Rivers and poles --------------------------------------------------------------------------------------------

  /**
   * Rivers (`mapgen_place_rivers`): each from anywhere on land but Mountains, along edges, turning one way or the other
   *  at every step, until it's beside the sea, meets an earlier river or leaves the map. It changes the land it
   *  crosses. One that's too short is taken back.
   */
  private placeRivers(): void {
    const { grid, river, roll, terrain } = this,
      { climate, landMass } = this.settings,
      wanted = landMass * 2 + climate * 2 + 12,
      turns = grid.edges.length;

    for (
      let attempt = 1, placed = 0;
      attempt <= RIVER_ATTEMPTS && placed < wanted;
      attempt++
    ) {
      const terrainBefore = terrain.slice(),
        riverBefore = river.slice(),
        start = this.riverStart();

      if (start === null) {
        return;
      }

      let [x, y] = start,
        index = grid.indexAt(x, y),
        direction = roll(turns),
        length = 0,
        ended = false;

      while (!ended) {
        // Over a tile it has crossed already, it's as if for the first time.
        if (!riverBefore[index]) {
          terrain[index] = this.watered(terrainBefore[index], length);
        }

        river[index] = 1;
        length++;

        ended = grid.edges.some(([dx, dy]) => {
          const beside = grid.indexAt(grid.wrap(x + dx), y + dy);

          return beside !== -1 && terrain[beside] === OCEAN;
        });

        direction = (direction + roll(2) - (length & 1) + turns) % turns;

        x = grid.wrap(x + grid.edges[direction][0]);
        y += grid.edges[direction][1];
        index = grid.indexAt(x, y);
        ended = ended || index === -1 || riverBefore[index] === 1;
      }

      if (length >= 5 - Math.floor(attempt / 800)) {
        placed++;
        this.rollForForests(start);
      } else {
        terrain.set(terrainBefore);
        river.set(riverBefore);
      }
    }
  }

  private riverStart(): [number, number] | null {
    for (let search = 0; search < SEARCHES; search++) {
      const [x, y] = this.rollTile(),
        type = this.terrain[this.grid.indexAt(x, y)];

      if (type !== MOUNTAINS && type !== OCEAN) {
        return [x, y];
      }
    }

    return null;
  }

  /** What a river makes of `type`, `length` tiles from its source. */
  private watered(type: number, length: number): number {
    switch (type) {
      case DESERT:
        return this.roll(10) > 1 || length > 3 ? GRASSLAND : PLAINS;

      case PLAINS:
        return this.roll(10) > 3 ? GRASSLAND : PLAINS;

      case FOREST:
        return this.roll(10) > 2 ? GRASSLAND : FOREST;

      case HILLS:
      case MOUNTAINS:
        return GRASSLAND;

      case TUNDRA:
        return PLAINS;

      case GLACIER:
        return TUNDRA;

      case SWAMP:
        return this.roll(10) > 3 ? JUNGLE : SWAMP;

      default:
        return type;
    }
  }

  /**
   * The original rolls once for each tropical Forest within a city's reach of a river's source, and does nothing with
   *  it. Rolled here too, so that everything after it is the original's; the other grids have no original to match.
   */
  private rollForForests([x, y]: [number, number]): void {
    const { grid } = this,
      [first, second] = grid.edges;

    if (!grid.isOriginal) {
      return;
    }

    for (let a = -2; a <= 2; a++) {
      for (let b = -2; b <= 2; b++) {
        const row = y + a * first[1] + b * second[1],
          index = grid.indexAt(
            grid.wrap(x + a * first[0] + b * second[0]),
            row
          );

        if (
          (a !== 0 || b !== 0) &&
          Math.abs(a * b) !== 4 &&
          index !== -1 &&
          this.terrain[index] === FOREST &&
          this.isTropical(row)
        ) {
          this.roll(0x8000);
        }
      }
    }
  }

  /**
   * The first and last rows are Glacier, sea and all, then Tundra is dotted over them and the rows beside them
   *  (`mapgen_place_polar_caps`). In a world whose first and last rows are neighbours, that's one cap across both.
   */
  private placePolarCaps(): void {
    const { grid, river, roll, terrain } = this,
      { height, tilesAcross } = grid,
      set = (row: number, across: number, type: number): void => {
        terrain[row * tilesAcross + across] = type;
        river[row * tilesAcross + across] = 0;
      };

    for (let across = 0; across < tilesAcross; across++) {
      set(0, across, GLACIER);
      set(height - 1, across, GLACIER);
    }

    for (let i = 0; i < tilesAcross >> 2; i++) {
      [0, 1, height - 1, height - 2].forEach((row) =>
        set(row, roll(tilesAcross), TUNDRA)
      );
    }
  }
}

/** A world on `grid`, as `settings` say, from `randomNumberGenerator`'s rolls. */
export const generateWorld = (
  grid: WorldGrid,
  settings: WorldSettings,
  randomNumberGenerator: () => number
): GeneratedWorld =>
  new WorldMaker(grid, settings, randomNumberGenerator).make();

export default generateWorld;
