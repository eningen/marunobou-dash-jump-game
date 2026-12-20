import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { setResponseHeader } from "@tanstack/react-start/server";
export const getPlayer = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    setResponseHeader("Cache-Control", "private, no-store");
    const [wallet, items, records] = await Promise.all([
      context.supabase.from("player_wallets").select("coins,login_days,last_bonus_date,equipped_skin").eq("user_id", context.userId).maybeSingle(),
      context.supabase.from("player_items").select("item_id,quantity").eq("user_id", context.userId).order("item_id").limit(5),
      context.supabase.from("player_records").select("stage,time_ms").eq("user_id", context.userId).order("stage").limit(3),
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
  .inputValidator(z.object({ stage: z.number().int().min(0).max(2), timeMs: z.number().int().min(1).max(3600000) }))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.rpc("save_player_record", { p_stage: data.stage, p_time: data.timeMs });
    if (error) throw new Error("通常プレイの記録を保存できませんでした。");
    return { saved: true };
  });