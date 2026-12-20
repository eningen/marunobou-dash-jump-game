import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Gift, Sparkles, Coins, Shirt, Wind, CheckCircle, Trophy } from "lucide-react";
import { drawGacha, equipSkin, getMissionsData, claimMission } from "@/lib/rewards.functions";
import { useAccount } from "./Account";
import { usePlayer } from "./Player";
import { GoogleButton } from "./Ranking";
import { prizes, registrationNotice, loginReward, japanDate, isSantaEventActive, prizeChance } from "./rewards";\nimport { getMissionsList } from "./missions";
export default function Rewards() {
  const { user, ready } = useAccount();
  const { player } = usePlayer();
  const qc = useQueryClient();
  const draw = useServerFn(drawGacha);
  const equip = useServerFn(equipSkin);\n  const missionsRead = useServerFn(getMissionsData);\n  const missionClaim = useServerFn(claimMission);\n  const missionsQuery = useQuery({ queryKey: ["player_missions", user?.id], queryFn: () => missionsRead(), enabled: Boolean(user) });\n  const missionClaimMut = useMutation({ mutationFn: missionClaim, onSuccess: () => { void qc.invalidateQueries({ queryKey: ["player", user?.id] }); void qc.invalidateQueries({ queryKey: ["player_missions", user?.id] }); } });
  const request = useRef<string | null>(null);
  const [result, setResult] = useState<(typeof prizes)[number] | null>(null);
  const [revealed, setRevealed] = useState(false);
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
      <h3 className="inventory-heading"><Shirt size={18} /> 持ち物・着せ替え</h3>
      <button className="default-skin" disabled={wear.isPending || wallet?.equipped_skin === "default"} onClick={() => wear.mutate({ data: { skin: "default" } })}>{wallet?.equipped_skin === "default" ? "通常カラーを着用中" : "通常カラーに戻す"}</button>
      <div className="inventory-grid">{prizes.map(p => {
        const quantity = player.items.find(i => i.item_id === p.id)?.quantity ?? 0;
        return <article className={`inventory-item rarity-${p.rarity}`} key={p.id}><span className="rarity-badge">{p.rarity}</span>{p.kind === "helper" ? <Wind size={24} /> : <span className={`skin-preview skin-${p.id}`} aria-hidden="true" />}<h4>{p.name}</h4><p>{p.description}</p><span>所持 {quantity}個</span>{p.kind === "skin" && <button disabled={!quantity || wear.isPending || wallet?.equipped_skin === p.id} onClick={() => wear.mutate({ data: { skin: p.id } })}>{wallet?.equipped_skin === p.id ? "着用中" : "着せ替える"}</button>}</article>;
      })}</div>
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
                {isClaimed ? <span className="claimed-label"><CheckCircle size={16} /> 受取済</span> : <button disabled={!isComplete || missionClaimMut.isPending} onClick={() => missionClaimMut.mutate({ data: { missionId: m.id, rewardCoins: m.reward } })} className="mission-claim-btn">受け取る</button>}
              </div>
            </article>;
          })}
        </div>}
        {missionsQuery.isError && <p role="alert">ミッション情報を取得できませんでした。ログイン状態を確認して再読み込みしてください。</p>}
        {missionClaimMut.isError && <p role="alert">報酬を受け取れませんでした。達成状況とコインを確認してください。</p>}
      </section>
      {wear.isError && <p role="alert">着せ替えを保存できませんでした。もう一度お試しください。</p>}
    </>}
    <details className="gacha-odds"><summary>排出確率・アイテムのルール</summary><p>{prizes.map(p => `${p.rarity} ${p.name} ${prizeChance(p.id)}％`).join(" / ")}<br />サンタURは2026年12月31日 23:59（日本時間）まで排出。終了後は排出されませんが、所持済みなら着せ替え可能です。着せ替えは何度でも使用できます。スカイウィングは1回につき1個消費、通常プレイ専用です。コイン・持ち物・記録はアカウントに保存されます。</p></details>
  </>;
}