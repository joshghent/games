import data from "./pictures.json";

export interface Picture {
  id: string;
  title: string;
  colours: Record<string, string>;
  rows: string[];
}

export const PICTURES = data as unknown as Picture[];

export interface Region {
  colour: number;
  cells: number[];
  label: number;
}

export interface Board {
  width: number;
  height: number;
  colours: string[];
  cellRegion: number[];
  regions: Region[];
}

export function boardOf(picture: Picture): Board {
  const keys = Object.keys(picture.colours);
  const height = picture.rows.length;
  const width = picture.rows[0].length;
  const keyAt = (cell: number) => picture.rows[Math.floor(cell / width)][cell % width];
  const cellRegion: number[] = [];
  const regions: Region[] = [];
  for (let cell = 0; cell < width * height; cell++) {
    if (cellRegion[cell] !== undefined) continue;
    const key = keyAt(cell);
    const cells = [cell];
    cellRegion[cell] = regions.length;
    for (let i = 0; i < cells.length; i++) {
      for (const next of neighbours(cells[i], width, height)) {
        if (cellRegion[next] === undefined && keyAt(next) === key) {
          cellRegion[next] = regions.length;
          cells.push(next);
        }
      }
    }
    regions.push({ colour: keys.indexOf(key), cells, label: labelCell(cells, width, height) });
  }
  return { width, height, colours: keys.map((key) => picture.colours[key]), cellRegion, regions };
}

function neighbours(cell: number, width: number, height: number) {
  const x = cell % width;
  const y = Math.floor(cell / width);
  const found: number[] = [];
  if (x > 0) found.push(cell - 1);
  if (x < width - 1) found.push(cell + 1);
  if (y > 0) found.push(cell - width);
  if (y < height - 1) found.push(cell + width);
  return found;
}

function labelCell(cells: number[], width: number, height: number) {
  const inside: Record<number, boolean> = {};
  for (const cell of cells) inside[cell] = true;
  const depth: Record<number, number> = {};
  const queue: number[] = [];
  for (const cell of cells) {
    const around = neighbours(cell, width, height);
    if (around.length < 4 || around.some((next) => !inside[next])) {
      depth[cell] = 0;
      queue.push(cell);
    }
  }
  for (let i = 0; i < queue.length; i++) {
    for (const next of neighbours(queue[i], width, height)) {
      if (inside[next] && depth[next] === undefined) {
        depth[next] = depth[queue[i]] + 1;
        queue.push(next);
      }
    }
  }
  const centreX = cells.reduce((sum, cell) => sum + (cell % width), 0) / cells.length;
  const centreY = cells.reduce((sum, cell) => sum + Math.floor(cell / width), 0) / cells.length;
  const distance = (cell: number) =>
    Math.pow((cell % width) - centreX, 2) + Math.pow(Math.floor(cell / width) - centreY, 2);
  return cells.reduce((best, cell) =>
    depth[cell] > depth[best] || (depth[cell] === depth[best] && distance(cell) < distance(best))
      ? cell
      : best,
  );
}

export const colourDone = (board: Board, painted: boolean[], colour: number) =>
  board.regions.every((region, i) => region.colour !== colour || painted[i]);

export const isDone = (painted: boolean[]) => painted.every(Boolean);
