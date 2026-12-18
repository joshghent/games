import { describe, expect, it } from "vitest";
import { PICTURES as pictures, boardOf, colourDone } from "../src/paint/regions";

const tiny = {
  id: "tiny",
  title: "Tiny",
  colours: { ".": "#fff", r: "#f00" },
  rows: ["rr..", "rr..", "..rr", "..rr"],
};

describe("paint by numbers", () => {
  it("splits areas by colour and by touching cells", () => {
    const board = boardOf(tiny);
    expect(board.regions.map((region) => [region.colour, region.cells.length])).toEqual([
      [1, 4],
      [0, 4],
      [0, 4],
      [1, 4],
    ]);
    expect(board.cellRegion[0]).toBe(board.cellRegion[5]);
    expect(board.cellRegion[0]).not.toBe(board.cellRegion[15]);
  });

  it("puts each number on a cell inside its own area, away from the edge", () => {
    const board = boardOf({
      ...tiny,
      rows: ["rrrrr", "rrrrr", "rrrrr", "....."],
    });
    expect(board.regions[0].label).toBe(7);
    for (const picture of pictures) {
      const { regions, cellRegion } = boardOf(picture);
      regions.forEach((region, i) => expect(cellRegion[region.label]).toBe(i));
    }
  });

  it("knows when every area of a colour is painted", () => {
    const board = boardOf(tiny);
    expect(colourDone(board, [true, false, false, false], 1)).toBe(false);
    expect(colourDone(board, [true, false, false, true], 1)).toBe(true);
  });

  it("draws every picture with even rows, known colours and areas big enough to tap", () => {
    expect(pictures.length).toBe(20);
    for (const picture of pictures) {
      const width = picture.rows[0].length;
      for (const row of picture.rows) {
        expect(row.length, picture.id).toBe(width);
        for (const key of row) expect(picture.colours, picture.id).toHaveProperty(key);
      }
      const board = boardOf(picture);
      for (const region of board.regions) {
        expect(region.cells.length, `${picture.id} area at ${region.cells[0]}`).toBeGreaterThan(1);
      }
      expect(board.regions.length, picture.id).toBeLessThan(60);
    }
  });
});
