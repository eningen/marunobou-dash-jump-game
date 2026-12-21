import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { setResponseHeader } from "@tanstack/react-start/server";
import { getMissionsList } from "@/game/missions";
export const getPlayer = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const [wallet, items, records] = await Promise.all([
      context.supabase.from("player_wallets").select("coins,login_days,last_bonus_date,equipped_skin").eq("user_id", context.userId).maybeSingle(),
      context.supabase.from("player_items").select("item_id,quantity").eq("user_id", context.userId).order("item_id").limit(5),
      context.supabase.from("player_records").select("stage,time_ms").eq("user_id", context.userId).order("stage").limit(6),
    ]);
    if (wallet.error || items.error || records.error) throw new Error("持ち物を読み込めませんでした。");
    return { userId: context.userId, wallet: wallet.data, items: items.data ?? [], records: records.data ?? [] };
  });
export const claimBonus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("claim_login_bonus");
    if (error) throw new Error("ログインボーナスを受け取れませんでした。もう一度お試しください。");
    return z.object({ reward: z.number(), days: z.number(), coins: z.number() }).parse(data);
  });
export const drawGacha = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ requestId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const result = await context.supabase.rpc("draw_player_gacha", { p_request: data.requestId });
    if (result.error) throw new Error("ガチャを回せませんでした。残高を確認して再度お試しください。");
    return z.enum(["mint", "sky", "wing", "aurora", "santa"]).parse(result.data);
  });
export const equipSkin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ skin: z.enum(["default", "mint", "sky", "aurora", "santa"]) }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.rpc("equip_player_skin", { p_skin: data.skin });
    if (error) throw new Error("着せ替えを保存できませんでした。");
    return { skin: data.skin };
  });
export const useWing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ requestId: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.rpc("consume_player_wing", { p_request: data.requestId });
    if (error) throw new Error("アイテムを使えませんでした。持ち物を確認してください。");
    return { seconds: 4 };
  });
export const saveRecord = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ stage: z.number().int().min(0).max(5), timeMs: z.number().int().min(1).max(3600000) }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.rpc("save_player_record", { p_stage: data.stage, p_time: data.timeMs });
    if (error) throw new Error("通常プレイの記録を保存できませんでした。");
    return { saved: true };
  });

export const getMissionsData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const [claimed, stats] = await Promise.all([
      context.supabase.from("player_missions").select("mission_id").eq("user_id", context.userId),
      context.supabase.from("player_mission_stats").select("stat_key,val").eq("user_id", context.userId),
    ]);
    if (claimed.error || stats.error) throw new Error("ミッション情報を読み込めませんでした。");
    const claimedSet = (claimed.data ?? []).map((c) => c.mission_id);
    const statsMap: Record<string, number> = {};
    for (const s of stats.data ?? []) statsMap[s.stat_key] = s.val;
    return { claimed: claimedSet, stats: statsMap };
  });

export const reportActivity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      jumps: z.number().int().min(0).max(10000).default(0),
      dashes: z.number().int().min(0).max(10000).default(0),
      clearedStage: z.number().int().min(0).max(5).optional(),
      rtaStage0Ms: z.number().int().min(1).max(3600000).optional(),
    }),
  )
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.rpc("report_mission_activity", {
      p_jumps: data.jumps,
      p_dashes: data.dashes,
      p_cleared_stage: data.clearedStage ?? undefined,
      p_rta_stage0_ms: data.rtaStage0Ms ?? undefined,
    });
    if (error) throw new Error("ミッション進捗を保存できませんでした。");
    return { ok: true };
  });

export const claimMission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ missionId: z.string().min(1).max(100) }))
  .handler(async ({ context, data }) => {
    const mission = getMissionsList().find((m) => m.id === data.missionId);
    if (!mission) throw new Error("存在しないミッションです。");
    const [claimed, stat] = await Promise.all([
      context.supabase.from("player_missions").select("mission_id").eq("user_id", context.userId).eq("mission_id", mission.id).maybeSingle(),
      context.supabase.from("player_mission_stats").select("val").eq("user_id", context.userId).eq("stat_key", mission.statKey).maybeSingle(),
    ]);
    if (claimed.error || stat.error) throw new Error("達成状況を確認できませんでした。");
    if (claimed.data) throw new Error("このミッションの報酬は受取済みです。");
    const value = stat.data?.val ?? 0;
    const complete = mission.id === "rta_stage_0_15s" ? value > 0 && value <= mission.target : value >= mission.target;
    if (!complete) throw new Error("ミッションを達成してから受け取ってください。");
    const { data: coins, error } = await context.supabase.rpc("claim_mission_reward", {
      p_mission_id: mission.id,
      p_reward_coins: mission.reward,
    });
    if (error) throw new Error("報酬を受け取れませんでした。");
    return { coins: z.number().int().parse(coins) };
  });
