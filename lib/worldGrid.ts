import { ITopology } from '@civ-clone/core-world/Topology';

/** A step on the grid, `[dx, dy]`, in the generator's own columns (`WorldGrid`). */
export type Step = readonly [number, number];

/**
 * A grid as Civilization II's generator walks it (`lib/generateWorld`). Its rows are the map's. Its columns are half a
 *  tile apart on a grid whose odd rows are shifted by half a tile, as in Civilization II's doubled x, so that a step is
 *  the same `[dx, dy]` from every row; on the square grid they are a tile apart.
 *
 * Every step comes from the topology's own edges, so the same walks run on the square and hexagonal grids:
 *  - `edges`: to each tile sharing an edge, in the topology's order. On Civilization II's grid, NE SE SW NW.
 *  - `corners`: over each corner, which is one edge then the next. On Civilization II's grid, E S W N. The hexagonal
 *    grid's lead to the six tiles just beyond those that touch.
 *  - `around`: to each tile beside this one, and whether they share an edge. Clockwise, from the first edge.
 *
 * Columns wrap, but rows never do, even in a world whose top and bottom rows are neighbours: the first and last rows
 *  are the poles (`map_in_bounds`).
 */
export class WorldGrid {
  readonly around: readonly { step: Step; edge: boolean }[];
  /** How many columns apart two tiles of a row are: 2 on a staggered grid, 1 on the square one. */
  readonly columnsPerTile: 1 | 2;
  readonly corners: readonly Step[];
  readonly edges: readonly Step[];
  readonly height: number;
  /** Whether it's Civilization II's own, the staggered isometric grid. */
  readonly isOriginal: boolean;
  /** How many tiles across. */
  readonly tilesAcross: number;
  /** How many columns across. */
  readonly width: number;

  constructor(topology: ITopology, tilesAcross: number, height: number) {
    const directions = topology.edgeDirections(),
      staggered = directions.some(
        (direction) =>
          String(topology.offset(direction, 0, 0)) !==
          String(topology.offset(direction, 0, 1))
      );

    this.isOriginal = topology.id() === 'staggered-iso';
    this.columnsPerTile = staggered ? 2 : 1;
    this.tilesAcross = tilesAcross;
    this.width = tilesAcross * this.columnsPerTile;
    this.height = height;

    this.edges = directions.map((direction): Step => {
      const [dx, dy] = topology.offset(direction, 0, 0);

      return [staggered ? dx * 2 + (dy & 1) : dx, dy];
    });

    this.corners = this.edges.map(([dx, dy], index): Step => {
      const [nextDx, nextDy] = this.edges[(index + 1) % this.edges.length];

      return [dx + nextDx, dy + nextDy];
    });

    // Six tiles touch on the hexagonal grid, all along edges; on the others four more touch at a corner.
    this.around = this.edges.flatMap((step, index) => [
      { step, edge: true },
      ...(this.edges.length === 4
        ? [{ step: this.corners[index], edge: false }]
        : []),
    ]);
  }

  /** The column of the tile `across` tiles along `row`. */
  column(across: number, row: number): number {
    return this.columnsPerTile === 2 ? across * 2 + (row & 1) : across;
  }

  /** The index of the tile at column `x`, row `y`, or -1 off the map (`tile_at`). */
  indexAt(x: number, y: number): number {
    if (y < 0 || y >= this.height || x < 0 || x >= this.width) {
      return -1;
    }

    return (
      y * this.tilesAcross + (this.columnsPerTile === 2 ? Math.floor(x / 2) : x)
    );
  }

  /**
   * `x` brought back onto the map from one width either side of it, and no further (`map_wrap_x`): a long walk that has
   *  gone right round the world is off the map.
   */
  wrap(x: number): number {
    return x < 0 ? x + this.width : x >= this.width ? x - this.width : x;
  }
}

export default WorldGrid;
