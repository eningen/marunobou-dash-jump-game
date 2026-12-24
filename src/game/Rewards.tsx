import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Gift, Sparkles, Coins, Shirt, Wind, CheckCircle, Trophy } from "lucide-react";
import { drawGacha, equipSkin, getMissionsData, claimMission, redeemCreatorCode, submitMarunosukeQuiz } from "@/lib/rewards.functions";
import { useAccount } from "./Account";
import { usePlayer } from "./Player";
import { GoogleButton } from "./Ranking";
import { prizes, specialCharacters, registrationNotice, loginReward, japanDate, isSantaEventActive, prizeChance, STAGE7_REWARD_COINS, SPECIAL_CHARACTER_ID, DRAGON_CHARACTER_ID, MARUNOSUKE_CHARACTER_ID } from "./rewards";
import { CHARACTER_CATEGORIES } from "./characters";
import { MARUNOSUKE_QUIZ_QUESTIONS, QUIZ_LABELS } from "./marunosukeQuiz";
import type { CharacterId } from "./characters";
import { getMissionsList } from "./missions";

type CharacterCardItem = { id: string; name: string; rarity: string; color: string; description: string };

function CharacterCard({
  item,
  quantity,
  equipped,
  pending,
  lockedLabel,
  categoryLabel,
  onEquip,
}: {
  item: CharacterCardItem;
  quantity: number;
  equipped: boolean;
  pending: boolean;
  lockedLabel?: string;
  categoryLabel: string;
  onEquip: () => void;
}) {
  const isDefault = item.id === "default";
  const owned = isDefault || quantity > 0;
  return (
    <article className={`inventory-item rarity-${item.rarity}`}>
      <small className="inventory-category-label">{categoryLabel}</small>
      <span className="rarity-badge">{item.rarity}</span>
      <span className={`skin-preview skin-${item.id}`} aria-hidden="true" />
      <h4>{item.name}</h4>
      <p>{item.description}</p>
      <span>{isDefault ? "いつでも着用可能" : `所持 ${quantity}個`}</span>
      <button disabled={!owned || pending || equipped} onClick={onEquip}>
        {equipped ? "着用中" : owned ? (isDefault ? "通常カラーに戻す" : "着せ替える") : (lockedLabel ?? "未所持")}
      </button>
    </article>
  );
}

export default function Rewards() {
  const { user, ready } = useAccount();
  const { player } = usePlayer();
  const qc = useQueryClient();
  const draw = useServerFn(drawGacha);
  const equip = useServerFn(equipSkin);
  const missionsRead = useServerFn(getMissionsData);
  const missionClaim = useServerFn(claimMission);
  const redeem = useServerFn(redeemCreatorCode); const [creatorCode, setCreatorCode] = useState(""); const [creatorMsg, setCreatorMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const submitQuiz = useServerFn(submitMarunosukeQuiz);
  const [quizOpen, setQuizOpen] = useState(false); const [quizCode, setQuizCode] = useState(""); const [quizAnswers, setQuizAnswers] = useState<(number | null)[]>(() => Array(10).fill(null)); const [quizMsg, setQuizMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const creatorMut = useMutation({ mutationFn: redeem, onSuccess: (res) => { if (!res.ok) { setCreatorMsg({ ok: false, text: "コードが違うようです。ヒントを確認してみてね。" }); return; } if (res.skin === "marunosuke") { if (res.alreadyOwned) { setCreatorCode(""); setCreatorMsg({ ok: true, text: "「丸の助（まるのすけ）」はすでに所持しています！" }); refresh(); return; } if (res.requiresQuiz) { setQuizCode(creatorCode.trim()); setQuizAnswers(Array(10).fill(null)); setQuizMsg(null); setQuizOpen(true); setCreatorMsg({ ok: true, text: "コード正解！下の全10問クイズに全問正解すると「丸の助」を獲得できます。" }); return; } } setCreatorCode(""); setCreatorMsg({ ok: true, text: res.alreadyOwned ? "「ブレイズドラゴン」はすでに所持しています！" : "🎉 隠しスキン「ブレイズドラゴン」を獲得しました！下の持ち物から着せ替えできます。" }); refresh(); }, onError: () => setCreatorMsg({ ok: false, text: "通信エラーが発生しました。もう一度お試しください。" }) });
  const quizMut = useMutation({ mutationFn: submitQuiz, onSuccess: (res) => { if (res.ok) { setQuizOpen(false); setCreatorCode(""); setQuizMsg(null); setCreatorMsg({ ok: true, text: "🎉 全10問正解！最強の隠しキャラ「丸の助（まるのすけ）」を獲得しました！" }); refresh(); return; } setQuizMsg({ ok: false, text: `結果は ${res.score} / ${res.total} 問正解。全問正解で解放されます！見直して再挑戦してね。` }); }, onError: () => setQuizMsg({ ok: false, text: "通信エラーが発生しました。もう一度お試しください。" }) }); return; } setCreatorCode(""); setCreatorMsg({ ok: true, text: res.alreadyOwned ? "「ブレイズドラゴン」はすでに所持しています！" : "🎉 隠しスキン「ブレイズドラゴン」を獲得しました！下の持ち物から着せ替えできます。" }); refresh(); }, onError: () => setCreatorMsg({ ok: false, text: "通信エラーが発生しました。もう一度お試しください。" }) });
  const missionsQuery = useQuery({ queryKey: ["player_missions", user?.id], queryFn: () => missionsRead(), enabled: Boolean(user) });
  const missionClaimMut = useMutation({ mutationFn: missionClaim, onSuccess: () => { void qc.invalidateQueries({ queryKey: ["player", user?.id] }); void qc.invalidateQueries({ queryKey: ["player_missions", user?.id] }); } });
  const request = useRef<string | null>(null);
  const [result, setResult] = useState<(typeof prizes)[number] | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [inventoryPage, setInventoryPage] = useState(0);
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["player", user?.id] }); };
  const gacha = useMutation({ mutationFn: draw, onSuccess: (id) => {
    request.current = null;
    setRevealed(false);
    setResult(prizes.find(p => p.id === id) ?? null);
    refresh();
  }, onError: refresh });
  const wear = useMutation({ mutationFn: equip, onSuccess: refresh });
  const wallet = player?.wallet;
  function spin() {
    if (gacha.isPending || result || !wallet || (wallet.coins < 1 && !request.current)) return;
    request.current ??= crypto.randomUUID();
    gacha.mutate({ data: { requestId: request.current } });
  }
  const normalSkins = prizes.filter((p) => p.kind === "skin" && p.category === "normal");
  const limitedSkins = prizes.filter((p) => p.kind === "skin" && p.category === "limited");
  const helperItems = prizes.filter((p) => p.kind === "helper");
  const categoryItems: Record<string, CharacterCardItem[]> = {
    normal: [{ id: "default", name: "通常ランナー", rarity: "N", color: "#ff7865", description: "標準カラー。移動速度は265。" }, ...normalSkins],
    limited: [...limitedSkins],
    special: [...specialCharacters],
  };
  const equipCharacter = (id: string) => wear.mutate({ data: { skin: id as CharacterId } });
  return <>
    <span className="eyebrow">DAILY BONUS / CAPSULE</span><h2>ログインボーナス＆ガチャ</h2>
    <p>毎日3コイン。通算10・20・30日…は2倍の6コイン！ 1コインで1回、タップして回せます。</p>
    {!ready ? <p>ログイン状態を確認中…</p> : !user ? <div className="ranking-account"><p>{registrationNotice}</p><GoogleButton /></div> : !player ? <p role="status">持ち物を読み込み中…</p> : <>
      <div className="reward-summary"><div><Coins size={20} /><strong data-testid="coin-balance">{wallet?.coins ?? 0}</strong><span>コイン</span></div><div><Gift size={20} /><strong>{wallet?.login_days ?? 0}</strong><span>通算日数</span></div></div>
      <div className="daily-card"><strong>ログインボーナス</strong><p>{wallet?.last_bonus_date === japanDate(new Date()) ? "今日のボーナスは受取済みです。" : "ログインボーナスを確認しています…"}<br />次のログイン日（{(wallet?.login_days ?? 0) + 1}日目）は{loginReward((wallet?.login_days ?? 0) + 1)}コイン。日付は日本時間の午前0時で切り替わります。</p></div>
      <div className={`gacha-machine ${gacha.isPending ? "gacha-spinning" : ""}`}>
        <span className="gacha-label">NIGHT CAPSULE</span><div className="capsule-orb" aria-hidden="true"><Sparkles size={42} /></div>
        <button className="primary-button" disabled={gacha.isPending || Boolean(result) || (wallet?.coins ?? 0) < 1} onClick={spin}>{gacha.isPending ? "抽選中…" : "タップでガチャ · 1コイン"}</button>
        {(wallet?.coins ?? 0) < 1 && <p>コインがありません。次のログインボーナスをお楽しみに。</p>}
        {isSantaEventActive() && <p className="santa-event-note">🎄 期間限定UR「ホーリーサンタ」開催中！12月31日 23:59（日本時間）まで · 排出率0.5%</p>}
      </div>
      {gacha.isError && <div role="alert"><p>通信を確認してもう一度タップしてください。同じ抽選を再確認するため、二重にコインは減りません。</p><button disabled={gacha.isPending} onClick={spin}>同じ抽選を再確認</button></div>}
      {result && <div className={`gacha-result rarity-${result.rarity} ${revealed ? "revealed" : "sealed"}`} key={result.id}>
        {!revealed ? <button className="reveal-button" onClick={() => setRevealed(true)}><Gift size={38} /><span>タップしてカプセルを開ける</span></button> : <><span className="rarity-badge">{result.rarity}</span><Sparkles size={36} /><h3>{result.name}</h3><p>{result.description}</p><p>持ち物に保存しました。重複分も残ります。</p><button onClick={() => { setResult(null); gacha.reset(); }}>受け取って次へ</button></>}
      </div>}
      <section className="creator-code-card" aria-label="クリエイターコード"><h3>クリエイターコード</h3><form onSubmit={(e) => { e.preventDefault(); const trimmed = creatorCode.trim(); if (!trimmed || creatorMut.isPending) return; setCreatorMsg(null); creatorMut.mutate({ data: { code: trimmed } }); }}><input type="text" value={creatorCode} onChange={(e) => setCreatorCode(e.target.value)} placeholder="コードを入力" maxLength={32} aria-label="クリエイターコード入力" /><button type="submit" disabled={!creatorCode.trim() || creatorMut.isPending}>{creatorMut.isPending ? "確認中…" : "入力"}</button></form>{creatorMsg && <p className={creatorMsg.ok ? "creator-msg ok" : "creator-msg err"} role="status">{creatorMsg.text}</p>}</section>
      {quizOpen && <section className="marunosuke-quiz-card" aria-label="丸の助 解放クイズ"><h3>🔥 丸の助チャレンジ（全10問・全問正解で解放）</h3><p className="quiz-lead">やり込んでいれば解けるA・B・C・Dの4択問題！全部正解すると「丸の助」が手に入ります。</p><ol className="quiz-list">{MARUNOSUKE_QUIZ_QUESTIONS.map((q, qi) => <li key={q.id} className="quiz-item"><p className="quiz-question">{q.id}. {q.question}</p><div className="quiz-options">{q.options.map((opt, oi) => <button key={oi} type="button" className={`quiz-option ${quizAnswers[qi] === oi ? "selected" : ""}`} onClick={() => setQuizAnswers((prev) => prev.map((v, idx) => idx === qi ? oi : v))}><span className="quiz-label">{QUIZ_LABELS[oi]}</span><span>{opt}</span></button>)}</div></li>)}</ol>{quizMsg && <p className={quizMsg.ok ? "creator-msg ok" : "creator-msg err"} role="status">{quizMsg.text}</p>}<div className="quiz-actions"><button type="button" className="primary-button" disabled={quizMut.isPending || quizAnswers.some((a) => a === null)} onClick={() => quizMut.mutate({ data: { code: quizCode, answers: quizAnswers as number[] } })}>{quizMut.isPending ? "採点中…" : "答え合わせする"}</button><button type="button" onClick={() => setQuizOpen(false)}>閉じる</button></div></section>}
      <h3 className="inventory-heading"><Shirt size={18} /> 持ち物・着せ替え</h3>
      {(() => {
        const allInventory = [
          ...CHARACTER_CATEGORIES.flatMap((category) => categoryItems[category.id]!.map((item) => ({ type: "character" as const, item, categoryLabel: category.label }))),
          ...helperItems.map((item) => ({ type: "helper" as const, item, categoryLabel: "お助けアイテム" })),
        ];
        const pageSize = 8;
        const pageCount = Math.max(1, Math.ceil(allInventory.length / pageSize));
        const pageItems = allInventory.slice(inventoryPage * pageSize, (inventoryPage + 1) * pageSize);
        return <>
          <div className="inventory-grid">
            {pageItems.map(({ type, item, categoryLabel }) => {
              const quantity = player.items.find((i) => i.item_id === item.id)?.quantity ?? 0;
              if (type === "character") return <CharacterCard key={item.id} item={item} quantity={quantity} equipped={wallet?.equipped_skin === item.id} pending={wear.isPending} categoryLabel={categoryLabel} lockedLabel={item.id === SPECIAL_CHARACTER_ID ? `ステージ7で全ダイヤ回収（+${STAGE7_REWARD_COINS}コイン）` : item.id === DRAGON_CHARACTER_ID ? "クリエイターコードで入手" : item.id === MARUNOSUKE_CHARACTER_ID ? "隠しコード＋全10問クイズで入手" : undefined} onEquip={() => equipCharacter(item.id)} />;
              return <article className={`inventory-item rarity-${item.rarity}`} key={item.id}><small className="inventory-category-label">{categoryLabel}</small><span className="rarity-badge">{item.rarity}</span><Wind size={24} /><h4>{item.name}</h4><p>{item.description}</p><span>所持 {quantity}個</span></article>;
            })}
          </div>
          {pageCount > 1 && <nav className="inventory-pagination" aria-label="持ち物ページ切り替え">
            <button type="button" disabled={inventoryPage === 0} onClick={() => setInventoryPage((p) => Math.max(0, p - 1))}>‹ 前へ</button>
            <span>{inventoryPage + 1} / {pageCount}</span>
            <button type="button" disabled={inventoryPage >= pageCount - 1} onClick={() => setInventoryPage((p) => Math.min(pageCount - 1, p + 1))}>次へ ›</button>
          </nav>}
        </>;
      })()}
      <section className="missions-container">
        <h3 className="missions-heading"><Trophy size={18} /> クリスマス＆デイリーミッション</h3>
        {!missionsQuery.data ? <p role="status">ミッションを読み込み中…</p> : <div className="missions-list">
          {getMissionsList().map((m) => {
            const isClaimed = missionsQuery.data!.claimed.includes(m.id);
            const val = missionsQuery.data!.stats[m.statKey] ?? 0;
            const isComplete = m.id === "rta_stage_0_15s" ? (val > 0 && val <= 15000) : val >= m.target;
            const progressText = m.id === "rta_stage_0_15s" ? (val > 0 ? `${(val / 1000).toFixed(2)}秒` : "未達成") : `${Math.min(val, m.target)} / ${m.target}`;
            return <article key={m.id} className={`mission-item ${isClaimed ? "claimed" : isComplete ? "ready" : "locked"}`}>
              <div className="mission-info">
                <span className={`mission-badge ${m.category}`}>{m.category === "daily" ? "デイリー" : "実績"}</span>
                <strong>{m.title}</strong>
                <span className="mission-progress">{progressText}</span>
              </div>
              <div className="mission-action">
                <span className="mission-reward">+{m.reward} コイン</span>
                {isClaimed ? <span className="claimed-label"><CheckCircle size={16} /> 受取済</span> : <button disabled={!isComplete || missionClaimMut.isPending} onClick={() => missionClaimMut.mutate({ data: { missionId: m.id } })} className="mission-claim-btn">受け取る</button>}
              </div>
            </article>;
          })}
        </div>}
        {missionsQuery.isError && <p role="alert">ミッション情報を取得できませんでした。ログイン状態を確認して再読み込みしてください。</p>}
        {missionClaimMut.isError && <p role="alert">報酬を受け取れませんでした。達成状況とコインを確認してください。</p>}
      </section>
      {wear.isError && <p role="alert">着せ替えを保存できませんでした。もう一度お試しください。</p>}
    </>}
    <details className="gacha-odds"><summary>排出確率・アイテムのルール</summary><p>{prizes.map(p => `${p.rarity} ${p.name} ${prizeChance(p.id)}％`).join(" / ")}<br />サンタURは2026年12月31日 23:59（日本時間）まで排出。終了後は排出されませんが、所持済みなら着せ替え可能です。着せ替えは何度でも使用できます。スカイウィングは1回につき1個消費、通常プレイ専用です。特殊キャラ「RAY」はガチャからは排出されず、ステージ7の全ダイヤ回収報酬（要参加登録）で獲得できます。コイン・持ち物・記録はアカウントに保存されます。</p></details>
  </>;
}
