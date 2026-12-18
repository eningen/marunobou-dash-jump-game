import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { verifyReplay } from "@/game/rta";
export async function readRankings(stage: number) {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const client = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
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
  const { data, error } = await client
    .from("rta_scores")
    .select("nickname,time_ms,achieved_at")
    .eq("stage", stage)
    .order("time_ms")
    .order("achieved_at")
    .order("user_id")
    .limit(50);
  if (error) throw new Error("ランキングを取得できませんでした。もう一度お試しください。");
  return data;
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
  return { timeMs };
}
