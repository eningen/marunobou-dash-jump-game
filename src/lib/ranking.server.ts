import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { verifyReplay } from "@/game/rta";
import { encodeGhostFrames } from "@/game/ghost";

function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
          headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

function makeInviteCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  const buf = new Uint8Array(6);
  crypto.getRandomValues(buf);
  for (const b of buf) code += chars[b % chars.length];
  return code;
}

export async function readRankings(stage: number) {
  const client = publicClient();
  const [{ data, error }, { data: ghosts }] = await Promise.all([
    client.from("rta_scores").select("user_id,nickname,time_ms,achieved_at").eq("stage", stage)
      .order("time_ms").order("achieved_at").order("user_id").limit(50),
    client.from("rta_ghosts" as never).select("id,user_id").eq("stage", stage),
  ]);
  if (error) throw new Error("ランキングを取得できませんでした。もう一度お試しください。");
  const ghostMap = new Map<string, string>();
  for (const g of (ghosts ?? []) as Array<{ id: string; user_id: string }>) ghostMap.set(g.user_id, g.id);
  return data.map((row) => ({
    nickname: row.nickname,
    time_ms: row.time_ms,
    achieved_at: row.achieved_at,
    ghost_id: ghostMap.get(row.user_id) ?? null,
  }));
}

export async function readWorldGhost(ghostId: string) {
  const client = publicClient();
  const { data, error } = await client
    .from("rta_ghosts" as never)
    .select("stage,nickname,time_ms,frames")
    .eq("id", ghostId)
    .single();
  if (error || !data) throw new Error("ゴースト記録を取得できませんでした。");
  return data as unknown as { stage: number; nickname: string; time_ms: number; frames: number[] };
}

export async function readRandomWorldGhost(stage: number) {
  const client = publicClient();
  const { data: list, error } = await client
    .from("rta_ghosts" as never)
    .select("id")
    .eq("stage", stage)
    .limit(50);
  if (error) throw new Error("世界のゴーストを読み込めませんでした。");
  const rows = (list ?? []) as Array<{ id: string }>;
  if (rows.length === 0) {
    throw new Error("このステージにはまだ世界のゴースト記録がありません。");
  }
  const picked = rows[Math.floor(Math.random() * rows.length)]!;
  return readWorldGhost(picked.id);
}

export async function createFriendInvite(userId: string, stage: number, mode: "ghost" | "live") {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  let ghostId: string | null = null;
  if (mode === "ghost") {
    const { data: ghost } = await supabaseAdmin
      .from("rta_ghosts" as never)
      .select("id")
      .eq("stage", stage)
      .eq("user_id", userId)
      .maybeSingle();
    ghostId = (ghost as { id?: string } | null)?.id ?? null;
    if (!ghostId) {
      throw new Error("先にこのステージでランキングをゴールして、自分のゴーストを保存してください。");
    }
  }
  for (let i = 0; i < 5; i++) {
    const code = makeInviteCode();
    const { error } = await supabaseAdmin
      .from("friend_invites" as never)
      .insert({ code, user_id: userId, stage, mode, ghost_id: ghostId } as never);
    if (!error) return { code, stage, mode };
  }
  throw new Error("招待コードを作成できませんでした。もう一度お試しください。");
}

export async function lookupFriendInvite(rawCode: string) {
  const code = rawCode.trim().toUpperCase();
  if (!code) throw new Error("招待コードを入力してください。");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("friend_invites" as never)
    .select("code,stage,mode,ghost_id")
    .eq("code", code)
    .maybeSingle();
  if (error || !data) throw new Error("招待コードが見つかりませんでした。");
  const invite = data as unknown as {
    code: string;
    stage: number;
    mode: "ghost" | "live";
    ghost_id: string | null;
  };
  let ghost: { stage: number; nickname: string; time_ms: number; frames: number[] } | null = null;
  if (invite.mode === "ghost") {
    if (!invite.ghost_id) throw new Error("この招待コードにはゴースト記録がありません。");
    ghost = await readWorldGhost(invite.ghost_id);
  }
  return { code: invite.code, stage: invite.stage, mode: invite.mode, ghost };
}

export async function startRun(userId: string, stage: number) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  // Only a bounded number of attempts can be started each minute.
  const { count, error: rateError } = await supabaseAdmin
    .from("rta_runs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("started_at", new Date(Date.now() - 60000).toISOString());
  if (rateError) throw new Error("挑戦を開始できませんでした。");
  if ((count ?? 0) >= 10) throw new Error("少し待ってから再挑戦してください。");
  const { data, error } = await supabaseAdmin
    .from("rta_runs")
    .insert({ user_id: userId, stage })
    .select("id")
    .single();
  if (error) throw new Error("挑戦を開始できませんでした。");
  return data;
}

export async function submitRun(userId: string, runId: string, frames: number[]) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: run, error } = await supabaseAdmin
    .from("rta_runs")
    .select("stage,started_at,finished_at")
    .eq("id", runId)
    .eq("user_id", userId)
    .single();
  if (error || !run || run.finished_at || Date.now() - Date.parse(run.started_at) > 1800000)
    throw new Error("この挑戦は無効です。もう一度挑戦してください。");
  const timeMs = verifyReplay(run.stage, frames);
  const { error: saveError } = await supabaseAdmin.rpc("record_verified_score", {
    p_run: runId,
    p_user: userId,
    p_time: timeMs,
  });
  if (saveError) throw new Error("記録を保存できませんでした。ランキングから再挑戦してください。");

  // 自己ベストを更新したときだけ世界ゴーストも保存（失敗してもスコア保存は維持）
  try {
    const [{ data: profile }, { data: existing }] = await Promise.all([
      supabaseAdmin.from("profiles").select("nickname").eq("id", userId).single(),
      supabaseAdmin.from("rta_ghosts" as never).select("time_ms").eq("stage", run.stage).eq("user_id", userId).maybeSingle(),
    ]);
    const prevTime = (existing as { time_ms?: number } | null)?.time_ms;
    if (profile?.nickname && (prevTime === undefined || timeMs < prevTime)) {
      await supabaseAdmin.from("rta_ghosts" as never).upsert({
        stage: run.stage,
        user_id: userId,
        nickname: profile.nickname,
        time_ms: timeMs,
        frames: encodeGhostFrames(frames),
        achieved_at: new Date().toISOString(),
      } as never, { onConflict: "stage,user_id" });
    }
  } catch {
    // ゴースト保存は任意
  }
  return { timeMs };
}