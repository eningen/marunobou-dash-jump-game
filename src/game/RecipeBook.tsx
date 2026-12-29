import { useState } from "react";
import { BLOCK_LABELS, LOG_TO_PLANKS, SMELT_RESULT, getBlockIconUrl } from "./survivalMode";
import type { BlockType } from "./survivalTerrain";
import { FREE, K, SHAPED } from "./recipes";
import { R } from "./newItems";

type Recipe = { out: string; n: number; rows: (string | null)[][]; note: string };
const make = (out: string, n: number, rows: (string | null)[][], note = ""): Recipe => {
  const big = rows.length > 2 || (rows[0]?.length ?? 0) > 2 || rows.flat().length > 4;
  return { out, n, rows, note: note || (big ? "作業台" : "") };
};
const free = (out: string, n: number, items: string[], note = "置き場所は自由") => {
  const w = items.length > 4 ? 3 : 2;
  return make(out, n, Array.from({ length: Math.ceil(items.length / w) }, (_, i) => items.slice(i * w, i * w + w)), note);
};
// 1文字ずつの形（. は空き）を材料に置きかえる
const shape = (text: string, key: Record<string, string>) =>
  text.split("/").map((row) => [...row].map((c) => (c === "." ? null : key[c]!.split("|")[0]!)));

function allRecipes(): Recipe[] {
  const list: Recipe[] = [];
  for (const [log, plank] of Object.entries(LOG_TO_PLANKS)) list.push(free(plank!, 4, [log]));
  list.push(make("stick", 4, [["plank"], ["plank"]]), make("crafting_table", 1, [["plank", "plank"], ["plank", "plank"]]));
  list.push(make("furnace", 1, shape("sss/s.s/sss", { s: "stone" })), make("chest", 1, shape("ppp/p.p/ppp", { p: "plank" })));
  list.push(free("igniter", 1, ["iron_ingot", "coal_ore"]), free("campfire", 1, ["stick", "coal", "wood"]));
  list.push(make("bread", 1, [["wheat", "wheat", "wheat"]]), free("pumpkin_pie", 1, ["pumpkin"]));
  const tools: [string, string][] = [["pickaxe", "MMM/.S./.S."], ["axe", "MM/MS/.S"], ["shovel", "M/S/S"], ["sword", "M/M/S"], ["hoe", "MM/.S/.S"]];
  const armor: [string, string][] = [["helmet", "MMM/M.M"], ["chestplate", "M.M/MMM/MMM"], ["leggings", "MMM/M.M/M.M"], ["boots", "M.M/M.M"]];
  for (const [prefix, mat] of [["wood", "plank"], ["stone", "stone"], ["iron", "iron_ingot"], ["gold", "gold_ingot"], ["diamond", "diamond"]] as const) {
    for (const [kind, s] of prefix === "wood" || prefix === "stone" ? tools : [...tools, ...armor]) {
      list.push(make(`${prefix}_${kind}`, 1, shape(s, { M: mat, S: "stick" }), "作業台"));
    }
  }
  for (const [out, n, s] of SHAPED) list.push(make(out, n, shape(s, K)));
  for (const [out, n, keys] of FREE) list.push(free(out, n, [...keys].map((c) => K[c]!.split("|")[0]!)));
  for (const [out, n, s] of R) {
    list.push(s.includes("+") ? free(out, n, s.split("+"))
      : make(out, n, s.split("/").map((row) => row.split(" ").map((c) => (c === "." ? null : c)))));
  }
  for (const [from, to] of Object.entries(SMELT_RESULT)) list.push(make(to!, 1, [[from]], "かまどで焼く"));
  return list;
}

const label = (id: string) => BLOCK_LABELS[id as BlockType] ?? id;
function Icon({ id }: { id: string | null }) {
  return (
    <span title={id ? label(id) : ""} style={{ display: "inline-flex", width: 36, height: 36, background: "#555a66", border: "1px solid #222" }}>
      {id && <img src={getBlockIconUrl(id as BlockType)} alt={label(id)} width={34} height={34} style={{ imageRendering: "pixelated" }} />}
    </span>
  );
}

export default function RecipeBook({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const recipes = allRecipes();
  const made = new Set(recipes.map((r) => r.out));
  const others = Object.keys(BLOCK_LABELS).filter((id) => id !== "air" && !made.has(id) && label(id).includes(query));
  return (
    <div onPointerDown={(e) => e.stopPropagation()}
      style={{ position: "fixed", inset: 0, zIndex: 9999, background: "#23262e", color: "#fff", overflowY: "auto", padding: 12, touchAction: "pan-y" }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        <strong>📖 レシピ本</strong>
        <input value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.stopPropagation()}
          placeholder="名前でさがす" style={{ flex: 1, minWidth: 0, color: "#000", background: "#fff", padding: 4 }} />
        <button type="button" onClick={onClose}>閉じる</button>
      </div>
      {recipes.filter((r) => label(r.out).includes(query)).map((r, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: "1px solid #444" }}>
          <div>{r.rows.map((row, y) => <div key={y} style={{ display: "flex" }}>{row.map((c, x) => <Icon key={x} id={c} />)}</div>)}</div>
          <span>→</span>
          <Icon id={r.out} />
          <div><b>{label(r.out)}</b> ×{r.n}<div style={{ fontSize: 12, opacity: 0.7 }}>{r.note}</div></div>
        </div>
      ))}
      <h3>レシピがないもの（拾う・掘る・チェストなど）</h3>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {others.map((id) => <span key={id} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12 }}><Icon id={id} />{label(id)}</span>)}
      </div>
    </div>
  );
}
