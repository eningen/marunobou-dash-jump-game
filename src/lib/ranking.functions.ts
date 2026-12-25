import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { MAX_TICKS } from "@/game/rta";

export const nicknameSchema = z
  .string()
  .trim()
  .min(1, "ニックネームを入力してください。")
  .max(16, "16文字以内で入力してください。")
  .refine((v) => !/[\u0000-\u001f\u007f]/.test(v), "使用できない文字が含まれています。");

export const getRankings = createServerFn({ method: "GET" })
  .inputValidator(z.object({ stage: z.number().int().min(0).max(6) }))
  .handler(async ({ data }) => {
    const { readRankings } = await import("./ranking.server");
    return readRankings(data.stage);
  });

export const getWorldGhost = createServerFn({ method: "GET" })
  .inputValidator(z.object({ ghostId: z.string().uuid() }))
  .handler(async ({ data }) => {
    const { readWorldGhost } = await import("./ranking.server");
    return readWorldGhost(data.ghostId);
  });

export const getRandomWorldGhost = createServerFn({ method: "GET" })
  .inputValidator(z.object({ stage: z.number().int().min(0).max(6) }))
  .handler(async ({ data }) => {
    const { readRandomWorldGhost } = await import("./ranking.server");
    return readRandomWorldGhost(data.stage);
  });

export const issueFriendInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      stage: z.number().int().min(0).max(6),
      mode: z.enum(["ghost", "live"]),
    }),
  )
  .handler(async ({ data, context }) => {
    const { createFriendInvite } = await import("./ranking.server");
    return createFriendInvite(context.userId, data.stage, data.mode);
  });

export const resolveFriendInvite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ code: z.string().trim().min(1).max(16) }))
  .handler(async ({ data }) => {
    const { lookupFriendInvite } = await import("./ranking.server");
    return lookupFriendInvite(data.code);
  });

export const getProfile = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("profiles")
      .select("nickname")
      .eq("id", context.userId)
      .single();
    if (error) throw new Error("ニックネームを取得できませんでした。");
    return data;
  });

export const saveNickname = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ nickname: nicknameSchema }))
  .handler(async ({ data, context }) => {
    const { data: profile, error } = await context.supabase
      .from("profiles")
      .update({ nickname: data.nickname })
      .eq("id", context.userId)
      .select("nickname")
      .single();
    if (error) throw new Error("ニックネームを保存できませんでした。");
    return profile;
  });

export const beginRun = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ stage: z.number().int().min(0).max(6) }))
  .handler(async ({ data, context }) => {
    const { data: profile } = await context.supabase
      .from("profiles")
      .select("nickname")
      .eq("id", context.userId)
      .single();
    if (!profile?.nickname.trim()) throw new Error("先にニックネームを登録してください。");
    const { startRun } = await import("./ranking.server");
    return startRun(context.userId, data.stage);
  });

export const finishRun = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      runId: z.string().uuid(),
      frames: z.array(z.number().int().min(0).max(15)).min(1).max(MAX_TICKS),
    }),
  )
  .handler(async ({ data, context }) => {
    const { submitRun } = await import("./ranking.server");
    return submitRun(context.userId, data.runId, data.frames);
  });
