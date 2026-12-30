import { useMemo, useState } from "react";
import { ZUKAN_KINDS, getZukanEntries, type ZukanKind } from "./zukan";

type Filter = "all" | ZukanKind;

const FILTERS: { key: Filter; label: string }[] = [{ key: "all", label: "すべて" }, ...ZUKAN_KINDS];

export default function Zukan() {
  const entries = useMemo(() => getZukanEntries(), []);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const total: Record<Filter, number> = { all: entries.length, block: 0, item: 0 };
    for (const entry of entries) total[entry.kind] += 1;
    return total;
  }, [entries]);

  const needle = query.trim().toLowerCase();
  const visible = useMemo(
    () =>
      entries.filter(
        (entry) =>
          (filter === "all" || entry.kind === filter) &&
          (!needle || entry.name.toLowerCase().includes(needle) || entry.id.includes(needle)),
      ),
    [entries, filter, needle],
  );

  const selected = entries.find((entry) => entry.id === selectedId) ?? null;

  return (
    <div className="zukan">
      <header className="zukan-head">
        <span className="eyebrow">FIELD GUIDE</span>
        <h2 className="zukan-title">
          ずかん
          <span className="zukan-total">全 {entries.length} 種</span>
        </h2>
        <p className="zukan-lead">
          コードに登録されているブロックとアイテムを、1つずつテクスチャ付きで集めました。名前か英名で検索できます。
        </p>
        <div className="zukan-controls">
          <div className="zukan-tabs" role="group" aria-label="しゅるいでしぼる">
            {FILTERS.map((item) => (
              <button
                key={item.key}
                type="button"
                className="zukan-tab"
                aria-pressed={filter === item.key}
                onClick={() => setFilter(item.key)}
              >
                {item.label}
                <b>{counts[item.key]}</b>
              </button>
            ))}
          </div>
          <input
            className="zukan-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="なまえでさがす（例: 石）"
            aria-label="なまえでさがす"
          />
        </div>
      </header>

      {selected && (
        <div className="zukan-detail" aria-live="polite">
          <img
            className="zukan-detail-art"
            src={selected.textureUrl}
            alt={`${selected.name}のテクスチャ`}
            width={84}
            height={84}
          />
          <dl className="zukan-facts">
            <dt>なまえ</dt>
            <dd>{selected.name}</dd>
            <dt>しゅるい</dt>
            <dd>{selected.kindLabel}</dd>
            <dt>コード名</dt>
            <dd>
              <code>{selected.id}</code>
            </dd>
          </dl>
          <button
            type="button"
            className="zukan-detail-close"
            onClick={() => setSelectedId(null)}
            aria-label="詳細を閉じる"
          >
            とじる
          </button>
        </div>
      )}

      <div className="zukan-scroll">
        {visible.length === 0 ? (
          <p className="zukan-empty">「{query}」に一致するブロック・アイテムはありません。</p>
        ) : (
          <ul className="zukan-grid" aria-label="ブロックとアイテムの一覧">
            {visible.map((entry) => {
              const isSelected = entry.id === selectedId;
              return (
                <li key={entry.id}>
                  <button
                    type="button"
                    className="zukan-card"
                    aria-pressed={isSelected}
                    aria-label={`${entry.name}（${entry.kindLabel}）`}
                    onClick={() => setSelectedId(isSelected ? null : entry.id)}
                  >
                    <span className="zukan-thumb">
                      <img src={entry.textureUrl} alt="" width={48} height={48} />
                    </span>
                    <span className="zukan-name">{entry.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
