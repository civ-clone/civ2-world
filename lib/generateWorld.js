"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateWorld = exports.rollSettings = void 0;
const terrain_1 = require("../data/terrain");
// The original looks for a free tile until it finds one. A map with none, which only a size too small for a game has,
//  would keep it looking for ever, so this gives up: far beyond any search on a real map.
const SEARCHES = 10000;
/** How many rivers are tried, at most. */
const RIVER_ATTEMPTS = 1024;
const rollWith = (randomNumberGenerator) => (sides) => sides <= 1 ? 0 : Math.floor(randomNumberGenerator() * 0x8000) % sides;
/**
 * The settings of a world nobody chose any for: each at random, but the land's form is varied two times in three, and
 *  otherwise goes with how much there is of it (`game_setup.cpp` `setup_net_random_world`, and the same for a game alone). Any that are `chosen` are kept, and not
 *  rolled for.
 */
const rollSettings = (randomNumberGenerator, chosen = {}) => {
    var _a, _b, _c, _d, _e;
    const roll = rollWith(randomNumberGenerator), any = () => (roll(3) - 1), landMass = (_a = chosen.landMass) !== null && _a !== void 0 ? _a : any(), landForm = (_b = chosen.landForm) !== null && _b !== void 0 ? _b : (roll(3) === 0 ? landMass : 0), temperature = (_c = chosen.temperature) !== null && _c !== void 0 ? _c : any(), climate = (_d = chosen.climate) !== null && _d !== void 0 ? _d : any(), age = (_e = chosen.age) !== null && _e !== void 0 ? _e : any();
    return { landMass, landForm, climate, temperature, age };
};
exports.rollSettings = rollSettings;
class WorldMaker {
    constructor(grid, settings, randomNumberGenerator) {
        // The first and last rows land may be on. One pole or the other is kept clear.
        this.firstRow = 0;
        const tiles = grid.tilesAcross * grid.height;
        this.grid = grid;
        this.settings = settings;
        this.roll = rollWith(randomNumberGenerator);
        this.land = new Uint8Array(tiles);
        this.river = new Uint8Array(tiles);
        this.terrain = new Uint8Array(tiles).fill(terrain_1.OCEAN);
        this.lastRow = grid.height - 1;
    }
    make() {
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
    scaled(count) {
        return this.grid.isOriginal
            ? count
            : Math.round(count * Math.min(1, this.land.length / 2000));
    }
    // --- Land --------------------------------------------------------------------------------------------------------
    /** Landmasses until there's enough land, then 63 islets (`mapgen_place_landmasses`). */
    placeLand() {
        const { landMass, landForm } = this.settings, tiles = this.land.length, target = Math.floor((Math.floor(tiles / 400) *
            ((landMass * 8 + 8 + Math.max(landForm, 0) * 8) * 5 + 80) *
            8) /
            10);
        if (this.roll(2) === 0) {
            this.lastRow = this.grid.height - 5;
        }
        else {
            this.firstRow = 4;
        }
        // Land laid over land counts again, so there's less of it than `target`. At least one tile is laid each time.
        let placed = 0, passes = 0;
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
    addLandmass(islet) {
        const { grid, land, roll } = this, { landForm } = this.settings, margin = 4 * grid.columnsPerTile, covered = new Uint8Array(land.length);
        let x = 0, y = 0;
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
        }
        else {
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
    walkLand(covered, x, y) {
        const { corners } = this.grid, half = corners.length / 2, wide = this.settings.landForm === 1;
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
    walkIslet(covered, x, y) {
        const { edges } = this.grid;
        for (let steps = this.roll(16) + 1; steps > 0 && this.isLandRow(y); steps--) {
            this.cover(covered, x, y);
            const [dx, dy] = edges[this.roll(edges.length)];
            x += dx;
            y += dy;
        }
    }
    /** A tile and the two across its first two edges (`mapgen_mark_tile_cluster`). */
    coverCluster(covered, x, y) {
        const [first, second] = this.grid.edges;
        this.cover(covered, x, y);
        this.cover(covered, x + first[0], y + first[1]);
        this.cover(covered, x + second[0], y + second[1]);
    }
    cover(covered, x, y) {
        const index = this.isLandRow(y)
            ? this.grid.indexAt(this.grid.wrap(x), y)
            : -1;
        if (index !== -1) {
            covered[index] = 1;
        }
    }
    isLandRow(y) {
        return y >= this.firstRow && y <= this.lastRow;
    }
    isLand(x, y) {
        const index = this.grid.indexAt(x, y);
        return index !== -1 && this.land[index] !== 0;
    }
    /**
     * Of four tiles that meet at a corner, two opposite ones that are land are joined by the others
     *  (`mapgen_fill_diagonal_gaps`), and the search goes back a little to see what that changed. Only three tiles meet
     *  on the hexagonal grid, so there are no such gaps.
     */
    fillDiagonalGaps() {
        const { grid, land } = this, { columnsPerTile, edges, corners } = grid;
        if (edges.length !== 4) {
            return;
        }
        for (let y = 1; y < grid.height - 2; y++) {
            for (let x = grid.column(0, y); x < grid.width - columnsPerTile; x += columnsPerTile) {
                const [near, first, second, far] = [[0, 0], edges[0], edges[1], corners[0]].map(([dx, dy]) => grid.indexAt(x + dx, y + dy)), alongSide = land[first] !== 0 && land[second] !== 0, across = land[near] !== 0 && land[far] !== 0, neither = land[first] === 0 && land[second] === 0, nor = land[near] === 0 && land[far] === 0;
                if (!((alongSide && nor) || (across && neither))) {
                    continue;
                }
                land[first] = land[second] = land[far] = 1;
                if (y >= 2) {
                    x += x >= columnsPerTile ? -1 : columnsPerTile - 1;
                    y--;
                }
                else if (x >= columnsPerTile) {
                    x -= columnsPerTile;
                }
            }
        }
    }
    // --- Terrain -----------------------------------------------------------------------------------------------------
    /** How many rows `y` is from the middle one. */
    fromEquator(y) {
        return Math.abs((this.grid.height >> 1) - y);
    }
    isTropical(y) {
        return this.fromEquator(y) < Math.floor((this.grid.height * 3) / 10);
    }
    /**
     * Hills where two landmasses overlap and Mountains where more do. Other land goes by how far from the equator it is,
     *  give or take, and how warm the world is: Desert, Plains, Tundra, then Glacier (`mapgen_assign_base_terrain`).
     */
    assignTerrain() {
        const { grid, land, roll, terrain } = this, twelfth = Math.floor(grid.height / 12), band = twelfth < 3 ? 2 : twelfth, middle = (grid.height >> 1) + 8;
        terrain.forEach((_, index) => {
            if (land[index] === 0) {
                return;
            }
            if (land[index] > 1) {
                terrain[index] = land[index] === 2 ? terrain_1.HILLS : terrain_1.MOUNTAINS;
                return;
            }
            const y = Math.floor(index / grid.tilesAcross) + 1, 
            // Which side of the equator it's on is one roll, and how far from it another.
            south = y + roll(16) >= middle, distance = (y + roll(16) - middle) * (south ? 1 : -1), latitude = Math.floor(Math.max(distance - this.settings.temperature * 3, 0) / band);
            terrain[index] =
                latitude === 0
                    ? terrain_1.DESERT
                    : latitude < 4
                        ? terrain_1.PLAINS
                        : latitude === 4
                            ? roll(2) === 0
                                ? terrain_1.PLAINS
                                : terrain_1.TUNDRA
                            : latitude < 7
                                ? terrain_1.TUNDRA
                                : terrain_1.GLACIER;
        });
    }
    /**
     * Rain, picked up over the sea and dropped on the land beyond it: along each row eastwards, then a row westwards
     *  (`mapgen_apply_rainfall`).
     */
    applyRainfall() {
        const { grid, roll, terrain } = this, { climate } = this.settings, across = grid.tilesAcross;
        for (let y = 0; y < grid.height; y++) {
            const latitude = this.fromEquator(y), most = climate * 4 + 4 + Math.abs((grid.height >> 2) - latitude), start = y * across;
            let rain = most < 1 ? 0 : roll(most + 1);
            for (let index = start; index < start + across; index++) {
                const type = terrain[index];
                if (type === terrain_1.OCEAN) {
                    if (rain < most) {
                        rain++;
                    }
                    continue;
                }
                if (rain <= 0) {
                    continue;
                }
                rain -= roll(7 - climate * 2);
                if (type === terrain_1.DESERT) {
                    terrain[index] = terrain_1.PLAINS;
                }
                else if (type === terrain_1.PLAINS) {
                    terrain[index] = terrain_1.GRASSLAND;
                }
                else if (type === terrain_1.HILLS || type === terrain_1.TUNDRA) {
                    terrain[index] = terrain_1.FOREST;
                }
                else if (type === terrain_1.MOUNTAINS) {
                    rain -= 3;
                }
            }
            // The original goes back over the row as far from the other pole, not this one, with this row's latitude.
            const last = terrain.length - 1 - start;
            rain = 0;
            for (let index = last; index > last - across; index--) {
                const type = terrain[index];
                if (type === terrain_1.OCEAN) {
                    if (rain < (latitude >> 1) + climate + 1) {
                        rain++;
                    }
                    continue;
                }
                if (rain <= 0) {
                    continue;
                }
                rain -= roll(5 - climate * 2);
                if (type === terrain_1.DESERT || type === terrain_1.TUNDRA) {
                    terrain[index] = terrain_1.PLAINS;
                }
                else if (type === terrain_1.PLAINS) {
                    terrain[index] = terrain_1.GRASSLAND;
                }
                else if (type === terrain_1.GRASSLAND) {
                    terrain[index] = !this.isTropical(y)
                        ? terrain_1.FOREST
                        : latitude < 10
                            ? terrain_1.JUNGLE
                            : terrain_1.SWAMP;
                    rain -= 2;
                }
                else if (type === terrain_1.HILLS || type === terrain_1.SWAMP) {
                    terrain[index] = terrain_1.FOREST;
                }
                else if (type === terrain_1.MOUNTAINS) {
                    rain -= 3;
                }
            }
        }
    }
    /** A tile anywhere on the map. */
    rollTile() {
        const y = this.roll(this.grid.height);
        return [this.grid.column(this.roll(this.grid.tilesAcross), y), y];
    }
    /** A tile anywhere, then one beside it, and so on, `count` in all; those off the map are passed over. */
    wander(count, visit, startsAnew = () => { }) {
        const { grid } = this;
        let x = 0, y = 0;
        for (let i = 0; i < count; i++) {
            if (i % 2 === 0) {
                [x, y] = this.rollTile();
                startsAnew();
            }
            else {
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
    age() {
        const { terrain } = this;
        this.wander(this.scaled((this.settings.age * 5 + 10) * 160), (x, y, index) => {
            switch (terrain[index]) {
                case terrain_1.DESERT:
                    terrain[index] = terrain_1.PLAINS;
                    break;
                case terrain_1.PLAINS:
                case terrain_1.TUNDRA:
                    terrain[index] = terrain_1.HILLS;
                    break;
                case terrain_1.GRASSLAND:
                    terrain[index] = terrain_1.FOREST;
                    break;
                case terrain_1.FOREST:
                    terrain[index] = this.isTropical(y) ? terrain_1.JUNGLE : terrain_1.PLAINS;
                    break;
                case terrain_1.HILLS:
                case terrain_1.GLACIER:
                    terrain[index] = terrain_1.MOUNTAINS;
                    break;
                case terrain_1.MOUNTAINS:
                    if (this.canBeLake(x, y)) {
                        terrain[index] = terrain_1.OCEAN;
                    }
                    break;
                case terrain_1.SWAMP:
                    terrain[index] = terrain_1.GRASSLAND;
                    break;
                case terrain_1.JUNGLE:
                    terrain[index] = terrain_1.SWAMP;
            }
        });
    }
    /** Whether the tiles over each corner of one are land, away from the map's edges (`mapgen_try_place_lake`). */
    canBeLake(x, y) {
        const { grid, terrain } = this;
        return (x >= grid.columnsPerTile &&
            x < grid.width - grid.columnsPerTile &&
            y >= 2 &&
            y < grid.height - 2 &&
            grid.corners.every(([dx, dy]) => terrain[grid.indexAt(grid.wrap(x + dx), y + dy)] !== terrain_1.OCEAN));
    }
    /**
     * Land becomes what most of the land around it is, less so the older the world is and not at all in the oldest; the
     *  climate and temperature have a say (`mapgen_smooth_terrain`).
     */
    smooth() {
        const { grid, terrain } = this, { age, climate, temperature } = this.settings, leaning = new Array(terrain_1.terrains.length).fill(0);
        if (climate === -1) {
            leaning[terrain_1.DESERT]++;
            leaning[terrain_1.PLAINS]++;
            leaning[terrain_1.SWAMP]--;
        }
        else if (climate === 1) {
            leaning[terrain_1.GRASSLAND]++;
            leaning[terrain_1.SWAMP]++;
            if (temperature > -1) {
                leaning[terrain_1.JUNGLE]++;
            }
        }
        if (temperature === -1) {
            leaning[terrain_1.TUNDRA]++;
            leaning[terrain_1.FOREST]++;
            leaning[terrain_1.DESERT]--;
        }
        else if (temperature === 1) {
            leaning[terrain_1.PLAINS]++;
            leaning[terrain_1.TUNDRA]--;
            leaning[terrain_1.GLACIER]--;
            if (climate === -1) {
                leaning[terrain_1.GRASSLAND]--;
                leaning[terrain_1.JUNGLE]--;
            }
        }
        // What the tile before became: the next is left alone if it's that already.
        let before = -1;
        this.wander(this.scaled((1 - age) * 800), (x, y, index) => {
            const own = terrain[index];
            if (own === terrain_1.OCEAN || own === before) {
                return;
            }
            const votes = [...leaning];
            grid.around.forEach(({ step: [dx, dy], edge }) => {
                const beside = grid.indexAt(grid.wrap(x + dx), y + dy), type = beside === -1 ? terrain_1.OCEAN : terrain[beside];
                if (type === terrain_1.OCEAN) {
                    return;
                }
                // Anything but open land draws more of its own.
                if (type > terrain_1.GRASSLAND && own > terrain_1.GRASSLAND && votes[type] !== 0) {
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
        }, () => (before = -1));
    }
    // --- Rivers and poles --------------------------------------------------------------------------------------------
    /**
     * Rivers (`mapgen_place_rivers`): each from anywhere on land but Mountains, along edges, turning one way or the other
     *  at every step, until it's beside the sea, meets an earlier river or leaves the map. It changes the land it
     *  crosses. One that's too short is taken back.
     */
    placeRivers() {
        const { grid, river, roll, terrain } = this, { climate, landMass } = this.settings, wanted = landMass * 2 + climate * 2 + 12, turns = grid.edges.length;
        for (let attempt = 1, placed = 0; attempt <= RIVER_ATTEMPTS && placed < wanted; attempt++) {
            const terrainBefore = terrain.slice(), riverBefore = river.slice(), start = this.riverStart();
            if (start === null) {
                return;
            }
            let [x, y] = start, index = grid.indexAt(x, y), direction = roll(turns), length = 0, ended = false;
            while (!ended) {
                // Over a tile it has crossed already, it's as if for the first time.
                if (!riverBefore[index]) {
                    terrain[index] = this.watered(terrainBefore[index], length);
                }
                river[index] = 1;
                length++;
                ended = grid.edges.some(([dx, dy]) => {
                    const beside = grid.indexAt(grid.wrap(x + dx), y + dy);
                    return beside !== -1 && terrain[beside] === terrain_1.OCEAN;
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
            }
            else {
                terrain.set(terrainBefore);
                river.set(riverBefore);
            }
        }
    }
    riverStart() {
        for (let search = 0; search < SEARCHES; search++) {
            const [x, y] = this.rollTile(), type = this.terrain[this.grid.indexAt(x, y)];
            if (type !== terrain_1.MOUNTAINS && type !== terrain_1.OCEAN) {
                return [x, y];
            }
        }
        return null;
    }
    /** What a river makes of `type`, `length` tiles from its source. */
    watered(type, length) {
        switch (type) {
            case terrain_1.DESERT:
                return this.roll(10) > 1 || length > 3 ? terrain_1.GRASSLAND : terrain_1.PLAINS;
            case terrain_1.PLAINS:
                return this.roll(10) > 3 ? terrain_1.GRASSLAND : terrain_1.PLAINS;
            case terrain_1.FOREST:
                return this.roll(10) > 2 ? terrain_1.GRASSLAND : terrain_1.FOREST;
            case terrain_1.HILLS:
            case terrain_1.MOUNTAINS:
                return terrain_1.GRASSLAND;
            case terrain_1.TUNDRA:
                return terrain_1.PLAINS;
            case terrain_1.GLACIER:
                return terrain_1.TUNDRA;
            case terrain_1.SWAMP:
                return this.roll(10) > 3 ? terrain_1.JUNGLE : terrain_1.SWAMP;
            default:
                return type;
        }
    }
    /**
     * The original rolls once for each tropical Forest within a city's reach of a river's source, and does nothing with
     *  it. Rolled here too, so that everything after it is the original's; the other grids have no original to match.
     */
    rollForForests([x, y]) {
        const { grid } = this, [first, second] = grid.edges;
        if (!grid.isOriginal) {
            return;
        }
        for (let a = -2; a <= 2; a++) {
            for (let b = -2; b <= 2; b++) {
                const row = y + a * first[1] + b * second[1], index = grid.indexAt(grid.wrap(x + a * first[0] + b * second[0]), row);
                if ((a !== 0 || b !== 0) &&
                    Math.abs(a * b) !== 4 &&
                    index !== -1 &&
                    this.terrain[index] === terrain_1.FOREST &&
                    this.isTropical(row)) {
                    this.roll(0x8000);
                }
            }
        }
    }
    /**
     * The first and last rows are Glacier, sea and all, then Tundra is dotted over them and the rows beside them
     *  (`mapgen_place_polar_caps`). In a world whose first and last rows are neighbours, that's one cap across both.
     */
    placePolarCaps() {
        const { grid, river, roll, terrain } = this, { height, tilesAcross } = grid, set = (row, across, type) => {
            terrain[row * tilesAcross + across] = type;
            river[row * tilesAcross + across] = 0;
        };
        for (let across = 0; across < tilesAcross; across++) {
            set(0, across, terrain_1.GLACIER);
            set(height - 1, across, terrain_1.GLACIER);
        }
        for (let i = 0; i < tilesAcross >> 2; i++) {
            [0, 1, height - 1, height - 2].forEach((row) => set(row, roll(tilesAcross), terrain_1.TUNDRA));
        }
    }
}
/** A world on `grid`, as `settings` say, from `randomNumberGenerator`'s rolls. */
const generateWorld = (grid, settings, randomNumberGenerator) => new WorldMaker(grid, settings, randomNumberGenerator).make();
exports.generateWorld = generateWorld;
exports.default = exports.generateWorld;
//# sourceMappingURL=generateWorld.js.map