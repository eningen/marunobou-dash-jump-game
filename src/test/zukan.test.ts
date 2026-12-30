import { describe, expect, it } from "vitest";
import { BLOCK_LABELS } from "../game/survivalMode";
import { BLOCK_STYLES, type BlockType } from "../game/survivalTerrain";
import { getZukanEntries } from "../game/zukan";

describe("zukan", () => {
  it("collects every registered block and item except air", () => {
    const entries = getZukanEntries();
    const expected = (Object.keys(BLOCK_STYLES) as BlockType[]).filter((id) => id !== "air").sort();

    expect(entries.map((entry) => entry.id).sort()).toEqual(expected);
    expect(entries.some((entry) => entry.id === "air")).toBe(false);
    for (const entry of entries) {
      expect(entry.name).toBe(BLOCK_LABELS[entry.id]);
      expect(entry.name.length).toBeGreaterThan(0);
    }
  });

  it("splits entries into blocks and items", () => {
    const entries = getZukanEntries();
    const blocks = entries.filter((entry) => entry.kind === "block");
    const items = entries.filter((entry) => entry.kind === "item");

    expect(blocks.length + items.length).toBe(entries.length);
    expect(blocks.length).toBeGreaterThan(0);
    expect(items.length).toBeGreaterThan(0);
    expect(blocks.some((entry) => entry.id === "grass")).toBe(true);
    expect(items.some((entry) => entry.id === "wood_pickaxe")).toBe(true);
  });
});
