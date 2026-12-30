import { BLOCK_LABELS, getBlockIconUrl } from "./survivalMode";
import { BLOCK_STYLES, type BlockType } from "./survivalTerrain";

export type ZukanKind = "block" | "item";

export const ZUKAN_KINDS: { key: ZukanKind; label: string }[] = [
  { key: "block", label: "ブロック" },
  { key: "item", label: "アイテム" },
];

export interface ZukanEntry {
  id: BlockType;
  name: string;
  kind: ZukanKind;
  kindLabel: string;
  /** コードで描いているブロックテクスチャそのもの（getBlockIconUrl で生成） */
  textureUrl: string;
}

/** コードに登録されているブロック・アイテムを1つ残らず図鑑用に集める（空気は除く） */
export function getZukanEntries(): ZukanEntry[] {
  return (Object.keys(BLOCK_LABELS) as BlockType[])
    .filter((id) => id !== "air")
    .map((id) => {
      const style = BLOCK_STYLES[id];
      const kind: ZukanKind = style.breakable || style.solid ? "block" : "item";
      return {
        id,
        name: BLOCK_LABELS[id],
        kind,
        kindLabel: ZUKAN_KINDS.find((k) => k.key === kind)!.label,
        textureUrl: getBlockIconUrl(id),
      };
    });
}
