import { Component, Suspense, createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { claimBonus, getPlayer } from "@/lib/rewards.functions";
import { useAccount } from "./Account";
type Player = Awaited<ReturnType<typeof getPlayer>>;
type Bonus = { reward: number; days: number; coins: number };
const Context = createContext<{ player: Player | null; bonus: Bonus | null }>({ player: null, bonus: null });
export function usePlayer() { return useContext(Context); }
export class PlayerReadBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  override render() { return this.state.failed ? <p role="alert">持ち物を読み込めませんでした。ページを再読み込みしてください。ゲームはそのまま遊べます。</p> : this.props.children; }
}
function Sync({ onPlayer, onBonus }: { onPlayer: (p: Player) => void; onBonus: (b: Bonus) => void }) {
  const { user } = useAccount();
  const read = useServerFn(getPlayer);
  const claim = useServerFn(claimBonus);
  const qc = useQueryClient();
  const { data } = useSuspenseQuery({ queryKey: ["player", user?.id], queryFn: () => read(), retry: 1 });
  const mutation = useMutation({ mutationFn: claim, onSuccess: (b) => {
    if (b.reward > 0) onBonus(b);
    void qc.invalidateQueries({ queryKey: ["player", user?.id] });
  } });
  const run = mutation.mutate;
  useEffect(() => { onPlayer(data); }, [data, onPlayer]);
  useEffect(() => {
    run(undefined);
    const focus = () => run(undefined);
    window.addEventListener("focus", focus);
    return () => window.removeEventListener("focus", focus);
  }, [run]);
  return mutation.isError ? <div className="bonus-error" role="alert">ボーナスを受け取れませんでした。<button onClick={() => run(undefined)} disabled={mutation.isPending}>もう一度受け取る</button></div> : null;
}
export function PlayerProvider({ children }: { children: ReactNode }) {
  const { user } = useAccount();
  const [data, setData] = useState<Player | null>(null);
  const [bonus, setBonus] = useState<Bonus | null>(null);
  useEffect(() => { setData(null); setBonus(null); }, [user?.id]);
  const player = user && data?.userId === user.id ? data : null;
  return <Context.Provider value={{ player, bonus: player ? bonus : null }}>
    {user && <PlayerReadBoundary key={user.id}><Suspense fallback={null}><Sync onPlayer={setData} onBonus={setBonus} /></Suspense></PlayerReadBoundary>}
    {children}
  </Context.Provider>;
}