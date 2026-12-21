import { japanDate } from "./rewards";

export type Mission = {
  id: string;
  title: string;
  category: "starter" | "daily";
  target: number;
  reward: number;
  statKey: string;
};

export function getTodayDate(): string {
  return japanDate(new Date());
}

export function getMissionsList(): Mission[] {
  const today = getTodayDate();
  return [
    { id: "play_first", title: "初めてプレイする", category: "starter", target: 1, reward: 5, statKey: "played" },
    { id: "jump_50", title: "累計50回ジャンプする", category: "starter", target: 50, reward: 3, statKey: "jumps_total" },
    { id: "jump_100", title: "累計100回ジャンプする", category: "starter", target: 100, reward: 5, statKey: "jumps_total" },
    { id: "dash_30", title: "累計30回ダッシュする", category: "starter", target: 30, reward: 4, statKey: "dashes_total" },
    { id: "clear_stage_0", title: "ステージ1をクリア", category: "starter", target: 1, reward: 4, statKey: "clear_stage_0" },
    { id: "clear_stage_1", title: "ステージ2をクリア", category: "starter", target: 1, reward: 4, statKey: "clear_stage_1" },
    { id: "clear_stage_2", title: "ステージ3をクリア", category: "starter", target: 1, reward: 3, statKey: "clear_stage_2" },
    { id: "clear_stage_3", title: "ステージ4をクリア", category: "starter", target: 1, reward: 3, statKey: "clear_stage_3" },
    { id: "clear_stage_4", title: "ステージ5をクリア", category: "starter", target: 1, reward: 5, statKey: "clear_stage_4" },
    { id: "clear_stage_5", title: "ステージ6をクリア", category: "starter", target: 1, reward: 5, statKey: "clear_stage_5" },
    { id: "clear_stage_6", title: "ステージ7をクリア", category: "starter", target: 1, reward: 5, statKey: "clear_stage_6" },
    { id: "rta_stage_0_15s", title: "【上級】RTAステージ1を15秒以内でクリア", category: "starter", target: 15000, reward: 10, statKey: "rta_stage_0_best" },
    { id: `daily_clear_${today}`, title: "ステージを1回クリアする", category: "daily", target: 1, reward: 3, statKey: `clears_${today}` },
    { id: `daily_jump_${today}`, title: "1日20回ジャンプする", category: "daily", target: 20, reward: 2, statKey: `jumps_${today}` },
    { id: `daily_dash_${today}`, title: "1日5回ダッシュを使う", category: "daily", target: 5, reward: 2, statKey: `dashes_${today}` },
  ];
}
