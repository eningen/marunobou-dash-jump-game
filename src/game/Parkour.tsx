import { lovable } from "@/integrations/lovable";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { beginRun, finishRun, getRandomWorldGhost, getWorldGhost } from "@/lib/ranking.functions";
import { encodeInput, MAX_TICKS, STAGE7_MAX_TICKS } from "./rta";
import { buildGhostPath, encodeGhostFrames, loadSelfGhost, sampleGhostPoint, saveSelfGhost } from "./ghost";
import type { GhostDrawItem, GhostPoint } from "./ghost";
import Ranking from "./Ranking";
import Rewards from "./Rewards";
import { PlayerProvider, usePlayer } from "./Player";
import { canUseWing, registrationNotice, isSantaEventActive } from "./rewards";
import { saveRecord, useWing, reportActivity, completeStage7 } from "@/lib/rewards.functions";
import { useAccount } from "./Account";
import { supabase } from "@/integrations/supabase/client";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Flag,
  Gift,
  Wind,
  Maximize2,
  Music,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import { createGame, levels, step, respawn, formatTime, timerPhase, timerRemaining, turretPhase, PLATFORM_TIMER, triggerFireDragon, HOLLOW_STEALTH_COOLDOWN } from "./engine";
import { COMMAND_WORLD_LEVEL, createCommandWorldLevel, executeCommand, drawBuildGrid, placeBuildObject, removeBuildObjectNear } from "./commandWorld";
import {
  BLOCK_LABELS,
  CRAFT_GRID_SIZE,
  HOTBAR_SIZE,
  createSurvivalState,
  drawSurvivalWorld,
  getCraftResult,
  isArmorItem,
  equipFromInventory,
  unequip,
  getArmorPoints,
  interactSurvivalAtScreen,
  isCraftingTableAtScreen,
  isFurnaceAtScreen,
  chestKeyAtScreen,
  getChestSlots,
  getBlockIconUrl,
  putInvToChest,
  takeChestSlot,
  putInvToFurnace,
  returnFurnaceToInventory,
  smeltFurnace,
  takeFurnaceSlot,
  moveCraftToInv,
  moveInvToCraft,
  returnCraftGridToInventory,
  loadSurvivalState,
  saveSurvivalState,
  MAX_HEALTH,
  setCraftMode,
  stepSurvival,
  swapCraftSlots,
  takeCraftResult,
  type InventorySlot,
  type SurvivalState,
} from "./survivalMode";
import { BLOCK_STYLES, type BlockType } from "./survivalTerrain";
import { farCheckpointIndex } from "./farLands";
import type { BuildTool } from "./commandWorld";
import { commandWorldCoords, formatCommandCoords } from "./commandCoords";
import type { GameState, Input } from "./engine";
import { renderGame } from "./renderer";
import { bgm } from "./bgm";
import Joystick from "./Joystick";
import SurvivalHealth from "./SurvivalHealth";
import RecipeBook from "./RecipeBook";
import Zukan from "./Zukan";
import { FOOD, eatSelected } from "./hunger";
import { STAGE7_INDEX, CHARACTERS, CHARACTER_CATEGORIES, characterMoveSpeed, characterJumpVy, characterGravity } from "./characters";
import type { CharacterId } from "./characters";
type Status = "ready" | "playing" | "paused" | "won";
type Stage7RewardResult = Awaited<ReturnType<typeof completeStage7>>;
const SFX_VOLUME_KEY = "nighthop.sfx.volume.v1";
const STAGE7_PENDING_KEY = "nighthop.pendingStage7";
function swatchStyle(type: BlockType) {
  const url = getBlockIconUrl(type);
  if (url) return { backgroundImage: `url(${url})`, backgroundSize: "cover", backgroundPosition: "center" };
  const style = BLOCK_STYLES[type];
  return { background: style.fill, borderTop: style.top ? `4px solid ${style.top}` : undefined };
}
export default function Parkour() {
  return <PlayerProvider><ParkourGame /></PlayerProvider>;
}
function ParkourGame() {
  const { user, ready } = useAccount();
  const { player, bonus } = usePlayer();
  const userRef = useRef(user); userRef.current = user;
  const skinRef = useRef("default"); skinRef.current = player?.wallet?.equipped_skin ?? "default";
  const wingCount = player?.items.find(i => i.item_id === "wing")?.quantity ?? 0;
  const wingCountRef = useRef(wingCount); wingCountRef.current = wingCount;
  const queryClient = useQueryClient();
  const saveNormal = useServerFn(saveRecord);
  const consume = useServerFn(useWing);
  const reportMission = useServerFn(reportActivity);
  const missionActivityMutation = useMutation({ mutationFn: reportMission, onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ["player_missions", userRef.current?.id] }); }, onError: () => setItemMessage("ミッション進捗を保存できませんでした。ログイン状態を確認してください。") });
  const wingBusy = useRef(false);
  const wingRequest = useRef<string | null>(null);
  const jumpsCountRef = useRef(0);
  const dashesCountRef = useRef(0);
  const [itemMessage, setItemMessage] = useState("");
  const wingMutation = useMutation({ mutationFn: consume });
  const recordMutation = useMutation({ mutationFn: saveNormal,
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ["player"] }); },
    onError: () => setItemMessage("通常プレイの記録を保存できませんでした。") });
  const saveRef = useRef(recordMutation.mutate); saveRef.current = recordMutation.mutate;
  const begin = useServerFn(beginRun);
  const finish = useServerFn(finishRun);
  const attempt = useRef<{ id: string; frames: number[]; userId: string } | null>(null);
  const [rankingMessage, setRankingMessage] = useState("");
  const [rankingStage, setRankingStage] = useState(0);
  const beginMutation = useMutation({ mutationFn: begin });
  const finishMutation = useMutation({
    mutationFn: finish,
    onSuccess: () => {
      setRankingMessage("ランキングにベストタイムを登録しました。");
      void queryClient.invalidateQueries({ queryKey: ["rankings"] });
    },
    onError: () =>
      setRankingMessage("記録を保存できませんでした。ランキングから再挑戦してください。"),
  });
  const submitRef = useRef(finishMutation.mutate);
  submitRef.current = finishMutation.mutate;
  useEffect(() => {
    if (attempt.current && attempt.current.userId !== user?.id) {
      attempt.current = null;
      setRankingMessage("ログイン状態が変わったため、通常プレイに切り替えました。");
    }
  }, [user?.id]);
  const fetchWorldGhost = useServerFn(getWorldGhost);
  const fetchRandomWorldGhost = useServerFn(getRandomWorldGhost);
  const [liveRoomCode, setLiveRoomCode] = useState<string | null>(null);
  const liveRemoteRef = useRef<{ label: string; point: GhostPoint } | null>(null);
  const liveChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const lastLiveSendRef = useRef(0);
  async function raceRandomWorldGhost() { if (selected > 6) { setRankingMessage("世界のゴースト対戦はステージ1〜7で遊べます。"); return; } try { const g = await fetchRandomWorldGhost({ data: { stage: selected } }); const path = buildGhostPath({ stage: g.stage, label: g.nickname, kind: "world", timeMs: g.time_ms, frames: g.frames }); worldGhostRef.current = { stage: g.stage, label: g.nickname, path }; setWorldGhostLabel(`${g.nickname} (${formatTime(g.time_ms / 1000)})`); setShowWorldGhost(true); setLiveRoomCode(null); select(g.stage); setHelp(null); runFramesRef.current = []; runPhysicsRef.current = null; changeStatus("playing"); canvas.current?.focus(); } catch (e) { setRankingMessage(e instanceof Error ? e.message : "世界のゴーストを読み込めませんでした。"); } }
  function startLiveRoom(code: string, stage: number) { setLiveRoomCode(code); worldGhostRef.current = null; setWorldGhostLabel(`LIVE:${code}`); setShowWorldGhost(true); select(stage); setHelp(null); runFramesRef.current = []; runPhysicsRef.current = null; changeStatus("playing"); canvas.current?.focus(); }
  useEffect(() => { if (!liveRoomCode) { liveRemoteRef.current = null; return; } const ch = supabase.channel(`nighthop-live-${liveRoomCode}`).on("broadcast", { event: "pos" }, ({ payload }) => { const p = payload as { userId?: string; label?: string; x?: number; y?: number; facing?: number; dash?: number; grounded?: boolean }; if (!p || p.userId === user?.id || typeof p.x !== "number" || typeof p.y !== "number") return; liveRemoteRef.current = { label: p.label || "友達", point: { t: 0, x: p.x, y: p.y, facing: p.facing ?? 1, dash: p.dash ?? 0, grounded: Boolean(p.grounded) } }; }).subscribe(); liveChannelRef.current = ch; return () => { liveChannelRef.current = null; liveRemoteRef.current = null; void supabase.removeChannel(ch); }; }, [liveRoomCode, user?.id]);
  const runFramesRef = useRef<number[]>([]);
  const runPhysicsRef = useRef<{ runSpeed: number; jumpVy: number; gravity: number } | null>(null);
  const selfGhostPathRef = useRef<GhostPoint[]>([]);
  const worldGhostRef = useRef<{ stage: number; label: string; path: GhostPoint[] } | null>(null);
  const [showSelfGhost, setShowSelfGhost] = useState(true);
  const [showWorldGhost, setShowWorldGhost] = useState(true);
  const [hasSelfGhost, setHasSelfGhost] = useState(false);
  const [worldGhostLabel, setWorldGhostLabel] = useState<string | null>(null);
  const showSelfGhostRef = useRef(true);
  const showWorldGhostRef = useRef(true);
  showSelfGhostRef.current = showSelfGhost;
  showWorldGhostRef.current = showWorldGhost;
  function refreshSelfGhost(stage: number) {
    const saved = loadSelfGhost(stage);
    selfGhostPathRef.current = saved ? buildGhostPath(saved) : [];
    setHasSelfGhost(selfGhostPathRef.current.length > 0);
  }
  async function raceGhost(ghostId: string) {
    try {
      const g = await fetchWorldGhost({ data: { ghostId } });
      const path = buildGhostPath({ stage: g.stage, label: g.nickname, kind: "world", timeMs: g.time_ms, frames: g.frames });
      worldGhostRef.current = { stage: g.stage, label: g.nickname, path };
      setWorldGhostLabel(`${g.nickname} (${formatTime(g.time_ms / 1000)})`);
      setShowWorldGhost(true);
      select(g.stage);
      setHelp(null);
      runFramesRef.current = [];
      runPhysicsRef.current = null;
      changeStatus("playing");
      canvas.current?.focus();
    } catch {
      setRankingMessage("ゴーストを読み込めませんでした。もう一度お試しください。");
    }
  }
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const game = useRef<GameState>(createGame());
  const input = useRef<Input>({ left: false, right: false, jump: false, dash: false });
  const statusRef = useRef<Status>("ready");
  const levelRef = useRef(0);
  const activeLevelRef = useRef(levels[0]!);
  const isCommandWorldRef = useRef(false);
  const isSurvivalRef = useRef(false);
  const survivalRef = useRef<SurvivalState | null>(null);
  const lastSurvivalUIRef = useRef(0);
  const lastSurvivalInvVerRef = useRef(-1);
  const lastSurvivalSelRef = useRef(-1);
  const lastSurvivalHealthRef = useRef(MAX_HEALTH);
  const lastSurvivalHungerRef = useRef(20);
  const lastSurvivalDeathsRef = useRef(0);
  const [survivalHealth, setSurvivalHealth] = useState(MAX_HEALTH);
  const [survivalHunger, setSurvivalHunger] = useState(20);
  const [showRecipes, setShowRecipes] = useState(false);
  const [survivalTool, setSurvivalTool] = useState<"mine" | "place">("mine");
  const [survivalInvOpen, setSurvivalInvOpen] = useState(false);
  const [survivalSelected, setSurvivalSelected] = useState(0);
  const [survivalSlots, setSurvivalSlots] = useState<(InventorySlot | null)[]>([]);
  const [survivalEquipment, setSurvivalEquipment] = useState<SurvivalState["equipment"]>({ head: null, chest: null, legs: null, feet: null });
  const [survivalArmorPoints, setSurvivalArmorPoints] = useState(0);
  const [survivalCraft, setSurvivalCraft] = useState<(InventorySlot | null)[]>(() =>
    Array.from({ length: CRAFT_GRID_SIZE }, () => null),
  );
  const [survivalCraftMode, setSurvivalCraftMode] = useState<2 | 3>(2);
  const [survivalFurnaceOpen, setSurvivalFurnaceOpen] = useState(false);
  const [openChestKey, setOpenChestKey] = useState<string | null>(null);
  const [furnaceUI, setFurnaceUI] = useState<{
    input: InventorySlot | null;
    fuel: InventorySlot | null;
    output: InventorySlot | null;
    fuelLeft: number;
  }>({ input: null, fuel: null, output: null, fuelLeft: 0 });
  const [survivalHeldInv, setSurvivalHeldInv] = useState<number | null>(null);
  const craftDragRef = useRef<{ kind: "inv" | "craft"; idx: number; startX: number; startY: number; moved: boolean } | null>(null);
  const [craftDragGhost, setCraftDragGhost] = useState<{ x: number; y: number; type: BlockType } | null>(null);

  const syncSurvivalUI = () => {
    const sv = survivalRef.current;
    if (!sv) return;
    setSurvivalSlots(sv.inventory.map((it) => (it ? { ...it } : null)));
    setSurvivalHealth(sv.health);
    lastSurvivalHealthRef.current = sv.health;
    setSurvivalHunger(sv.hunger);
    lastSurvivalHungerRef.current = sv.hunger;
    lastSurvivalDeathsRef.current = sv.deaths;
    setSurvivalEquipment({ ...sv.equipment });
    setSurvivalArmorPoints(getArmorPoints(sv));
    setSurvivalCraft(sv.craftGrid.map((it) => (it ? { ...it } : null)));
    setSurvivalCraftMode(sv.craftMode);
    setFurnaceUI({
      input: sv.furnaceInput ? { ...sv.furnaceInput } : null,
      fuel: sv.furnaceFuel ? { ...sv.furnaceFuel } : null,
      output: sv.furnaceOutput ? { ...sv.furnaceOutput } : null,
      fuelLeft: sv.furnaceFuelLeft,
    });
  };

  const openSurvivalCraft = (mode: 2 | 3) => {
    if (survivalRef.current) {
      setCraftMode(survivalRef.current, mode);
      syncSurvivalUI();
    }
    setSurvivalHeldInv(null);
    setSurvivalInvOpen(true);
  };

  const closeSurvivalInv = () => {
    if (survivalRef.current) {
      returnCraftGridToInventory(survivalRef.current);
      setCraftMode(survivalRef.current, 2);
      syncSurvivalUI();
    }
    setSurvivalHeldInv(null);
    setCraftDragGhost(null);
    craftDragRef.current = null;
    setSurvivalInvOpen(false);
  };
  const openSurvivalFurnace = () => {
    setSurvivalInvOpen(false);
    setSurvivalHeldInv(null);
    syncSurvivalUI();
    setSurvivalFurnaceOpen(true);
  };
  const closeSurvivalFurnace = () => {
    if (survivalRef.current) {
      returnFurnaceToInventory(survivalRef.current);
      syncSurvivalUI();
    }
    setSurvivalHeldInv(null);
    setSurvivalFurnaceOpen(false);
  };
  const [isSurvival, setIsSurvival] = useState(false);
  useEffect(() => {
    if (!isSurvival) return;
    const saveNow = () => { if (survivalRef.current) saveSurvivalState(survivalRef.current); };
    const timer = window.setInterval(saveNow, 10_000);
    const onHide = () => { if (document.visibilityState === "hidden") saveNow(); };
    window.addEventListener("pagehide", saveNow);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("pagehide", saveNow);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [isSurvival]);

  const [isBuilding, setIsBuilding] = useState(true);
  const isBuildingRef = useRef(true); isBuildingRef.current = isBuilding;
  const [buildTool, setBuildTool] = useState<BuildTool>("platform");
  const buildToolRef = useRef<BuildTool>("platform"); buildToolRef.current = buildTool;
  const [showGrid, setShowGrid] = useState(true);
  const showGridRef = useRef(true); showGridRef.current = showGrid;
  const customWorldLevelRef = useRef(createCommandWorldLevel());
  const zoom = useRef(1);
  const anchor = useRef({ x: 550, y: 280 });
  const [status, setStatus] = useState<Status>("ready");
  const [selected, setSelected] = useState(0);
  useEffect(() => { refreshSelfGhost(selected); }, [selected]);
  const STAGES_PER_PAGE = 20;
  const [stagePage, setStagePage] = useState(0);
  const stagePageCount = Math.max(1, Math.ceil(levels.length / STAGES_PER_PAGE));
  const visibleStages = levels.slice(stagePage * STAGES_PER_PAGE, (stagePage + 1) * STAGES_PER_PAGE);
  const [touchMode, setTouchMode] = useState<"buttons" | "stick">("buttons");
  const [controlReset, setControlReset] = useState(0);
  const [stats, setStats] = useState({
    time: 0,
    deaths: 0,
    progress: 0,
    checkpoint: 0,
    cooldown: 0,
    diamonds: 0,
  });
  const [completed, setCompleted] = useState<Record<number, number>>({});
  const [help, setHelp] = useState<"help" | "ranking" | "rewards" | "hints" | "command" | "zukan" | null>(null);
  const [isCommandWorld, setIsCommandWorld] = useState(false);
  const [commandInput, setCommandInput] = useState("");
  const [customSpeed, setCustomSpeed] = useState<number | null>(null);
  const customSpeedRef = useRef<number | null>(null);
  customSpeedRef.current = customSpeed;
  const [commandMsg, setCommandMsg] = useState<{ text: string; success: boolean } | null>(null);
  const [coords, setCoords] = useState({ left: 0, up: 0, right: 0 });
  const [flight, setFlight] = useState(0);
  const [dragonCooldown, setDragonCooldown] = useState(0);
  function triggerDragon() { if (attempt.current || statusRef.current !== "playing" || skinRef.current !== "dragon") return; if (triggerFireDragon(game.current)) { setDragonCooldown(game.current.dragonCooldown); setItemMessage("🔥 炎の竜の攻撃！"); tone(220, 0, 0.14); tone(440, 0.05, 0.18); } }
  const triggerDragonRef = useRef(triggerDragon); triggerDragonRef.current = triggerDragon;
  const [stage7Prompt, setStage7Prompt] = useState(false);
  const [stage7Busy, setStage7Busy] = useState(false);
  const [stage7Error, setStage7Error] = useState("");
  const [stage7Result, setStage7Result] = useState<Stage7RewardResult | null>(null);
  const [stage7Saving, setStage7Saving] = useState(false);
  const stage7PromptRef = useRef(false);
  stage7PromptRef.current = stage7Prompt;
  const stage7Frames = useRef<number[] | null>(null);
  const stage7WingPending = useRef(false);
  const stage7Character = useRef<CharacterId>("default");
  const stage7Submission = useRef<{ frames: number[]; character: CharacterId; ranked: boolean } | null>(null);
  const stage7Submitted = useRef(false);
  const complete7 = useServerFn(completeStage7);
  const stage7Mutation = useMutation({
    mutationFn: complete7,
    onSuccess: (result) => {
      setStage7Saving(false);
      setStage7Result(result);
      void queryClient.invalidateQueries({ queryKey: ["player", userRef.current?.id] });
    },
    onError: () => {
      setStage7Saving(false);
      setStage7Error("ステージ7の報酬を保存できませんでした。もう一度お試しください。");
    },
  });
  useEffect(() => { setCompleted({}); game.current.flight = 0; wingRequest.current = null; }, [user?.id]);
  useEffect(() => {
    if (!user) return;
    let pending = false;
    try {
      pending = window.sessionStorage.getItem(STAGE7_PENDING_KEY) === "1";
      if (pending) window.sessionStorage.removeItem(STAGE7_PENDING_KEY);
    } catch { /* ignore */ }
    if (pending || stage7PromptRef.current) {
      stage7PromptRef.current = false;
      setStage7Prompt(false);
      setStage7Busy(false);
      select(STAGE7_INDEX);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);
  useEffect(() => {
    if (!ready || user) return;
    try { window.sessionStorage.removeItem(STAGE7_PENDING_KEY); } catch { /* ignore */ }
    if (levelRef.current === STAGE7_INDEX) select(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, user]);
  const helpRef = useRef<HTMLElement>(null);
  const helpOpen = useRef(false);
  useEffect(() => {
    helpOpen.current = help !== null;
    if (!help) return;
    const previous = document.activeElement;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") {
        e.preventDefault();
        setHelp(null);
      }
      if (e.code === "Tab") {
        const buttons = helpRef.current?.querySelectorAll<HTMLElement>("button:not(:disabled), input, select, summary");
        const first = buttons?.[0],
          last = buttons?.[buttons.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [help]);
  const [sound, setSound] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [bgmOn, setBgmOn] = useState(true);
  const [bgmVolume, setBgmVolume] = useState(0.5);
  const [sfxVolume, setSfxVolume] = useState(0.8);
  const audio = useRef<AudioContext | null>(null);
  const sfxGain = useRef<GainNode | null>(null);
  const sfxVolumeRef = useRef(0.8);
  const soundRef = useRef(true);
  useEffect(() => {
    const detach = bgm.attach();
    const settings = bgm.settings;
    setBgmOn(settings.enabled);
    setBgmVolume(settings.volume);
    try {
      const raw = window.localStorage.getItem(SFX_VOLUME_KEY);
      if (raw !== null) {
        const parsed = Number(raw);
        if (Number.isFinite(parsed)) {
          const clamped = Math.min(1, Math.max(0, parsed));
          setSfxVolume(clamped);
          sfxVolumeRef.current = clamped;
        }
      }
    } catch {
      /* localStorage が使えない環境では既定値のまま */
    }
    return detach;
  }, []);
  function toggleBgm() {
    const next = !bgmOn;
    setBgmOn(next);
    bgm.setEnabled(next);
  }
  function changeBgmVolume(value: number) {
    setBgmVolume(value);
    bgm.setVolume(value);
  }
  function changeSfxVolume(value: number) {
    setSfxVolume(value);
    sfxVolumeRef.current = value;
    const gain = sfxGain.current;
    if (gain && audio.current) gain.gain.setTargetAtTime(value, audio.current.currentTime, 0.04);
    try {
      window.localStorage.setItem(SFX_VOLUME_KEY, String(value));
    } catch {
      /* ignore */
    }
  }
  const level = isCommandWorld ? COMMAND_WORLD_LEVEL : levels[selected]!;
  const fmtCoords = formatCommandCoords(coords);
  const totalDiamonds = level.diamonds?.length ?? 0;
  const savedStage7 = player?.stageProgress?.find((p) => p.stage === STAGE7_INDEX);
  const savedBestDiamonds = savedStage7?.best_collected ?? 0;
  const savedAllCollected = savedStage7?.all_collected ?? false;
  function resetStage7Run() {
    stage7WingPending.current = false;
    stage7Frames.current = levelRef.current === STAGE7_INDEX ? [] : null;
    stage7Character.current = (skinRef.current || "default") as CharacterId;
    stage7Submission.current = null;
    stage7Submitted.current = false;
    setStage7Result(null);
    setStage7Error("");
    setStage7Saving(false);
  }
  function submitStage7(payload: { frames: number[]; character: CharacterId; ranked: boolean }) {
    stage7Submission.current = payload;
    if (stage7Submitted.current) return;
    stage7Submitted.current = true;
    setStage7Saving(true);
    setStage7Error("");
    stage7Mutation.mutate({ data: payload });
  }
  function retryStage7() {
    const payload = stage7Submission.current;
    if (!payload || stage7Saving) return;
    setStage7Saving(true);
    setStage7Error("");
    stage7Mutation.mutate({ data: payload });
  }
  async function registerForStage7() {
    if (stage7Busy) return;
    setStage7Busy(true);
    setStage7Error("");
    try { window.sessionStorage.setItem(STAGE7_PENDING_KEY, "1"); } catch { /* ignore */ }
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        try { window.sessionStorage.removeItem(STAGE7_PENDING_KEY); } catch { /* ignore */ }
        setStage7Error("参加登録できませんでした。もう一度お試しください。");
        setStage7Busy(false);
      }
    } catch {
      try { window.sessionStorage.removeItem(STAGE7_PENDING_KEY); } catch { /* ignore */ }
      setStage7Error("参加登録できませんでした。もう一度お試しください。");
      setStage7Busy(false);
    }
  }
  function tone(frequency: number, delay = 0, duration = 0.18, type: OscillatorType = "triangle", endFrequency?: number) {
    if (!soundRef.current) return;
    try {
      const context = audio.current?.state !== "closed" && audio.current
        ? audio.current
        : new AudioContext();
      audio.current = context;
      void context.resume().catch(() => {});
      if (!sfxGain.current || sfxGain.current.context !== context) {
        const master = context.createGain();
        master.gain.value = sfxVolumeRef.current;
        master.connect(context.destination);
        sfxGain.current = master;
      }
      const osc = context.createOscillator(),
        gain = context.createGain();
      const at = context.currentTime + delay;
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, at);
      osc.frequency.exponentialRampToValueAtTime(endFrequency ?? frequency * (frequency < 250 ? 0.45 : 1.25), at + duration);
      gain.gain.setValueAtTime(0.001, at);
      gain.gain.exponentialRampToValueAtTime(type === "sawtooth" ? 0.1 : 0.12, at + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, at + duration);
      osc.connect(gain);
      gain.connect(sfxGain.current ?? context.destination);
      osc.start(at);
      osc.stop(at + duration);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    } catch {
      /* Sound is optional when audio is unavailable. */
    }
  }
  function reportMissionActivity(clearedStage?: number, rtaStage0Ms?: number, force = false) {
    if (!userRef.current) return;
    const jumps = jumpsCountRef.current;
    const dashes = dashesCountRef.current;
    if (!force && jumps === 0 && dashes === 0 && clearedStage === undefined && rtaStage0Ms === undefined) return;
    jumpsCountRef.current = 0;
    dashesCountRef.current = 0;
    missionActivityMutation.mutate({ data: { jumps, dashes, clearedStage, rtaStage0Ms } });
  }
  function changeStatus(next: Status) {
    statusRef.current = next;
    setStatus(next);
    setControlReset((previous) => previous + 1);
    input.current = { left: false, right: false, jump: false, dash: false };
  }
  function handleCanvasClick(e: React.MouseEvent<HTMLCanvasElement>) {
    if (!isCommandWorldRef.current || !isBuildingRef.current) return;
    const el = canvas.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const clickScreenX = ((e.clientX - rect.left) / rect.width) * 1100;
    const clickScreenY = ((e.clientY - rect.top) / rect.height) * 560;
    const s = game.current, l = activeLevelRef.current;
    const camera = Math.max(0, Math.min(l.length - 900, s.x - 260));
    const worldX = camera + clickScreenX, worldY = clickScreenY;
    if (buildToolRef.current === "erase") {
      if (removeBuildObjectNear(l, worldX, worldY)) tone(320, 0, 0.08);
    } else {
      placeBuildObject(l, buildToolRef.current, worldX, worldY);
      tone(540, 0, 0.08);
    }
  }
  function start() {
    if (wingBusy.current) return;
    if (statusRef.current === "ready" || statusRef.current === "won") {
      attempt.current = null;
      game.current = createGame();
      runFramesRef.current = [];
      runPhysicsRef.current = null;
      resetStage7Run();
    }
    changeStatus("playing");
    reportMissionActivity(undefined, undefined, true);
    canvas.current?.focus();
    tone(660);
  }
  function retry() {
    if (wingBusy.current) return;
    if (attempt.current)
      setRankingMessage("リトライで通常プレイに切り替わりました。ランキングから再挑戦できます。");
    attempt.current = null;
    game.current = createGame();
    runFramesRef.current = [];
    runPhysicsRef.current = null;
    setStats({ time: 0, deaths: 0, progress: 0, checkpoint: 0, cooldown: 0, diamonds: 0 });
    resetStage7Run();
    changeStatus("playing");
    canvas.current?.focus();
  }
  function select(index: number) {
    if (wingBusy.current) return;
    if (index === STAGE7_INDEX && !userRef.current) {
      // 未登録ユーザーには登録案内を表示（選択中のステージは変えない）
      if (statusRef.current === "playing") changeStatus("paused");
      setStage7Error("");
      setStage7Prompt(true);
      return;
    }
    if (attempt.current) setRankingMessage("コース変更で通常プレイに切り替わりました。");
    attempt.current = null;
    levelRef.current = index;
    activeLevelRef.current = levels[index]!;
    isCommandWorldRef.current = false;
    setIsCommandWorld(false);
    setSelected(index);
    game.current = createGame();
    runFramesRef.current = [];
    runPhysicsRef.current = null;
    zoom.current = 1;
    setStats({ time: 0, deaths: 0, progress: 0, checkpoint: 0, cooldown: 0, diamonds: 0 });
    resetStage7Run();
    changeStatus("ready");
  }
  async function activateWing() {
    if (!userRef.current || wingBusy.current || attempt.current || statusRef.current !== "playing") return;
    if (!wingRequest.current && !canUseWing(true, false, wingCountRef.current, game.current.flight)) return;
    const currentGame = game.current, currentUser = userRef.current.id;
    wingBusy.current = true;
    changeStatus("paused");
    wingRequest.current ??= crypto.randomUUID();
    try {
      await wingMutation.mutateAsync({ data: { requestId: wingRequest.current } });
      wingRequest.current = null;
      if (game.current === currentGame && userRef.current?.id === currentUser && !attempt.current) {
        currentGame.flight = 4; setFlight(4); changeStatus("playing");
        if (levelRef.current === STAGE7_INDEX) stage7WingPending.current = true;
        setItemMessage("スカイウィング発動！ 4秒間飛行します。"); tone(990);
      }
    } catch { setItemMessage("アイテムを確認できませんでした。再開してもう一度使うと、同じ使用を再確認できます。"); }
    finally { wingBusy.current = false; void queryClient.invalidateQueries({ queryKey: ["player", currentUser] }); }
  }
  const activateRef = useRef(activateWing); activateRef.current = activateWing;
  async function challenge() {
    if (wingBusy.current) return;
    if (!user || beginMutation.isPending || finishMutation.isPending) return;
    setRankingMessage("");
    try {
      const run = await beginMutation.mutateAsync({ data: { stage: rankingStage } });
      select(rankingStage);
      attempt.current = { id: run.id, frames: [], userId: user.id };
      setHelp(null);
      changeStatus("playing");
      canvas.current?.focus();
      frame.current?.scrollIntoView({ block: "center" });
      setRankingMessage("ランキング挑戦中 · ゴールで自動登録");
    } catch {
      setRankingMessage(
        "挑戦を開始できませんでした。ニックネームとログイン状態を確認して再度お試しください。",
      );
    }
  }
  function pause() {
    if (statusRef.current === "playing") { reportMissionActivity(); changeStatus("paused"); }
    else if (statusRef.current === "paused") start();
  }
  useEffect(() => {
    setMounted(true);
    const el = canvas.current;
    if (!el) return;
    let raf = 0,
      last = 0,
      accumulator = 0,
      lastUI = 0;
    const ctx = el.getContext("2d");
    let viewW = 0;
    let viewH = 0;
    let viewDpr = 1;
    const syncCanvasSize = () => {
      const rect = el.getBoundingClientRect();
      viewW = rect.width;
      viewH = rect.height;
      viewDpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.round(viewW * viewDpr);
      const ph = Math.round(viewH * viewDpr);
      if (el.width !== pw || el.height !== ph) {
        el.width = pw;
        el.height = ph;
      }
    };
    syncCanvasSize();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(syncCanvasSize) : null;
    ro?.observe(el);
    const draw = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      const s = game.current,
        l = activeLevelRef.current;
      if (isSurvivalRef.current && survivalRef.current) {
        const sv = survivalRef.current;
        if (statusRef.current === "playing") {
          stepSurvival(sv, input.current, dt);
          input.current.jump = false;
          input.current.dash = false;
        }
        if (ctx && viewW > 0 && viewH > 0) {
          ctx.setTransform(viewDpr, 0, 0, viewDpr, 0, 0);
          drawSurvivalWorld(ctx, viewW, viewH, sv);
          if (sv.selectedSlot !== lastSurvivalSelRef.current) {
            lastSurvivalSelRef.current = sv.selectedSlot;
            setSurvivalSelected(sv.selectedSlot);
          }
          if (sv.hunger !== lastSurvivalHungerRef.current) {
            lastSurvivalHungerRef.current = sv.hunger;
            setSurvivalHunger(sv.hunger);
          }
          if (sv.health !== lastSurvivalHealthRef.current || sv.deaths !== lastSurvivalDeathsRef.current) {
            if (sv.deaths !== lastSurvivalDeathsRef.current) {
              lastSurvivalDeathsRef.current = sv.deaths;
              tone(150, 0, 0.3, "sawtooth", 60);
            } else if (sv.health < lastSurvivalHealthRef.current) {
              tone(190, 0, 0.16, "sawtooth", 90);
            }
            lastSurvivalHealthRef.current = sv.health;
            setSurvivalHealth(sv.health);
          }
          if (sv.inventoryVersion !== lastSurvivalInvVerRef.current) {
            lastSurvivalInvVerRef.current = sv.inventoryVersion;
            setSurvivalSlots(sv.inventory.map((it) => (it ? { ...it } : null)));
            setSurvivalCraft(sv.craftGrid.map((it) => (it ? { ...it } : null)));
          }
        }
        raf = requestAnimationFrame(draw);
        return;
      }
      if (statusRef.current === "playing") {
        accumulator += dt;
        while (accumulator >= 1 / 120) {
          const deaths = s.deaths;
          const checkpoint = s.checkpoint;
          const grounded = s.grounded;
          const wallKicks = s.wallKicks;
          const padsUsed = s.padBoosts;
          const diamondsBefore = s.diamonds.length;
          const ringsBefore = s.ringsUsed; const orbsBefore = s.orbsUsed;
          const turrets = (l.walls ?? []).map((w, i) => (w.turret ? turretPhase(s, i) : ""));
          const timers = l.platforms.map((p, i) => (p.timer ? timerPhase(s, i) : ""));
          const frameInput = encodeInput(input.current);
          if (!isCommandWorldRef.current && runFramesRef.current.length < MAX_TICKS) runFramesRef.current.push(frameInput);
          if (attempt.current) {
            if (attempt.current.frames.length >= MAX_TICKS) {
              attempt.current = null;
              setRankingMessage("10分を超えたため通常プレイに切り替わりました。");
            } else attempt.current.frames.push(frameInput);
          }
          if (levelRef.current === STAGE7_INDEX && stage7Frames.current && stage7Frames.current.length < STAGE7_MAX_TICKS) {
            stage7Frames.current.push(stage7WingPending.current ? frameInput | 16 : frameInput);
            stage7WingPending.current = false;
          }
          const activeSkin = levelRef.current === STAGE7_INDEX && !attempt.current ? stage7Character.current : skinRef.current;
          const activeSpeed = (isCommandWorldRef.current && customSpeedRef.current !== null)
            ? customSpeedRef.current
            : characterMoveSpeed(activeSkin, Boolean(attempt.current));
          const isRanked = Boolean(attempt.current);
          const activeJumpVy = characterJumpVy(activeSkin, isRanked);
          const activeGravity = characterGravity(activeSkin, isRanked);
          if (!runPhysicsRef.current) runPhysicsRef.current = { runSpeed: activeSpeed, jumpVy: activeJumpVy, gravity: activeGravity };
          step(s, input.current, l, 1 / 120, activeSpeed, activeJumpVy, activeGravity);
          input.current.jump = false;
          input.current.dash = false;
          if (s.ringsUsed > ringsBefore) { tone(780, 0, 0.08); tone(1280, 0.04, 0.14); }
          if (s.orbsUsed > orbsBefore) { tone(660, 0, 0.07); tone(990, 0.03, 0.11); }
          if (s.diamonds.length > diamondsBefore) {
            tone(1180, 0, 0.07);
            tone(1570, 0.045, 0.12);
            if (s.diamonds.length === (l.diamonds?.length ?? 0)) {
              tone(1320, 0.14, 0.18);
              tone(1760, 0.24, 0.3);
            }
          }
          if (s.padBoosts > padsUsed) {
            tone(620, 0, 0.08);
            tone(930, 0.05, 0.16);
          }
          for (let i = 0; i < turrets.length; i++) {
            const before = turrets[i];
            if (!before) continue;
            const after = turretPhase(s, i);
            if (after === before) continue;
            if (after === "warn") tone(1320, 0, 0.05);
            else if (after === "fire") tone(300, 0, 0.1);
          }
          for (let i = 0; i < timers.length; i++) {
            const before = timers[i];
            if (!before) continue;
            const after = timerPhase(s, i);
            if (after === before) continue;
            if (after === "counting") tone(980, 0, 0.06);
            else if (after === "gone") tone(300, 0, 0.16);
            else tone(720, 0, 0.1);
          }
          accumulator -= 1 / 120;
          if (s.deaths > deaths) { tone(260, 0, 0.22, "sawtooth", 70); tone(180, 0.08, 0.26, "square", 55); }
          else if (s.checkpoint !== checkpoint) { reportMissionActivity(); tone(660); tone(990, 0.12); }
          else if (s.wallKicks > wallKicks) { tone(420, 0, 0.07, "square", 920); tone(760, 0.04, 0.09, "triangle", 1180); }
          else if (!grounded && s.grounded) tone(210, 0, 0.06, "triangle", 110);
          if (s.won) break;
        }
        if (s.won && isCommandWorldRef.current) {
          attempt.current = null;
          setStats({ time: s.time, deaths: s.deaths, progress: 100, checkpoint: s.checkpoint, cooldown: s.cooldown, diamonds: 0 });
          changeStatus("won");
          tone(880);
        } else if (s.won) {
          if (runFramesRef.current.length > 0) {
            const phys = runPhysicsRef.current;
            const saved = saveSelfGhost({ stage: levelRef.current, label: "自分", kind: "self", timeMs: Math.round(s.time * 1000), frames: encodeGhostFrames(runFramesRef.current), ...(phys ? { runSpeed: phys.runSpeed, jumpVy: phys.jumpVy, gravity: phys.gravity } : {}) });
            if (saved) refreshSelfGhost(levelRef.current);
          }
          const recorded = attempt.current;
          reportMissionActivity(levelRef.current, recorded && levelRef.current === 0 ? Math.round(s.time * 1000) : undefined, true);
          attempt.current = null;
          if (recorded) {
            setRankingMessage("ゴール！ 記録を検証・保存しています…");
            submitRef.current({ data: { runId: recorded.id, frames: recorded.frames } });
          }
          if (userRef.current && !recorded) saveRef.current({ data: { stage: levelRef.current, timeMs: Math.round(s.time * 1000) } });
          setStats({
            time: s.time,
            deaths: s.deaths,
            progress: 100,
            checkpoint: s.checkpoint,
            cooldown: s.cooldown,
            diamonds: s.diamonds.length,
          });
          changeStatus("won");
          setCompleted((prev) => ({
            ...prev,
            [levelRef.current]: Math.min(prev[levelRef.current] ?? Infinity, s.time),
          }));
          if (levelRef.current === STAGE7_INDEX) {
            const frames = stage7Frames.current ?? recorded?.frames ?? [];
            if (frames.length > 0) {
              submitStage7({
                frames,
                character: recorded ? "default" : stage7Character.current,
                ranked: Boolean(recorded),
              });
            }
          }
          tone(880);
          tone(1100, 0.15);
          tone(1320, 0.3, 0.35);
        }
      } else accumulator = 0;
      if (ctx && viewW > 0 && viewH > 0) {
        ctx.setTransform(viewDpr, 0, 0, viewDpr, 0, 0);
        const ghosts: GhostDrawItem[] = [];
        if (!isCommandWorldRef.current) {
          if (showSelfGhostRef.current && selfGhostPathRef.current.length > 0) {
            const p = sampleGhostPoint(selfGhostPathRef.current, s.time);
            if (p) ghosts.push({ label: "自分", kind: "self", point: p });
          }
          if (showWorldGhostRef.current && liveRemoteRef.current) ghosts.push({ label: liveRemoteRef.current.label, kind: "world", point: liveRemoteRef.current.point });
          if (showWorldGhostRef.current && worldGhostRef.current && worldGhostRef.current.stage === levelRef.current) {
            const p = sampleGhostPoint(worldGhostRef.current.path, s.time);
            if (p) ghosts.push({ label: worldGhostRef.current.label, kind: "world", point: p });
          }
        }
        renderGame(ctx, s, l, viewW, viewH, zoom.current, anchor.current, skinRef.current, ghosts);
        if (liveChannelRef.current && statusRef.current === "playing" && performance.now() - lastLiveSendRef.current > 80) { lastLiveSendRef.current = performance.now(); void liveChannelRef.current.send({ type: "broadcast", event: "pos", payload: { userId: userRef.current?.id ?? "guest", label: "友達", x: s.x, y: s.y, facing: s.facing, dash: s.dash, grounded: s.grounded } }); }
        if (isCommandWorldRef.current && isBuildingRef.current && showGridRef.current) {
          ctx.save(); ctx.scale(viewW / 1100, viewH / 560);
          const camera = Math.max(0, Math.min(l.length - 900, s.x - 260));
          drawBuildGrid(ctx, camera); ctx.restore();
        }
      }
      if (now - lastUI > 80) {
        lastUI = now;
        setFlight(s.flight);
        setDragonCooldown(s.dragonCooldown);
        setStats({
          time: s.time,
          deaths: s.deaths,
          progress: Math.min(100, Math.max(0, Math.round(((s.x - 90) / (l.length - 130)) * 100))),
          checkpoint: s.checkpoint,
          cooldown: s.cooldown,
          diamonds: s.diamonds.length,
        });
        if (isCommandWorldRef.current) setCoords(commandWorldCoords(s));
      }
      raf = requestAnimationFrame(draw);
    };
    const down = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLButtonElement && (e.code === "Space" || e.code === "Enter"))
        return;
      if (helpOpen.current) return;
      if (e.code === "Escape") {
        pause();
        return;
      }
      if (statusRef.current !== "playing") return;
      if (
        [
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "Space",
          "KeyA",
          "KeyD",
          "KeyW",
          "ShiftLeft",
          "ShiftRight",
          "KeyR",
        ].includes(e.code)
      )
        e.preventDefault();
      if (e.code === "ArrowLeft" || e.code === "KeyA") input.current.left = true;
      if (e.code === "ArrowRight" || e.code === "KeyD") input.current.right = true;
      if (!e.repeat && (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW")) {
        input.current.jump = true;
        input.current.jumpHeld = true;
        jumpsCountRef.current += 1;
        tone(520);
      }
      if (!e.repeat && (e.code === "ShiftLeft" || e.code === "ShiftRight")) {
        input.current.dash = true;
        dashesCountRef.current += 1;
        tone(320);
      }
      if (e.code === "KeyR" && !e.repeat) retry();
      if (e.code === "KeyF" && !e.repeat) { e.preventDefault(); void activateRef.current(); }
      if (e.code === "KeyG" && !e.repeat) { e.preventDefault(); triggerDragonRef.current(); }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft" || e.code === "KeyA") input.current.left = false;
      if (e.code === "ArrowRight" || e.code === "KeyD") input.current.right = false;
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") input.current.jumpHeld = false;
    };
    const blur = () => {
      if (statusRef.current === "playing") { reportMissionActivity(); changeStatus("paused"); }
    };
    const visibility = () => {
      if (document.hidden) blur();
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
      const rect = el.getBoundingClientRect();
      anchor.current = {
        x: ((e.clientX - rect.left) / rect.width) * 1100,
        y: ((e.clientY - rect.top) / rect.height) * 560,
      };
      zoom.current = Math.max(0.8, Math.min(1.5, zoom.current * Math.exp(-dy * 0.0015)));
    };
    const pointers = new Map<number, { x: number; y: number }>();
    let distance = 0;
    const pointerDown = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      el.setPointerCapture(e.pointerId);
      if (pointers.size === 2) {
        const p = [...pointers.values()];
        distance = Math.hypot(p[0]!.x - p[1]!.x, p[0]!.y - p[1]!.y);
      }
    };
    const pointerMove = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const p = [...pointers.values()],
          next = Math.hypot(p[0]!.x - p[1]!.x, p[0]!.y - p[1]!.y);
        if (distance > 0) {
          zoom.current = Math.max(0.8, Math.min(1.5, (zoom.current * next) / distance));
          const rect = el.getBoundingClientRect();
          anchor.current = {
            x: (((p[0]!.x + p[1]!.x) / 2 - rect.left) / rect.width) * 1100,
            y: (((p[0]!.y + p[1]!.y) / 2 - rect.top) / rect.height) * 560,
          };
        }
        distance = next;
      }
    };
    const pointerUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      distance = 0;
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", visibility);
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("pointerdown", pointerDown);
    el.addEventListener("pointermove", pointerMove);
    el.addEventListener("pointerup", pointerUp);
    el.addEventListener("pointercancel", pointerUp);
    raf = requestAnimationFrame(draw);
    return () => {
      ro?.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", visibility);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("pointerdown", pointerDown);
      el.removeEventListener("pointermove", pointerMove);
      el.removeEventListener("pointerup", pointerUp);
      el.removeEventListener("pointercancel", pointerUp);
      void audio.current?.close();
      audio.current = null;
      sfxGain.current = null;
    };
  }, []);
  const isXmas = isSantaEventActive();
  const isNewYear = !isXmas;
  const touch = (key: keyof Input, value: boolean) => {
    if (key === "left") {
      input.current.left = value;
      if (value) input.current.right = false;
    } else if (key === "right") {
      input.current.right = value;
      if (value) input.current.left = false;
    } else {
      input.current[key] = value;
      if (key === "jump") input.current.jumpHeld = value;
    }
    if (value && key === "jump") jumpsCountRef.current += 1;
    if (value && key === "dash") dashesCountRef.current += 1;
    if (value && (key === "jump" || key === "dash")) tone(key === "jump" ? 520 : 320);
  };
  return (
    <div className={`app-shell ${isXmas ? "xmas-theme" : isNewYear ? "newyear-theme" : ""}`}>
      {isXmas && <div className="xmas-snow-layer" aria-hidden="true" />}
      <header className="site-header">
        <a href="#" className="brand" aria-label="NIGHT HOP ホーム">
          <span className="brand-mark">
            <ArrowUpRight size={24} />
          </span>
          NIGHT<span className="brand-light">HOP</span>
          <span className="brand-dot">.</span>
        </a>
        <nav aria-label="メイン">
          <button
            className={!help ? "nav-active" : ""}
            aria-current={!help ? "page" : undefined}
            onClick={() => {
              setHelp(null);
              frame.current?.scrollIntoView({ block: "center" });
            }}
          >
            プレイ
          </button>
          <button
            className={help === "ranking" ? "nav-active" : ""}
            aria-haspopup="dialog"
            onClick={() => {
              if (statusRef.current === "playing") changeStatus("paused");
              setHelp("ranking");
            }}
          >
            ランキング
          </button>
          <button
            className={help === "help" ? "nav-active" : ""}
            aria-haspopup="dialog"
            onClick={() => {
              if (statusRef.current === "playing") changeStatus("paused");
              setHelp("help");
            }}
          >
            遊び方
          </button>
          <button
            className={help === "zukan" ? "nav-active" : ""}
            aria-haspopup="dialog"
            onClick={() => {
              if (statusRef.current === "playing") changeStatus("paused");
              setHelp("zukan");
            }}
          >
            📚 ずかん
          </button>
          <button
            className="icon-button nav-sound"
            aria-pressed={sound}
            aria-label={sound ? "効果音をオフ" : "効果音をオン"}
            title={sound ? "効果音をオフ" : "効果音をオン"}
            onClick={() => {
              soundRef.current = !sound;
              setSound(!sound);
              tone(660);
            }}
          >
            {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button
            className={`nav-hints ${help === "hints" ? "nav-active" : ""}`}
            aria-haspopup="dialog"
            onClick={() => {
              if (statusRef.current === "playing") changeStatus("paused");
              setHelp("hints");
            }}
          >
            🔈 ヒント
          </button>
          <button
            className={`nav-command ${help === "command" ? "nav-active" : ""}`}
            aria-haspopup="dialog"
            onClick={() => {
              if (statusRef.current === "playing") changeStatus("paused");
              setCommandMsg(null);
              setHelp("command");
            }}
          >
            💻 コマンド
          </button>
          {isXmas && (
            <button
              className="xmas-gacha-badge"
              onClick={() => {
                if (statusRef.current === "playing") changeStatus("paused");
                setHelp("rewards");
              }}
              title="クリスマス限定ガチャを見る"
            >
              🎄 限定ガチャ
            </button>
          )}
        </nav>
      </header>
      <main>
        <div className="bgm-bar" role="group" aria-label="サウンド設定">
          <span className="bgm-label">
            <Music size={15} aria-hidden="true" />
            <span>
              BGM<small>オリジナル・クリスマス・ミックス</small>
            </span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={bgmOn}
            aria-label={bgmOn ? "BGMをオフにする" : "BGMをオンにする"}
            className="bgm-toggle"
            onClick={toggleBgm}
          >
            {bgmOn ? "ON" : "OFF"}
          </button>
          <label className="bgm-slider">
            <span>BGM音量</span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(bgmVolume * 100)}
              aria-label="BGMの音量"
              onChange={(event) => changeBgmVolume(Number(event.target.value) / 100)}
            />
            <output>{Math.round(bgmVolume * 100)}%</output>
          </label>
          <label className="bgm-slider">
            <span>効果音</span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(sfxVolume * 100)}
              aria-label="効果音の音量"
              onChange={(event) => changeSfxVolume(Number(event.target.value) / 100)}
            />
            <output>{Math.round(sfxVolume * 100)}%</output>
          </label>
        </div>
        <div className="ranking-notice" aria-live="polite">
          <span>
            {rankingMessage ||
              (user
                ? "ランキングからニックネームを登録して、タイムアタックに挑戦できます。"
                : registrationNotice)}
          </span>
          <button
            onClick={() => {
              if (statusRef.current === "playing") changeStatus("paused");
              setHelp("ranking");
            }}
          >
            ランキングを見る
          </button>
        </div>
        <div className="rewards-bar">
          <span>{user ? `通算 ${player?.wallet?.login_days ?? 0}日 · ${player?.wallet?.coins ?? 0} コイン` : "毎日ログインで3コイン · 10日ごとに6コイン"}</span>
          <button onClick={() => { if (statusRef.current === "playing") changeStatus("paused"); setHelp("rewards"); }}><Gift size={17} /> ボーナス・ガチャ</button>
        </div>
        {bonus && <p className="bonus-banner" role="status">ログインボーナス！ 通算{bonus.days}日目 · {bonus.reward}コインを受け取りました。</p>}
        <section className="intro">
          <div>
            <div className="eyebrow">
              <span /> 2D PARKOUR / BROWSER GAME
            </div>
            <h1>
              夜を駆ける。<span>自分を超える。</span>
            </h1>
            <p>跳んで、走って、もう一度。あなたのリズムで、街の向こうへ。</p>
          </div>
          <div className="intro-stamp">
            <span>NO DOWNLOAD.</span>
            <span>JUST JUMP.</span>
            <ArrowUpRight size={34} />
          </div>
        </section>
        <section className="play-layout" aria-label="ゲームエリア">
          <div className="game-column">
            <div className="game-toolbar">
              <div>
                <span className="live-dot" /> {isCommandWorld ? "COMMAND WORLD" : `STAGE ${String(selected + 1).padStart(2, "0")}`}
                <span className="toolbar-divider" />
                {level.name}
              </div>
              <div>
                <button
                  aria-label={status === "paused" ? "再開" : "一時停止"}
                  className="icon-button"
                  disabled={status === "ready" || status === "won"}
                  onClick={pause}
                >
                  {status === "paused" ? <Play size={16} /> : <Pause size={16} />}
                </button>
                <button aria-label="最初からやり直す" className="icon-button" onClick={retry}>
                  <RotateCcw size={16} />
                </button>
                <button
                  aria-label="全画面表示"
                  className="icon-button"
                  onClick={() => {
                    if (document.fullscreenElement) void document.exitFullscreen();
                    else void frame.current?.requestFullscreen().catch(() => {});
                  }}
                >
                  <Maximize2 size={16} />
                </button>
              </div>
            </div>
            {isSurvival && (
              <div style={{ display: "flex", gap: "6px" }}>
                <button type="button" className="command-exit-btn" onClick={() => {
                  if (survivalRef.current) { const ok = saveSurvivalState(survivalRef.current); tone(ok ? 520 : 180, 0, 0.08); }
                }}>💾 保存</button>
                <button type="button" className="command-exit-btn" onClick={() => {
                  if (survivalRef.current) {
                    returnCraftGridToInventory(survivalRef.current);
                    returnFurnaceToInventory(survivalRef.current);
                    saveSurvivalState(survivalRef.current);
                  }
                  isSurvivalRef.current = false;
                  survivalRef.current = null;
                  setSurvivalInvOpen(false);
                  setSurvivalFurnaceOpen(false);
                  setOpenChestKey(null);
                  setIsSurvival(false);
                  changeStatus("ready");
                }}>サバイバルを終了</button>
              </div>
            )}
            
            {isCommandWorld && (
              <div className="command-world-controls">
                <div className="command-world-banner">
                  <div className="command-world-status">
                    <span className="command-world-tag">🌐 コマンドワールド</span>
                    <button className={`command-mode-toggle ${isBuilding ? "building" : "playing"}`} onClick={() => {
                      const next = !isBuilding; setIsBuilding(next); isBuildingRef.current = next;
                      if (next) changeStatus("ready"); else changeStatus("playing");
                    }}>{isBuilding ? "🔨 建築モード" : "▶ プレイテスト中"}</button>
                    {isBuilding && <button className={`grid-toggle-btn ${showGrid ? "active" : ""}`} onClick={() => {
                      const next = !showGrid; setShowGrid(next); showGridRef.current = next;
                    }}>▦ グリッド {showGrid ? "ON" : "OFF"}</button>}
                  </div>
                  <button className="command-world-exit-btn" onClick={() => {
                    isCommandWorldRef.current = false; activeLevelRef.current = levels[levelRef.current]!;
                    setIsCommandWorld(false); setIsBuilding(true); isBuildingRef.current = true;
                    game.current = createGame();
                    setStats({ time: 0, deaths: 0, progress: 0, checkpoint: 0, cooldown: 0, diamonds: 0 });
                    changeStatus("ready");
                  }}>通常ステージに戻る</button>
                </div>
                <form className="command-world-inline-form" onSubmit={(e) => {
                  e.preventDefault();
                  const res = executeCommand(commandInput);
                  setCommandMsg({ text: res.message, success: res.success });
                  if (res.action === "SET_SPEED" && res.speed !== undefined) {
                    setCustomSpeed(res.speed); customSpeedRef.current = res.speed;
                  }
                  if (res.action === "SET_GOAL" && res.goal !== undefined) {
                                      customWorldLevelRef.current.noGoal = !res.goal;
                                      activeLevelRef.current.noGoal = !res.goal;
                                    }
                  if (res.action === "TELEPORT" && res.x !== undefined) {
                    const g = game.current;
                    g.x = res.x; g.y = res.y ?? 300; g.vx = 0; g.vy = 0; g.dash = 0; g.trail = []; g.grounded = false;
                    const cp = farCheckpointIndex(activeLevelRef.current, res.x);
                    if (cp >= 0) g.checkpoint = cp;
                  }
                  if (res.action === "SUMMON_HOLLOW") {
                    const g = game.current;
                    const hx = g.x + g.facing * 200;
                    const hy = Math.max(80, g.y - 60);
                    const def = { x: hx, y: hy, range: 380, minX: Math.max(0, hx - 360), maxX: hx + 360 };
                    const lvl = activeLevelRef.current;
                    (lvl.hollows ??= []).push(def);
                    customWorldLevelRef.current.hollows = lvl.hollows;
                    g.hollows.push({
                      x: hx, y: hy, homeX: hx, homeY: hy,
                      facing: -g.facing, chasing: false,
                      stealth: false, stealthTimer: 0,
                      stealthCooldown: HOLLOW_STEALTH_COOLDOWN,
                    });
                  }
                  if (res.action === "CLEAR_HOLLOW") {
                    activeLevelRef.current.hollows = [];
                    customWorldLevelRef.current.hollows = [];
                    game.current.hollows = [];
                  }
                  if (res.action === "ENTER_SURVIVAL") {
                    isCommandWorldRef.current = false;
                    setIsCommandWorld(false);
                    survivalRef.current = res.seed !== undefined ? createSurvivalState(res.seed) : (loadSurvivalState() ?? createSurvivalState());
                    syncSurvivalUI();
                    isSurvivalRef.current = true;
                    setIsSurvival(true);
                    attempt.current = null;
                    changeStatus("playing");
                    window.setTimeout(() => setHelp(null), 500);
                  }
                  if (res.action === "ENTER_WORLD") setCommandMsg({ text: "すでにコマンドワールド内です。", success: true });
                }}>
                  <span className="inline-prompt">&gt;</span>
                  <input type="text" className="command-inline-input" placeholder="コマンド入力 (例: remove goal / give @s speed-up 500)" value={commandInput} onChange={(e) => setCommandInput(e.target.value)} />
                  <button type="submit" className="command-inline-btn">実行</button>
                  {customSpeed !== null && <button type="button" className="command-inline-reset" onClick={() => {
                    setCustomSpeed(null); customSpeedRef.current = null;
                    setCommandMsg({ text: "速度を通常(265)にリセットしました", success: true });
                  }}>リセット(265)</button>}
                </form>
                {commandMsg && <div className={`command-result ${commandMsg.success ? "success" : "error"}`}>{commandMsg.text}</div>}
                {isBuilding && <div className="build-palette">
                  <span className="palette-label">配置ツール:</span>
                  <button className={`palette-btn ${buildTool === "platform" ? "selected" : ""}`} onClick={() => { setBuildTool("platform"); buildToolRef.current = "platform"; }}>🟩 足場</button>
                  <button className={`palette-btn ${buildTool === "wall" ? "selected" : ""}`} onClick={() => { setBuildTool("wall"); buildToolRef.current = "wall"; }}>🟨 壁キック壁</button>
                  <button className={`palette-btn ${buildTool === "spikes" ? "selected" : ""}`} onClick={() => { setBuildTool("spikes"); buildToolRef.current = "spikes"; }}>🔺 トゲ</button>
                  <button className={`palette-btn ${buildTool === "jumpPad" ? "selected" : ""}`} onClick={() => { setBuildTool("jumpPad"); buildToolRef.current = "jumpPad"; }}>🟣 ジャンプ台</button>
                  <button className={`palette-btn erase ${buildTool === "erase" ? "selected" : ""}`} onClick={() => { setBuildTool("erase"); buildToolRef.current = "erase"; }}>🗑️ 削除</button>
                  <span className="build-hint-text">👆 画面をタップして設置</span>
                </div>}
              </div>
            )}
            {!isCommandWorld && !isSurvival && selected <= 6 && <div className="ghost-toggles"><button type="button" className="ghost-toggle is-world is-on" onClick={() => void raceRandomWorldGhost()}>世界のゴーストと対戦</button></div>}
            {(hasSelfGhost || worldGhostLabel) && (
              <div className="ghost-toggles">
                {hasSelfGhost && <button type="button" className={`ghost-toggle ${showSelfGhost ? "is-on" : ""}`} onClick={() => setShowSelfGhost((v) => !v)}>自分ゴースト {showSelfGhost ? "ON" : "OFF"}</button>}
                {worldGhostLabel && <button type="button" className={`ghost-toggle is-world ${showWorldGhost ? "is-on" : ""}`} onClick={() => setShowWorldGhost((v) => !v)}>{worldGhostLabel} {showWorldGhost ? "ON" : "OFF"}</button>}
              </div>
            )}
            <div className="game-frame" ref={frame}>
              <div className="screen-overlay-controls" aria-label="画面内タッチ操作">
                <div className="overlay-stick-area">
                  <Joystick
                    key={`overlay-${controlReset}`}
                    disabled={status !== "playing"}
                    onMove={(left, right) => {
                      input.current.left = left;
                      input.current.right = right;
                    }}
                  />
                </div>
                <div className="overlay-action-buttons">
                  <button
                    type="button"
                    className="overlay-btn btn-dash"
                    aria-label="ダッシュ"
                    disabled={status !== "playing"}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      touch("dash", true);
                    }}
                    onPointerUp={() => touch("dash", false)}
                    onPointerCancel={() => touch("dash", false)}
                    onPointerLeave={() => touch("dash", false)}
                    onLostPointerCapture={() => touch("dash", false)}
                    onContextMenu={(e) => e.preventDefault()}
                  >
                    <Zap size={22} />
                    <span>DASH</span>
                  </button>
                  <button
                    type="button"
                    className="overlay-btn btn-jump"
                    aria-label="ジャンプ"
                    disabled={status !== "playing"}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      touch("jump", true);
                    }}
                    onPointerUp={() => touch("jump", false)}
                    onPointerCancel={() => touch("jump", false)}
                    onPointerLeave={() => touch("jump", false)}
                    onLostPointerCapture={() => touch("jump", false)}
                    onContextMenu={(e) => e.preventDefault()}
                  >
                    <ArrowUpRight size={28} />
                    <span>JUMP</span>
                  </button>
                </div>
              </div>
              <canvas
                onPointerDown={(e) => {
                  if (!isSurvivalRef.current || !survivalRef.current || (survivalInvOpen || survivalFurnaceOpen)) return;
                  e.preventDefault();
                  const rect = e.currentTarget.getBoundingClientRect();
                  const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
                  const mode = e.button === 2 ? "place" : survivalTool;
                  const chestKey = chestKeyAtScreen(survivalRef.current, sx, sy);
                  if (chestKey && mode === "place") { setOpenChestKey(chestKey); tone(390, 0, 0.06); return; }
                  if (mode === "place" && isCraftingTableAtScreen(survivalRef.current, sx, sy)) {
                    tone(440, 0, 0.06);
                    openSurvivalCraft(3);
                    return;
                  }
                  if (mode === "place" && isFurnaceAtScreen(survivalRef.current, sx, sy)) {
                    tone(390, 0, 0.06);
                    openSurvivalFurnace();
                    return;
                  }
                  if (interactSurvivalAtScreen(survivalRef.current, sx, sy, mode)) {
                    tone(mode === "mine" ? 210 : 340, 0, 0.06);
                    setSurvivalSlots(survivalRef.current.inventory.map((it) => (it ? { ...it } : null)));
                  }
                }}
                onContextMenu={(e) => { if (isSurvivalRef.current) e.preventDefault(); }}
                onClick={handleCanvasClick}
                ref={canvas}
                tabIndex={0}
                aria-label="パルクールゲーム。矢印キーで移動、スペースで二段ジャンプ、Shiftでダッシュ。"
                data-testid="game-canvas"
              />
              <div className="canvas-hud" style={{ display: isSurvival ? "none" : undefined }}>
                <span>
                  <span className="player-dot" /> YOU
                </span>
                <span>
                  CHECKPOINT{" "}
                  {stats.checkpoint === 0
                    ? "—"
                    : levels[selected]!.platforms.filter(
                        (p, i) => p.checkpoint && i <= stats.checkpoint,
                      ).length}
                </span>

              </div>
              {isSurvival && (
              <div className="survival-hud">
                <div className="survival-mode-toggle">
                  <button type="button" className={survivalTool === "mine" ? "active" : ""} onClick={() => setSurvivalTool("mine")}>⛏️ 掘る</button>
                  <button type="button" className={survivalTool === "place" ? "active" : ""} onClick={() => setSurvivalTool("place")}>🧱 置く</button>
                  {FOOD[survivalSlots[survivalSelected]?.type ?? ""] && (
                    <button type="button" onClick={() => { if (survivalRef.current) eatSelected(survivalRef.current); }}>🍞 食べる</button>
                  )}
                </div>
                <div className="survival-vitals">
                <SurvivalHealth health={survivalHealth} hunger={survivalHunger} />
                <div className="survival-hotbar" role="toolbar" aria-label="持ち物スロット">
                  {Array.from({ length: HOTBAR_SIZE }).map((_, idx) => {
                    const slot = survivalSlots[idx] ?? null;
                    const label = slot ? BLOCK_LABELS[slot.type] : "空";
                    return <button key={idx} type="button" className={`survival-slot ${survivalSelected === idx ? "selected" : ""}`} title={label} aria-label={label} onClick={() => { if (survivalRef.current) survivalRef.current.selectedSlot = idx; setSurvivalSelected(idx); }}>
                      {slot && <><span className="survival-swatch" style={swatchStyle(slot.type)} /><span className="survival-count">{slot.count}</span></>}
                    </button>;
                  })}
                  <button type="button" className="survival-slot survival-inv-btn" aria-label="インベントリ" title="インベントリ" onClick={() => (survivalInvOpen ? closeSurvivalInv() : openSurvivalCraft(2))}>・・・</button>
                </div>
                </div>
                {!survivalInvOpen && survivalSlots[survivalSelected] && (
                  <div className="survival-item-name" role="status" aria-live="polite">
                    {BLOCK_LABELS[survivalSlots[survivalSelected]!.type]}
                  </div>
                )}
                {openChestKey && survivalRef.current && (
                  <div className="survival-inventory" role="dialog" aria-label="チェスト">
                    <div className="survival-inv-head"><span>チェスト（クリックで取り出し／持ち物をクリックで1個預ける）</span><button type="button" onClick={() => setOpenChestKey(null)}>閉じる</button></div>
                    <div className="survival-inv-grid" style={{ gridTemplateColumns: "repeat(9, minmax(0, 1fr))" }}>
                      {getChestSlots(survivalRef.current, openChestKey).map((slot, i) => <button key={i} type="button" className="survival-slot" title={slot ? BLOCK_LABELS[slot.type] : "空"} onClick={() => { const sv = survivalRef.current; if (sv && takeChestSlot(sv, openChestKey, i)) { tone(280, 0, 0.04); syncSurvivalUI(); saveSurvivalState(sv); } }}>
                        {slot && <><span className="survival-swatch" style={swatchStyle(slot.type)} /><span className="survival-count">{slot.count}</span></>}
                      </button>)}
                    </div>
                    <div className="survival-inv-selected">持ち物（タップでチェストへ1個預ける）</div>
                    <div className="survival-inv-grid">
                      {survivalSlots.map((slot, idx) => <button key={idx} type="button" className="survival-slot" title={slot ? BLOCK_LABELS[slot.type] : "空"} onClick={() => { const sv = survivalRef.current; if (sv && putInvToChest(sv, idx, openChestKey)) { tone(360, 0, 0.04); syncSurvivalUI(); saveSurvivalState(sv); } }}>
                        {slot && <><span className="survival-swatch" style={swatchStyle(slot.type)} /><span className="survival-count">{slot.count}</span></>}
                      </button>)}
                    </div>
                  </div>
                )}
                {survivalFurnaceOpen && (
                  <div className="survival-inventory" role="dialog" aria-label="かまど">
                    <div className="survival-inv-head">
                      <span>かまど（残り燃料 {furnaceUI.fuelLeft}）</span>
                      <button type="button" onClick={closeSurvivalFurnace}>閉じる</button>
                    </div>
                    <div className="survival-craft-area" aria-label="精錬スロット">
                      <button type="button" className="survival-slot" title={furnaceUI.input ? BLOCK_LABELS[furnaceUI.input.type] : "原石（鉄・金）を入れる"} onClick={() => {
                        const sv = survivalRef.current; if (!sv) return;
                        if (survivalHeldInv !== null && putInvToFurnace(sv, survivalHeldInv, "input")) { tone(360, 0, 0.04); syncSurvivalUI(); if (!sv.inventory[survivalHeldInv]) setSurvivalHeldInv(null); }
                        else if (takeFurnaceSlot(sv, "input")) { tone(280, 0, 0.04); syncSurvivalUI(); }
                      }}>
                        {furnaceUI.input ? <><span className="survival-swatch" style={swatchStyle(furnaceUI.input.type)} /><span className="survival-count">{furnaceUI.input.count}</span></> : <span className="survival-slot-hint">原石</span>}
                      </button>
                      <button type="button" className="survival-slot" title={furnaceUI.fuel ? BLOCK_LABELS[furnaceUI.fuel.type] : "燃料（石炭・原木・板材・棒）"} onClick={() => {
                        const sv = survivalRef.current; if (!sv) return;
                        if (survivalHeldInv !== null && putInvToFurnace(sv, survivalHeldInv, "fuel")) { tone(360, 0, 0.04); syncSurvivalUI(); if (!sv.inventory[survivalHeldInv]) setSurvivalHeldInv(null); }
                        else if (takeFurnaceSlot(sv, "fuel")) { tone(280, 0, 0.04); syncSurvivalUI(); }
                      }}>
                        {furnaceUI.fuel ? <><span className="survival-swatch" style={swatchStyle(furnaceUI.fuel.type)} /><span className="survival-count">{furnaceUI.fuel.count}</span></> : <span className="survival-slot-hint">燃料</span>}
                      </button>
                      <button type="button" className="survival-smelt-btn" onClick={() => { const sv = survivalRef.current; if (sv && smeltFurnace(sv)) { tone(520, 0, 0.08); syncSurvivalUI(); } }}>🔥 焼く</button>
                      <button type="button" className={`survival-slot survival-craft-result ${furnaceUI.output ? "ready" : ""}`} title={furnaceUI.output ? BLOCK_LABELS[furnaceUI.output.type] : "完成品"} onClick={() => { const sv = survivalRef.current; if (sv && takeFurnaceSlot(sv, "output")) { tone(560, 0, 0.08); syncSurvivalUI(); } }}>
                        {furnaceUI.output ? <><span className="survival-swatch" style={swatchStyle(furnaceUI.output.type)} /><span className="survival-count">{furnaceUI.output.count}</span></> : <span className="survival-slot-hint">完成</span>}
                      </button>
                    </div>
                    <div className="survival-inv-selected">{survivalHeldInv !== null && survivalSlots[survivalHeldInv] ? `${BLOCK_LABELS[survivalSlots[survivalHeldInv]!.type]} を選択中（原石／燃料をタップ）` : "持ち物から原石や燃料をタップして選択"}</div>
                    <div className="survival-inv-grid">
                      {survivalSlots.map((slot, idx) => <button key={idx} type="button" className={`survival-slot ${survivalSelected === idx ? "selected" : ""} ${survivalHeldInv === idx ? "held" : ""}`} title={slot ? BLOCK_LABELS[slot.type] : "空"} onClick={() => { if (survivalRef.current) survivalRef.current.selectedSlot = idx; setSurvivalSelected(idx); setSurvivalHeldInv((prev) => (prev === idx || !slot ? null : idx)); }}>
                        {slot && <><span className="survival-swatch" style={swatchStyle(slot.type)} /><span className="survival-count">{slot.count}</span></>}
                      </button>)}
                    </div>
                  </div>
                )}
                {survivalInvOpen && (() => {
                  const craftResult = getCraftResult(survivalCraft, survivalCraftMode);
                  const finishDrag = (e: React.PointerEvent) => {
                    const drag = craftDragRef.current;
                    craftDragRef.current = null;
                    setCraftDragGhost(null);
                    const sv = survivalRef.current;
                    if (!drag || !sv) return;
                    if (drag.moved) {
                      const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
                      const craftTarget = el?.closest("[data-craft-idx]") as HTMLElement | null;
                      const invTarget = el?.closest("[data-inv-idx]") as HTMLElement | null;
                      if (craftTarget) {
                        const toIdx = Number(craftTarget.dataset["craftIdx"]);
                        const ok = drag.kind === "inv" ? moveInvToCraft(sv, drag.idx, toIdx, 1) : swapCraftSlots(sv, drag.idx, toIdx);
                        if (ok) {
                          tone(360, 0, 0.04);
                          syncSurvivalUI();
                          if (drag.kind === "inv" && !sv.inventory[drag.idx]) setSurvivalHeldInv(null);
                        }
                      } else if (invTarget && drag.kind === "craft") {
                        if (moveCraftToInv(sv, drag.idx)) {
                          tone(280, 0, 0.04);
                          syncSurvivalUI();
                        }
                      }
                      return;
                    }
                    if (drag.kind === "inv") {
                      const tapped = sv.inventory[drag.idx];
                      if (tapped && isArmorItem(tapped.type)) {
                        if (equipFromInventory(sv, drag.idx)) {
                          tone(520, 0, 0.08);
                          syncSurvivalUI();
                          saveSurvivalState(sv);
                          setSurvivalHeldInv(null);
                        }
                        return;
                      }
                      sv.selectedSlot = drag.idx;
                      setSurvivalSelected(drag.idx);
                      setSurvivalHeldInv((prev) => (prev === drag.idx || !sv.inventory[drag.idx] ? null : drag.idx));
                    } else {
                      if (survivalHeldInv !== null && moveInvToCraft(sv, survivalHeldInv, drag.idx, 1)) {
                        tone(360, 0, 0.04);
                        syncSurvivalUI();
                        if (!sv.inventory[survivalHeldInv]) setSurvivalHeldInv(null);
                      } else if (moveCraftToInv(sv, drag.idx)) {
                        tone(280, 0, 0.04);
                        syncSurvivalUI();
                      }
                    }
                  };
                  return (
                    <div className="survival-inventory" role="dialog" aria-label="インベントリ"
                      onPointerMove={(e) => {
                        const drag = craftDragRef.current;
                        const sv = survivalRef.current;
                        if (!drag || !sv) return;
                        if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 6) drag.moved = true;
                        if (drag.moved) {
                          const src = drag.kind === "inv" ? sv.inventory[drag.idx] : sv.craftGrid[drag.idx];
                          if (src) setCraftDragGhost({ x: e.clientX, y: e.clientY, type: src.type });
                        }
                      }}
                      onPointerUp={finishDrag}
                      onPointerCancel={() => { craftDragRef.current = null; setCraftDragGhost(null); }}>
                      <div className="survival-inv-head"><span>{survivalCraftMode === 3 ? "作業台（3×3）" : "インベントリ・クラフト"}</span>
                        <span className="survival-inv-actions">
                          <button type="button" onClick={() => { closeSurvivalInv(); if (statusRef.current === "playing") changeStatus("paused"); setHelp("zukan"); }}>📚 ずかん</button>
                          {survivalCraftMode === 3 && <button type="button" onClick={() => setShowRecipes(true)}>📖 レシピ本</button>}
                          <button type="button" onClick={closeSurvivalInv}>閉じる</button>
                        </span></div>
                      {showRecipes && <RecipeBook onClose={() => setShowRecipes(false)} />}
                                            <div className="survival-equipment-panel" aria-label="装備中の防具">
                        <span className="survival-equipment-title">装備</span>
                        {(["head", "chest", "legs", "feet"] as const).map((part) => {
                          const label = { head: "頭", chest: "胴", legs: "脚", feet: "足" }[part];
                          const type = survivalEquipment[part];
                          return <button key={part} type="button" className="survival-slot survival-equipment-slot" title={type ? `${BLOCK_LABELS[type]}を外す` : `${label}（空）`} aria-label={type ? `${BLOCK_LABELS[type]}を外す` : `${label}装備なし`} disabled={!type}
                            onClick={() => { const sv = survivalRef.current; if (sv && unequip(sv, part)) { tone(280, 0, 0.04); syncSurvivalUI(); saveSurvivalState(sv); } }}>
                            {type ? <><span className="survival-swatch" style={swatchStyle(type)} /><span className="survival-equipment-label">{label}</span></> : <span className="survival-slot-hint">{label}</span>}
                          </button>;
                        })}
                        <span className="survival-armor-points">防御 {survivalArmorPoints}</span>
                      </div>
                      <div className="survival-craft-area" aria-label="2×2クラフト">
                        <div className={`survival-craft-grid ${survivalCraftMode === 3 ? "is-3x3" : ""}`}>
                          {survivalCraft.map((slot, idx) => {
                            const label = slot ? BLOCK_LABELS[slot.type] : "クラフト空きマス";
                            return <button key={idx} type="button" data-craft-idx={idx} className="survival-slot survival-craft-slot" title={label} aria-label={label}
                              onPointerDown={(e) => { e.preventDefault(); craftDragRef.current = { kind: "craft", idx, startX: e.clientX, startY: e.clientY, moved: false }; }}>
                              {slot && <><span className="survival-swatch" style={swatchStyle(slot.type)} /><span className="survival-count">{slot.count}</span></>}
                            </button>;
                          })}
                        </div>
                        <span className="survival-craft-arrow" aria-hidden="true">→</span>
                        <button type="button" className={`survival-slot survival-craft-result ${craftResult ? "ready" : ""}`} title={craftResult ? BLOCK_LABELS[craftResult.type] : "完成品なし"} aria-label={craftResult ? `${BLOCK_LABELS[craftResult.type]}を${craftResult.count}個作る` : "完成品なし"} disabled={!craftResult}
                          onClick={() => { const sv = survivalRef.current; if (sv && takeCraftResult(sv)) { tone(520, 0, 0.08); syncSurvivalUI(); } }}>
                          {craftResult && <><span className="survival-swatch" style={swatchStyle(craftResult.type)} /><span className="survival-count">{craftResult.count}</span></>}
                        </button>
                      </div>
                      <div className="survival-recipe-hint">
                        ダイヤのツルハシ＝ダイヤ×3（上段）＋棒×2（作業台3×3）／火打ち石＝鉄インゴット＋石炭鉱石／黒曜石で内側2×3以上の枠を作り、火打ち石で着火するとネザーへ行けます
                      </div>
                      <div className="survival-inv-selected">
                        {survivalSlots[survivalSelected] ? `${BLOCK_LABELS[survivalSlots[survivalSelected]!.type]} × ${survivalSlots[survivalSelected]!.count}` : "空のスロット"}
                        {survivalHeldInv !== null && survivalSlots[survivalHeldInv] ? "（マスをタップで1個置く）" : ""}
                      </div>
                      <div className="survival-inv-grid">
                        {survivalSlots.map((slot, idx) => {
                          const label = slot ? BLOCK_LABELS[slot.type] : "空";
                          return <button key={idx} type="button" data-inv-idx={idx} className={`survival-slot survival-drag-slot ${survivalSelected === idx ? "selected" : ""} ${survivalHeldInv === idx ? "held" : ""}`} title={label} aria-label={label}
                            onPointerDown={(e) => { e.preventDefault(); craftDragRef.current = { kind: "inv", idx, startX: e.clientX, startY: e.clientY, moved: false }; }}>
                            {slot && <><span className="survival-swatch" style={swatchStyle(slot.type)} /><span className="survival-count">{slot.count}</span></>}
                          </button>;
                        })}
                      </div>
                      {craftDragGhost && <span className="survival-drag-ghost" style={{ left: craftDragGhost.x, top: craftDragGhost.y, ...swatchStyle(craftDragGhost.type) }} />}
                    </div>
                  );
                })()}
              </div>
            )}
              {isCommandWorld && (status === "playing" || status === "paused") && (
                <div
                  className="command-coords"
                  role="status"
                  aria-label={`座標 左 ${fmtCoords.left} 上 ${fmtCoords.up} 右 ${fmtCoords.right}`}
                >
                  <span className="command-coords-label">
                    COORDS <small>左, 上, 右</small>
                  </span>
                  <strong className="command-coords-value">
                    {fmtCoords.left}, {fmtCoords.up}, {fmtCoords.right}
                  </strong>
                </div>
              )}
              {totalDiamonds > 0 && (status === "playing" || status === "paused") && (
                <div
                  className={`diamond-counter ${stats.diamonds >= totalDiamonds ? "all-collected" : ""}`}
                  role="status"
                  aria-live="polite"
                  aria-label={`紫のダイヤ ${stats.diamonds} / ${totalDiamonds}`}
                >
                  <span className="diamond-icon" aria-hidden="true" />
                  <strong key={stats.diamonds} className="diamond-count">
                    {stats.diamonds} / {totalDiamonds}
                  </strong>
                  {stats.diamonds >= totalDiamonds && <span className="diamond-all">ALL COLLECTED!</span>}
                </div>
              )}
              <div className="scene-label">
                NIGHT CITY <span>35° 41′ N / 139° 41′ E</span>
              </div>
              {status !== "playing" && (
                <div className={`game-overlay ${status === "ready" ? "ready-overlay" : ""}`}>
                  <div className="overlay-content">
                    <div className="overlay-icon">
                      {status === "won" ? (
                        <Flag size={25} />
                      ) : status === "paused" ? (
                        <Pause size={25} />
                      ) : (
                        <ArrowUpRight size={28} />
                      )}
                    </div>
                    <span className="eyebrow">
                      {status === "won"
                        ? "NICE RUN!"
                        : status === "paused"
                          ? "TAKE A BREATH"
                          : "THE CITY IS YOUR PLAYGROUND"}
                    </span>
                    <h2>
                      {status === "won"
                        ? "ゴール、その先へ。"
                        : status === "paused"
                          ? "ひと休み。"
                          : "街を、飛び越えよう。"}
                    </h2>
                    <p>
                      {status === "won"
                        ? `${formatTime(stats.time)} · ミス ${stats.deaths} 回`
                        : status === "paused"
                          ? "準備ができたら、続きを走ろう。"
                          : "二段ジャンプとダッシュで、屋根から屋根へ。"}
                    </p>
                    {status === "won" && levelRef.current === STAGE7_INDEX && (
                      <div className="stage7-reward" role="status" aria-live="polite">
                        {stage7Saving ? (
                          <p>ダイヤ報酬を確認・保存中…</p>
                        ) : stage7Error ? (
                          <>
                            <p role="alert">{stage7Error}</p>
                            <button type="button" className="stage7-retry" onClick={retryStage7}>もう一度保存する</button>
                          </>
                        ) : stage7Result ? (
                          stage7Result.runAllCollected ? (
                            <>
                              <span className="stage7-banner">✦ ALL COLLECTED! ✦</span>
                              {stage7Result.characterAdded ? (
                                <>
                                  <strong>特殊キャラ「RAY」を獲得！</strong>
                                  <p>
                                    ガチャ5回分のコイン +{stage7Result.coinsAdded} も受け取りました。
                                    <br />
                                    着せ替えの「🆕特殊キャラ」から装備できます。
                                  </p>
                                </>
                              ) : (
                                <>
                                  <strong>全ダイヤ回収 達成！</strong>
                                  <p>報酬（RAY・ガチャ5回分コイン）は受け取り済みです。</p>
                                </>
                              )}
                            </>
                          ) : (
                            <>
                              <strong>ダイヤ {stage7Result.lastCollected} / {stage7Result.total}</strong>
                              <p>12個すべて集めてクリアすると、特殊キャラ「RAY」とガチャ5回分のコインを獲得！</p>
                            </>
                          )
                        ) : (
                          <p>ダイヤ {stats.diamonds} / {totalDiamonds}</p>
                        )}
                      </div>
                    )}
                    <button className="primary-button" disabled={!mounted} onClick={start}>
                      <Play size={16} fill="currentColor" />
                      {status === "won"
                        ? "もう一度プレイ"
                        : status === "paused"
                          ? "プレイを再開"
                          : "プレイする"}
                      <ArrowRight size={18} />
                    </button>
                    {status === "won" && selected < levels.length - 1 && (
                      <button className="next-button" onClick={() => select(selected + 1)}>
                        次のステージへ <ArrowRight size={15} />
                      </button>
                    )}
                    <span className="start-note">
                      {status === "ready"
                        ? "ブラウザですぐにプレイ · キーボード / タッチ対応"
                        : status === "paused"
                          ? "ESC でも再開できます"
                          : "すべてのステージに挑戦しよう"}
                    </span>
                  </div>
                </div>
              )}
              <div className="dash-indicator">
                <Zap size={12} />
                <div>
                  <span style={{ width: `${(1 - stats.cooldown / 0.85) * 100}%` }} />
                </div>
                <span>DASH</span>
              </div>
            </div>
            <div className="game-bottom">
              <span>
                <span className="online-dot" />
                {status === "playing"
                  ? "ランニング"
                  : status === "paused"
                    ? "一時停止中"
                    : status === "won"
                      ? "クリア！"
                      : "スタンバイ"}
              </span>
              <span>
                ホイール / ピンチでズーム{" "}
                <button
                  onClick={() => {
                    zoom.current = 1;
                    anchor.current = { x: 550, y: 280 };
                  }}
                >
                  リセット
                </button>
              </span>
            </div>
            <div className="touch-mode-switch" role="group" aria-label="操作方法">
              <span>操作方法</span>
              {(
                [
                  { value: "buttons", label: "ボタン操作" },
                  { value: "stick", label: "スティック操作" },
                ] as const
              ).map(({ value, label }) => (
                <button
                  key={value}
                  aria-pressed={touchMode === value}
                  onClick={() => {
                    input.current.left = false;
                    input.current.right = false;
                    setControlReset((previous) => previous + 1);
                    setTouchMode(value);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <div
              className={`touch-controls ${touchMode === "stick" ? "stick-mode" : ""}`}
              aria-label="タッチ操作"
            >
              {touchMode === "stick" && (
                <Joystick
                  key={controlReset}
                  disabled={status !== "playing"}
                  onMove={(left, right) => {
                    input.current.left = left;
                    input.current.right = right;
                  }}
                />
              )}
              {(
                [
                  { key: "left", label: "左へ移動", icon: <ChevronLeft /> },
                  { key: "right", label: "右へ移動", icon: <ChevronRight /> },
                  { key: "jump", label: "ジャンプ", icon: <ArrowUpRight /> },
                  { key: "dash", label: "ダッシュ", icon: <Zap /> },
                ] as const
              )
                .filter(({ key }) => touchMode === "buttons" || key === "jump" || key === "dash")
                .map(({ key, label, icon }) => (
                  <button
                    key={key}
                    aria-label={label}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      touch(key, true);
                    }}
                    onPointerUp={() => touch(key, false)}
                    onPointerCancel={() => touch(key, false)}
                    onLostPointerCapture={() => touch(key, false)}
                    disabled={status !== "playing"}
                  >
                    {icon}
                    <span>{label}</span>
                  </button>
                ))}
            </div>
            {user && <div className="helper-bar">
              <button disabled={wingMutation.isPending || (!wingRequest.current && !canUseWing(status === "playing", Boolean(attempt.current), wingCount, flight))} onClick={() => void activateWing()}><Wind size={18} /> {wingMutation.isPending ? "確認中…" : "4秒飛行を使う"} · {wingCount}個 <kbd>F</kbd></button>
              {player?.wallet?.equipped_skin === "dragon" && <button type="button" className="dragon-attack-btn" disabled={status !== "playing" || Boolean(attempt.current) || dragonCooldown > 0} onClick={triggerDragon}>{dragonCooldown > 0 ? `🔥 炎の竜 · ${dragonCooldown.toFixed(1)}秒` : "🔥 炎の竜"} <kbd>G</kbd></button>}
              <span data-testid="flight-status">{flight > 0 ? `飛行中 · 残り${flight.toFixed(1)}秒` : attempt.current ? "ランキングではお助けアイテムは使えません" : "通常プレイ専用 · 1回1個消費"}</span>
            </div>}
            {itemMessage && <p className="item-message" role="status">{itemMessage}</p>}
          </div>
          <aside className="run-panel">
            <div className="panel-title">
              <span>YOUR RUN</span>
              <span className="tiny-cross">＋</span>
            </div>
            <div className="time-stat">
              <span>タイム</span>
              <strong data-testid="timer">{formatTime(stats.time)}</strong>
            </div>
            <div className="small-stats">
              <div>
                <span>ミス</span>
                <strong data-testid="deaths">
                  {String(stats.deaths).padStart(2, "0")}
                  <small>回</small>
                </strong>
              </div>
              <div>
                <span>ベストタイム</span>
                <strong className="best-time">
                  {(() => { const saved = player?.records.find(r => r.stage === selected)?.time_ms; const best = Math.min(completed[selected] ?? Infinity, saved ? saved / 1000 : Infinity); return Number.isFinite(best) ? formatTime(best) : "—"; })()}
                </strong>
              </div>
            </div>
            {totalDiamonds > 0 && (
              <div className="diamond-best">
                <span>ダイヤ ベスト回収</span>
                <strong>{Math.max(stats.diamonds, savedBestDiamonds)} / {totalDiamonds}</strong>
                <small>{savedAllCollected ? "ALL COLLECTED 達成済み" : "全回収で RAY を獲得"}</small>
              </div>
            )}
            <div className="progress-label">
              <span>コース進行度</span>
              <strong>
                {stats.progress}
                <small>%</small>
              </strong>
            </div>
            <div className="progress-track">
              <span style={{ width: `${stats.progress}%` }} />
            </div>
            <div className="course-path">
              <span className="path-dot active" />
              <span />
              <Flag size={14} />
            </div>
            <div className="tip-box">
              <Zap size={17} />
              <div>
                <span>ONE LITTLE TIP</span>
                <p>
                  {level.diamonds?.length ? (
                    <>
                      紫のダイヤを{level.diamonds.length}個すべて集めてゴール！
                      <br />
                      金色の壁は連続キックで登って渡ろう。
                    </>
                  ) : level.platforms.some((p) => p.timer || p.spikes) ? (
                    <>
                      数字が0になると足場は3秒間消える。
                      <br />
                      赤いトゲに触れず、タイミングよく跳ぼう。
                    </>
                  ) : level.walls?.length ? (
                    <>
                      金色の壁に触れたら、すぐジャンプ。
                      <br />
                      壁キックで反対側へ飛ぼう。
                    </>
                  ) : (
                    <>
                      空中でも、もう一度ジャンプ。
                      <br />
                      ダッシュで距離を伸ばそう。
                    </>
                  )}
                </p>
              </div>
            </div>
            <div className="panel-footer">
              <span className="mini-player" />
              <span>
                落ちても、大丈夫。
                <br />
                <strong>何度でも、飛び出そう。</strong>
              </span>
            </div>
          </aside>
        </section>
        <section className="controls-strip" aria-label="キーボード操作">
          <div className="controls-title">
            <CircleHelp size={18} />
            <span>
              HOW TO PLAY<small>シンプルな操作、無限の挑戦。</small>
            </span>
          </div>
          <div className="key-group">
            <div>
              <kbd>←</kbd>
              <kbd>→</kbd>
              <span className="or">/</span>
              <kbd>A</kbd>
              <kbd>D</kbd>
            </div>
            <span>移動</span>
          </div>
          <div className="key-group">
            <kbd className="wide-key">SPACE</kbd>
            <span>二段ジャンプ / 壁キック</span>
          </div>
          <div className="key-group">
            <kbd className="wide-key">SHIFT</kbd>
            <span>ダッシュ</span>
          </div>
          <div className="key-group">
            <kbd>R</kbd>
            <span>リトライ</span>
          </div>
          <div className="key-group">
            <kbd className="wide-key">ESC</kbd>
            <span>一時停止</span>
          </div>
        </section>
        <section className="stages-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CHOOSE YOUR NEXT LEAP</span>
              <h2>
                ステージを選ぶ<span> / {String(levels.length).padStart(2, "0")}</span>
              </h2>
            </div>
            <span className="stage-count">{Object.keys(completed).length} / {levels.length} COMPLETED</span>
          </div>
          <div className="stage-grid stage-number-grid">
            {visibleStages.map((l, pageIndex) => {
              const i = stagePage * STAGES_PER_PAGE + pageIndex;
              return (
                <button
                  className={`stage-number-card ${selected === i ? "selected" : ""} ${completed[i] !== undefined ? "completed" : ""} ${i === 5 ? "stage-six-card" : ""} ${i === STAGE7_INDEX ? "stage-seven-card" : ""}`}
                  key={l.name}
                  onClick={() => select(i)}
                  aria-pressed={selected === i}
                  aria-label={`ステージ ${i + 1} ${l.name}`}
                  title={l.name}
                >
                  <span>{i + 1}</span>
                  {i === 5 && <small className="stage-six-difficulty">HARD</small>}
                  {i === STAGE7_INDEX && <small className="stage-seven-tag">RAY</small>}
                  {completed[i] !== undefined && <Check size={14} aria-label="クリア済み" />}
                </button>
              );
            })}
          </div>
          {stagePageCount > 1 && (
            <nav className="stage-pagination" aria-label="ステージ一覧ページ">
              <button type="button" onClick={() => setStagePage((p) => Math.max(0, p - 1))} disabled={stagePage === 0}>
                <ChevronLeft size={17} /> 前へ
              </button>
              <span>{stagePage + 1} / {stagePageCount}<small>PAGE</small></span>
              <button type="button" onClick={() => setStagePage((p) => Math.min(stagePageCount - 1, p + 1))} disabled={stagePage >= stagePageCount - 1}>
                次へ <ChevronRight size={17} />
              </button>
            </nav>
          )}
        </section>
        <section className="closing-note">
          <span className="little-star">✳</span>
          <p>大きな一歩も、最初は小さなジャンプから。</p>
          <span>KEEP MOVING. KEEP HOPPING.</span>
        </section>
        <section className="nighthop-video-section" aria-labelledby="nighthop-video-title">
          <div className="section-heading">
            <div>
              <span className="eyebrow">WATCH THE EVOLUTION</span>
              <h2 id="nighthop-video-title">NIGHTHOPの進化動画</h2>
            </div>
          </div>
          <div className="nighthop-video-frame">
            <iframe src="https://www.youtube.com/embed/lvofnybpoEM?cc_load_policy=0" title="NIGHTHOPの進化動画" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
          </div>
        </section>
      </main>
      <footer>
        <a href="#" className="footer-brand">
          NIGHTHOP.
        </a>
        <span>A LITTLE GAME. A BIG LEAP.</span>
        <button
          onClick={() => {
            if (statusRef.current === "playing") changeStatus("paused");
            setHelp("help");
          }}
        >
          遊び方 <ArrowUpRight size={13} />
        </button>
      </footer>
      {help && (
        <div className="modal-backdrop" onClick={() => setHelp(null)}>
          <section
            ref={helpRef}
            className={`help-modal${help === "zukan" ? " is-zukan" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-label={help === "zukan" ? "ずかん" : help === "ranking" ? "RTAランキング" : help === "rewards" ? "ログインボーナス＆ガチャ" : help === "hints" ? "ゲームのヒント" : help === "command" ? "コマンド入力" : "遊び方"}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close icon-button"
              aria-label={help === "zukan" ? "ずかんを閉じる" : help === "ranking" ? "ランキングを閉じる" : help === "rewards" ? "ガチャを閉じる" : help === "hints" ? "ヒントを閉じる" : help === "command" ? "コマンドを閉じる" : "遊び方を閉じる"}
              autoFocus
              onClick={() => setHelp(null)}
            >
              <X size={20} />
            </button>
            {help === "zukan" ? (
              <Zukan />
            ) : help === "ranking" ? (
              <Ranking
                stage={rankingStage}
                onStage={setRankingStage}
                onChallenge={() => void challenge()}
                busy={beginMutation.isPending || finishMutation.isPending}
                error={beginMutation.isError ? rankingMessage : ""}
                onRaceGhost={(id) => void raceGhost(id)}
                onRaceLoadedGhost={(g) => { const path = buildGhostPath({ stage: g.stage, label: g.nickname, kind: "world", timeMs: g.time_ms, frames: g.frames }); worldGhostRef.current = { stage: g.stage, label: g.nickname, path }; setWorldGhostLabel(`${g.nickname} (${formatTime(g.time_ms / 1000)})`); setShowWorldGhost(true); setLiveRoomCode(null); select(g.stage); setHelp(null); runFramesRef.current = []; runPhysicsRef.current = null; changeStatus("playing"); canvas.current?.focus(); }}
                onStartLiveRoom={(code, stage) => startLiveRoom(code, stage)}
              />
            ) : help === "rewards" ? <Rewards key={user?.id ?? "guest"} /> : help === "command" ? (
              <div className="command-modal-content">
                <span className="eyebrow">COMMAND CONSOLE</span>
                <h2>コマンド入力</h2>
                <p className="command-lead">コマンドを入力して専用ワールドへ移動できます。</p>
                <form
                  className="command-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const res = executeCommand(commandInput);
                    setCommandMsg({ text: res.message, success: res.success });
                    if (res.action === "SET_GOAL" && res.goal !== undefined) {
                      customWorldLevelRef.current.noGoal = !res.goal;
                      activeLevelRef.current.noGoal = !res.goal;
                    }
                    if (res.action === "TELEPORT" && res.x !== undefined) {
                      if (!isCommandWorldRef.current) {
                        setCommandMsg({ text: "tp はコマンドワールドの中でだけ使えます（先に give @s world）", success: false });
                      } else {
                        const g = game.current;
                        g.x = res.x; g.y = res.y ?? 300; g.vx = 0; g.vy = 0; g.dash = 0; g.trail = []; g.grounded = false;
                        const cp = farCheckpointIndex(activeLevelRef.current, res.x);
                        if (cp >= 0) g.checkpoint = cp;
                      }
                    }
                    if (res.action === "ENTER_WORLD") {
                      isCommandWorldRef.current = true;
                      customWorldLevelRef.current = createCommandWorldLevel();
                      activeLevelRef.current = customWorldLevelRef.current;
                      setIsBuilding(true); isBuildingRef.current = true;
                      setBuildTool("platform"); buildToolRef.current = "platform";
                      setIsCommandWorld(true);
                      attempt.current = null;
                      game.current = createGame();
                      setStats({ time: 0, deaths: 0, progress: 0, checkpoint: 0, cooldown: 0, diamonds: 0 });
                      changeStatus("ready");
                      window.setTimeout(() => setHelp(null), 650);
                    }
                    if (res.action === "ENTER_SURVIVAL") {
                      isCommandWorldRef.current = false;
                      setIsCommandWorld(false);
                      survivalRef.current = res.seed !== undefined ? createSurvivalState(res.seed) : (loadSurvivalState() ?? createSurvivalState());
                    syncSurvivalUI();
                      isSurvivalRef.current = true;
                      setIsSurvival(true);
                      attempt.current = null;
                      changeStatus("playing");
                      window.setTimeout(() => setHelp(null), 500);
                    }
                  }}
                >
                  <div className="command-input-row">
                    <span className="command-prompt-symbol">&gt;</span>
                    <input type="text" className="command-input" placeholder="例: give @s world / remove goal" value={commandInput} onChange={(e) => setCommandInput(e.target.value)} autoFocus />
                    <button type="submit" className="command-submit-btn">実行</button>
                  </div>
                </form>
                {commandMsg && <div className={`command-result ${commandMsg.success ? "success" : "error"}`} role="status">{commandMsg.text}</div>}
                <div className="command-quick-chips">
                  <span className="command-chips-label">クイック入力:</span>
                  <button type="button" className="command-chip" onClick={() => setCommandInput("give @s world")}>give @s world</button>
                  <button type="button" className="command-chip" onClick={() => setCommandInput("give @s survival")}>give @s survival</button>
                </div>
                <div className="command-notes"><p>💡 <strong>give @s world</strong>: 研究・建築用の専用ワールドへ移動します。通常ステージのランキングや記録には影響しません。</p></div>
                <div className="command-notes"><p>🧭 コマンドワールドでは座標（左, 上, 右）を表示します。左右の1は通常速度で5秒ぶん、上の1は通常ジャンプ1回ぶんです。</p></div>
              </div>
            ) : help === "hints" ? (
              <>
                <span className="eyebrow">QUICK TIPS</span>
                <h2>ちょっとしたヒント</h2>
                <ul>
                  <li><kbd>🔈 BGM</kbd> スマホのマナーモードを解除し、端末の音量を上げてからBGMをONにすると、クリスマスBGMが聞こえやすくなります。</li>
                  <li><kbd>ステージ4</kbd> 金色の壁に触れたらすぐジャンプ。壁キックで反対側へ飛ぼう！</li>
                  <li><kbd>ステージ5</kbd> 数字の足場は触れてから5秒で消え、3秒後に復活。赤いトゲの床や壁は触れるとミス！</li>
                  <li><kbd>ステージ6</kbd> 数字の足場は触れてから1秒で消える！ 赤い予告のあとに飛んでくるトゲはジャンプでかわそう。紫のジャンプ台は斜め上へ。右側の壁をキックすると左のトゲ床へ飛ばされるので、右の壁はキックせず左へ少し離れてから二段ジャンプ！</li>
                  <li><kbd>ステージ7</kbd> 金色の壁を連続でキックして登るステージ。紫のダイヤを12個すべて集めてクリアすると、特殊キャラ「RAY」とガチャ5回分のコインを獲得！RAYは通常プレイの移動速度が少し速くなります（ランキングでは無効）。</li>
                  <li><kbd>ステージ8</kbd> 水色のリングで超加速＆空中ジャンプ回復、ピンクの球で連続バウンド、黄色の床で自動加速！</li>
                  <li><kbd>チェックポイント</kbd> 旗を通過すると、落下しても最後に通過した旗から再スタート。</li>
                  <li><kbd>ダッシュ</kbd> SHIFTで向いている方向へ加速。ジャンプと組み合わせると遠くへ届きやすいよ。</li>
                  <li><kbd>隠しコード</kbd> ガチャ画面の「クリエイターコード」に <strong>40013</strong> を入れると、隠しスキン「ブレイズドラゴン」が手に入るよ。通常プレイで <strong>G</strong> キーまたは「炎の竜」ボタンを押すと、タレットを4秒間止められる！</li>
                  <li><kbd>謎のヒント</kbd> たまには息抜きで美味しいものを食べながら隠しキャラで遊んだら？</li>
                </ul>
                <button className="primary-button" onClick={() => setHelp(null)}>わかった <Check size={17} /></button>
              </>
            ) : (
              <>
                <span className="eyebrow">HOW TO PLAY</span>
                <h2>
                  跳ぶ。それだけで、
                  <br />
                  世界が変わる。
                </h2>
                <p>
                  右端の光るゲートがゴール。屋根から落ちると、最後に通過した旗から再スタートします。
                </p>
                <ul>
                  <li>
                    <kbd>← →</kbd> または <kbd>A D</kbd> で左右に移動
                  </li>
                  <li>
                    <kbd>SPACE</kbd> 空中でもう一度押すと二段ジャンプ
                  </li>
                  <li>
                    <kbd>SPACE</kbd> 金色の壁に触れた瞬間に押すと壁キック（反対側へ飛ぶ）
                  </li>
                  <li>
                    <kbd>SHIFT</kbd> 向いている方向にダッシュ（再使用まで0.85秒）
                  </li>
                  <li>
                    <kbd>R</kbd> 最初からリトライ / <kbd>ESC</kbd> 一時停止
                  </li>
                  <li>
                    <kbd>TIMER</kbd> 数字の足場は触れてから5秒で消え、3秒後に復活
                  </li>
                  <li>
                    <kbd>SPIKE</kbd> 赤いトゲの床・壁に触れるとミス
                  </li>
                  <li>
                    <kbd>BOOST</kbd> 紫のジャンプ台に乗ると斜め上へ大きく発射（空中ジャンプ1回ぶんは残る）
                  </li>
                  <li>
                    <kbd>TURRET</kbd> 赤い予告線のあと、壁から追尾トゲが飛び出す。ジャンプでかわそう（壁キック不可）
                  </li>
                </ul>
                <p>
                  スマートフォンでは「ボタン操作」と「スティック操作」を選べます。スティックを指で左右に動かして移動し、離すと止まります。移動しながらジャンプ・ダッシュボタンも押せます。ステージは自由に選択できます。ログインすると通常プレイのベストタイムもアカウントに保存されます。ガチャで獲得したスカイウィングは「4秒飛行を使う」かFキーで使用できます。ランキング挑戦中は使えません。
                </p>
                <button className="primary-button" onClick={() => setHelp(null)}>
                  わかった <Check size={17} />
                </button>
              </>
            )}
          </section>
        </div>
      )}
      {stage7Prompt && !user && (
        <div className="modal-backdrop" onClick={() => { setStage7Prompt(false); setStage7Error(""); }}>
          <section className="help-modal stage7-prompt" role="dialog" aria-modal="true" aria-label="ステージ7 参加登録の案内" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close icon-button" aria-label="登録案内を閉じる" autoFocus onClick={() => { setStage7Prompt(false); setStage7Error(""); }}>
              <X size={20} />
            </button>
            <span className="eyebrow">BONUS STAGE · STAGE 07</span>
            <h2>ライトニング・パルクール</h2>
            <p className="stage7-prompt-text">
              このステージはクリア時に特殊キャラが獲得できるボーナスステージです！
              <br />
              特殊キャラの獲得には参加登録が必須です。
            </p>
            <p className="stage7-prompt-text">
              なお、参加登録をしていなくても、このボーナスステージ以外は新規登録なしで遊べるので安心してください！
            </p>
            <div className="stage7-prompt-actions">
              {stage7Error && <p className="stage7-prompt-error" role="alert">{stage7Error}</p>}
              <button type="button" className="primary-button" disabled={stage7Busy} onClick={() => void registerForStage7()}>
                {stage7Busy ? "登録中…" : "参加登録する"}
                <ArrowRight size={18} />
              </button>
              <button type="button" className="next-button stage7-back" disabled={stage7Busy} onClick={() => { setStage7Prompt(false); setStage7Error(""); }}>
                戻る
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
