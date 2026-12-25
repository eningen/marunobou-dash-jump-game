import { Suspense, useState } from "react";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";
import { getProfile, getRankings, issueFriendInvite, resolveFriendInvite, saveNickname } from "@/lib/ranking.functions";
import { useAccount } from "./Account";
import { registrationNotice } from "./rewards";
import { levels, formatTime } from "./engine";
export function GoogleButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function login() {
    setBusy(true);
    setError("");
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) setError("ログインできませんでした。もう一度お試しください。");
    } catch {
      setError("ログインできませんでした。もう一度お試しください。");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button className="google-button" disabled={busy} onClick={() => void login()}>
        <svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
          />
          <path
            fill="#FBBC05"
            d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
          />
        </svg>
        {busy ? "ログイン中…" : "Googleでログイン"}
      </button>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
function Profile({ onChallenge, busy }: { onChallenge: () => void; busy: boolean }) {
  const { user } = useAccount();
  const queryClient = useQueryClient();
  const read = useServerFn(getProfile);
  const save = useServerFn(saveNickname);
  const { data: profile } = useSuspenseQuery({
    queryKey: ["profile", user?.id],
    queryFn: () => read(),
  });
  const [nickname, setNickname] = useState(profile.nickname);
  const [logoutError, setLogoutError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
  });
  const valid = Boolean(profile.nickname.trim()) && nickname.trim() === profile.nickname;
  async function logout() {
    setLoggingOut(true);
    setLogoutError("");
    await queryClient.cancelQueries();
    queryClient.clear();
    const { error } = await supabase.auth.signOut();
    if (error) setLogoutError("ログアウトできませんでした。");
    setLoggingOut(false);
  }
  return (
    <div className="ranking-account">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate({ data: { nickname } });
        }}
      >
        <label htmlFor="player-nickname">ランキングのニックネーム</label>
        <p>ニックネームとタイムはランキングに公開されます。1〜16文字で登録してください。</p>
        <div className="nickname-row">
          <input
            id="player-nickname"
            value={nickname}
            maxLength={16}
            required
            onChange={(e) => setNickname(e.target.value)}
            autoComplete="nickname"
          />
          <button type="submit" disabled={mutation.isPending || !nickname.trim()}>
            保存
          </button>
        </div>
        {mutation.isError && (
          <p role="alert">ニックネームを保存できませんでした。入力を確認して再度お試しください。</p>
        )}
        {mutation.isSuccess && <p role="status">ニックネームを保存しました。</p>}
      </form>
      <button className="primary-button" disabled={!valid || busy} onClick={onChallenge}>
        {busy ? "準備中…" : "このコースでランキングに挑戦"}
      </button>
      <button className="ranking-text-button" disabled={loggingOut} onClick={() => void logout()}>
        ログアウト
      </button>
      {logoutError && <p role="alert">{logoutError}</p>}
    </div>
  );
}
function Leaderboard({ stage, onRaceGhost }: { stage: number; onRaceGhost?: (ghostId: string) => void }) {
  const read = useServerFn(getRankings);
  const { data } = useSuspenseQuery({
    queryKey: ["rankings", stage],
    queryFn: () => read({ data: { stage } }),
    retry: 1,
  });
  return (
    <div className="leaderboard">
      <p>コース別ベストタイム · 上位50人（同タイムは先に記録した順）</p>
      {data.length === 0 ? (
        <p className="ranking-empty">まだ記録がありません。最初のゴールを目指そう。</p>
      ) : (
        <ol>
          {data.map((row, i) => (
            <li key={`${row.achieved_at}-${i}`}>
              <span className="rank-place">{i + 1}</span>
              <span className="rank-player">
                {row.nickname}
                <small>{new Date(row.achieved_at).toLocaleDateString("ja-JP")}</small>
              </span>
              {row.ghost_id && onRaceGhost && (
                <button type="button" className="rank-ghost-btn" onClick={() => onRaceGhost(row.ghost_id!)}>
                  対戦
                </button>
              )}
              <strong>{formatTime(row.time_ms / 1000)}</strong>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
// Recoverable reads keep the game usable even if Cloud is temporarily unavailable.
import { Component } from "react";
import type { ReactNode } from "react";
class ReadBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? (
      <p role="alert">読み込めませんでした。閉じてからもう一度お試しください。</p>
    ) : (
      this.props.children
    );
  }
}
function FriendMatch({ stage, onRaceLoadedGhost, onStartLiveRoom }: { stage: number; onRaceLoadedGhost?: (g: { stage: number; nickname: string; time_ms: number; frames: number[] }) => void; onStartLiveRoom?: (code: string, stage: number) => void }) {
  const issue = useServerFn(issueFriendInvite); const resolve = useServerFn(resolveFriendInvite); const [codeInput, setCodeInput] = useState(""); const [issued, setIssued] = useState<string | null>(null); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  async function make(mode: "ghost" | "live") { setBusy(true); setMsg(""); try { const res = await issue({ data: { stage, mode } }); setIssued(res.code); setMsg(mode === "ghost" ? `友達ゴースト用コード: ${res.code}` : `リアルタイム対戦コード: ${res.code}`); if (mode === "live") onStartLiveRoom?.(res.code, res.stage); } catch (e) { setMsg(e instanceof Error ? e.message : "コードを作れませんでした。"); } finally { setBusy(false); } }
  async function join() { setBusy(true); setMsg(""); try { const res = await resolve({ data: { code: codeInput } }); if (res.mode === "ghost" && res.ghost) onRaceLoadedGhost?.(res.ghost); else if (res.mode === "live") onStartLiveRoom?.(res.code, res.stage); } catch (e) { setMsg(e instanceof Error ? e.message : "招待コードが見つかりませんでした。"); } finally { setBusy(false); } }
  return <div className="ranking-account"><p><strong>友達対戦（登録ユーザー限定）</strong></p><div className="nickname-row"><button type="button" disabled={busy} onClick={() => void make("ghost")}>ゴースト招待コード</button><button type="button" disabled={busy} onClick={() => void make("live")}>リアルタイム招待</button></div>{issued && <p>招待コード：<strong>{issued}</strong></p>}<div className="nickname-row"><input value={codeInput} maxLength={10} placeholder="招待コードを入力" onChange={(e) => setCodeInput(e.target.value.toUpperCase())}/><button type="button" disabled={busy || !codeInput.trim()} onClick={() => void join()}>参加</button></div>{msg && <p role="status">{msg}</p>}</div>;
}
export default function Ranking({
  stage,
  onStage,
  onChallenge,
  busy,
  error,
  onRaceGhost,
  onRaceLoadedGhost,
  onStartLiveRoom,
}: {
  stage: number;
  onStage: (stage: number) => void;
  onChallenge: () => void;
  busy: boolean;
  error: string;
  onRaceGhost?: (ghostId: string) => void;
  onRaceLoadedGhost?: (g: { stage: number; nickname: string; time_ms: number; frames: number[] }) => void;
  onStartLiveRoom?: (code: string, stage: number) => void;
}) {
  const { user, ready } = useAccount();
  return (
    <>
      <span className="eyebrow">TIME ATTACK</span>
      <h2>RTAランキング</h2>
      <label className="ranking-course" htmlFor="ranking-course">
        コース
        <select
          id="ranking-course"
          value={stage}
          disabled={busy}
          onChange={(e) => onStage(Number(e.target.value))}
        >
          {levels.map((l, i) => (
            <option key={l.name} value={i}>
              {l.name}
            </option>
          ))}
        </select>
      </label>
      <p>
        「ランキングに挑戦」で最初から計測。ゴールすると検証後にベストタイムが登録されます。10分を超える挑戦は記録対象外です。
      </p>
      {!ready ? (
        <p>ログイン状態を確認中…</p>
      ) : user ? (
        <ReadBoundary key={user.id}>
          <Suspense fallback={<p>ニックネームを読み込み中…</p>}>
            <Profile onChallenge={onChallenge} busy={busy} />
            <FriendMatch stage={stage} {...(onRaceLoadedGhost ? { onRaceLoadedGhost } : {})} {...(onStartLiveRoom ? { onStartLiveRoom } : {})} />
          </Suspense>
        </ReadBoundary>
      ) : (
        <div className="ranking-account">
          <p>{registrationNotice}</p>
          <GoogleButton />
          <p>ゲームは登録・ログインなしで自由に遊べます。</p>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <ReadBoundary key={stage}>
        <Suspense fallback={<p>ランキングを読み込み中…</p>}>
          <Leaderboard stage={stage} {...(onRaceGhost ? { onRaceGhost } : {})} />
        </Suspense>
      </ReadBoundary>
    </>
  );
}
