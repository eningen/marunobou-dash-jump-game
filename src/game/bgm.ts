// src/game/bgm.ts
// NIGHTHOP オリジナル・クリスマスBGM（Web Audio API のみで合成）。
// ・音声ファイルなし / 歌声なし / 既存曲のメロディなし
// ・16小節（約37秒）のオリジナル曲を先読みスケジューリングしてシームレスにループ
// ・BGM専用の AudioContext / GainNode を使い、Parkour.tsx の効果音とは完全に独立
// ・ページ上の最初の操作で AudioContext を resume（Safari / Chrome / モバイル対応）
// ・ゲーム操作とは無関係にスケジューラが動き続ける
// ・Parkour.tsx から attach / settings / setEnabled / setVolume を呼ぶ

export type BgmSettings = { enabled: boolean; volume: number };

const BPM = 104;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;
const LOOP_BARS = 16;
const LOOP_SECONDS = BAR * LOOP_BARS;
const TAIL_SECONDS = 2.5;
const STORAGE_ENABLED = "nighthop.bgm.enabled.v1";
const STORAGE_VOLUME = "nighthop.bgm.volume.v1";
const DEFAULT_ENABLED = true;
const DEFAULT_VOLUME = 0.5;
const DUCK_LEVEL = 0.22;

type Chord = { bass: number; pad: readonly number[] };

// 16小節のオリジナル進行（Dメジャー）。最後の A7sus4 がループ頭の D へ解決する。
const PROGRESSION: readonly Chord[] = [
  { bass: 50, pad: [62, 66, 69] }, // D
  { bass: 49, pad: [61, 64, 69] }, // A/C#
  { bass: 47, pad: [59, 62, 66] }, // Bm
  { bass: 55, pad: [59, 62, 67] }, // G
  { bass: 54, pad: [57, 62, 66] }, // D/F#
  { bass: 52, pad: [59, 62, 64, 67] }, // Em7
  { bass: 45, pad: [62, 64, 67, 69] }, // A7sus4
  { bass: 45, pad: [61, 64, 69] }, // A
  { bass: 47, pad: [59, 62, 66] }, // Bm
  { bass: 55, pad: [59, 62, 67] }, // G
  { bass: 54, pad: [57, 62, 66] }, // D/F#
  { bass: 45, pad: [61, 64, 69] }, // A
  { bass: 47, pad: [59, 62, 66] }, // Bm
  { bass: 55, pad: [59, 62, 67] }, // G
  { bass: 52, pad: [59, 62, 64, 67] }, // Em7
  { bass: 45, pad: [62, 64, 67, 69] }, // A7sus4 → D（ループ頭）
];

// ベルで奏でるオリジナル・メロディ。[ループ開始からの拍, MIDIノート番号, 長さ（拍）]
const MELODY: ReadonlyArray<readonly [beat: number, midi: number, beats: number]> = [
  // Aメロ（1〜8小節）
  [0, 78, 0.5], [0.5, 81, 0.5], [1, 83, 1.5], [2.5, 81, 0.5], [3, 78, 0.5], [3.5, 76, 0.5],
  [4, 76, 1], [5, 73, 0.5], [5.5, 76, 0.5], [6, 81, 1.5], [7.5, 76, 0.5],
  [8, 78, 0.5], [8.5, 81, 0.5], [9, 83, 1], [10, 81, 0.5], [10.5, 78, 0.5], [11, 74, 1],
  [12, 76, 0.5], [12.5, 79, 0.5], [13, 83, 1.5], [14.5, 81, 0.5], [15, 79, 1],
  [16, 78, 0.5], [16.5, 81, 0.5], [17, 78, 0.5], [17.5, 74, 0.5], [18, 78, 1], [19, 81, 0.5], [19.5, 83, 0.5],
  [20, 83, 1], [21, 81, 0.5], [21.5, 79, 0.5], [22, 76, 1.5], [23.5, 74, 0.5],
  [24, 76, 0.5], [24.5, 78, 0.5], [25, 81, 1], [26, 79, 0.5], [26.5, 76, 0.5], [27, 74, 0.5], [27.5, 73, 0.5],
  [28, 74, 1.5], [29.5, 78, 0.5], [30, 81, 1], [31, 78, 0.5], [31.5, 76, 0.5],
  // Bメロ（9〜16小節）
  [32, 83, 0.5], [32.5, 81, 0.5], [33, 78, 1], [34, 74, 0.5], [34.5, 78, 0.5], [35, 81, 1],
  [36, 83, 0.5], [36.5, 86, 0.5], [37, 83, 1], [38, 81, 0.5], [38.5, 79, 0.5], [39, 76, 1],
  [40, 78, 0.5], [40.5, 81, 0.5], [41, 86, 1.5], [42.5, 83, 0.5], [43, 81, 0.5], [43.5, 78, 0.5],
  [44, 76, 1], [45, 81, 0.5], [45.5, 79, 0.5], [46, 76, 1.5], [47.5, 73, 0.5],
  [48, 74, 0.5], [48.5, 78, 0.5], [49, 83, 1], [50, 81, 0.5], [50.5, 78, 0.5], [51, 76, 0.5], [51.5, 78, 0.5],
  [52, 79, 0.5], [52.5, 83, 0.5], [53, 86, 1], [54, 83, 0.5], [54.5, 81, 0.5], [55, 79, 1],
  [56, 79, 0.5], [56.5, 76, 0.5], [57, 83, 1], [58, 81, 0.5], [58.5, 79, 0.5], [59, 76, 1],
  [60, 78, 0.5], [60.5, 76, 0.5], [61, 74, 1], [62, 73, 0.5], [62.5, 76, 0.5], [63, 79, 1],
];

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function midiToHz(midi: number) {
  return 440 * 2 ** ((midi - 69) / 12);
}

function makeImpulse(ctx: AudioContext, seconds: number, decayPower: number): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(rate * seconds));
  const buffer = ctx.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let smoothed = 0;
    for (let i = 0; i < length; i++) {
      const progress = i / length;
      const white = Math.random() * 2 - 1;
      smoothed = smoothed * 0.62 + white * 0.38;
      const fadeIn = Math.min(1, i / Math.max(1, rate * 0.015));
      data[i] = smoothed * Math.pow(1 - progress, decayPower) * fadeIn * 0.9;
    }
  }
  return buffer;
}

function makeNoise(ctx: AudioContext, seconds: number): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(rate * seconds));
  const buffer = ctx.createBuffer(1, length, rate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

class ChristmasBgm {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private silent: AudioBuffer | null = null;
  private loopSource: AudioBufferSourceNode | null = null;
  private loopBuffer: AudioBuffer | null = null;
  private rendering = false;
  private renderToken = 0;
  private unlocked = false;
  private enabled = DEFAULT_ENABLED;
  private volume = DEFAULT_VOLUME;
  private duck = 1;

  get settings(): BgmSettings {
    return { enabled: this.enabled, volume: this.volume };
  }

  attach(): () => void {
    if (typeof window === "undefined") return () => {};
    this.load();
    this.duck = document.hidden ? DUCK_LEVEL : 1;

    const gestureOptions: AddEventListenerOptions = { capture: true, passive: true };
    const keyOptions: AddEventListenerOptions = { capture: true };
    const onGesture = () => {
      this.unlock();
    };
    const onVisibility = () => {
      this.duck = document.hidden ? DUCK_LEVEL : 1;
      this.applyVolume(0.18);
      if (!document.hidden) this.tryStart();
    };
    const onPageHide = () => {
      this.stop();
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      this.duck = document.hidden ? DUCK_LEVEL : 1;
      this.tryStart();
    };

    window.addEventListener("pointerdown", onGesture, gestureOptions);
    window.addEventListener("touchstart", onGesture, gestureOptions);
    window.addEventListener("click", onGesture, gestureOptions);
    window.addEventListener("keydown", onGesture, keyOptions);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("pageshow", onPageShow);

    // 自動再生が許可されている環境では、操作なしでも開始を試みる。
    // 許可されていない環境では、上の gesture リスナーが最初の操作で resume する。
    this.tryStart();

    return () => {
      window.removeEventListener("pointerdown", onGesture, gestureOptions);
      window.removeEventListener("touchstart", onGesture, gestureOptions);
      window.removeEventListener("click", onGesture, gestureOptions);
      window.removeEventListener("keydown", onGesture, keyOptions);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("pageshow", onPageShow);
      this.stop();
    };
  }

  setEnabled(next: boolean) {
    this.enabled = next;
    this.save();
    this.applyVolume(0.08);
    if (next) this.unlock();
  }

  setVolume(next: number) {
    const safe = Number.isFinite(next) ? next : DEFAULT_VOLUME;
    this.volume = clamp(safe, 0, 1);
    this.applyVolume(0.04);
    this.save();
  }

  private load() {
    try {
      const enabled = window.localStorage.getItem(STORAGE_ENABLED);
      const volume = window.localStorage.getItem(STORAGE_VOLUME);
      if (enabled === "0" || enabled === "1") this.enabled = enabled === "1";
      if (volume !== null) {
        const parsed = Number(volume);
        if (Number.isFinite(parsed)) this.volume = clamp(parsed, 0, 1);
      }
    } catch {
      /* localStorage が使えない環境では既定値のまま */
    }
  }

  private save() {
    try {
      window.localStorage.setItem(STORAGE_ENABLED, this.enabled ? "1" : "0");
      window.localStorage.setItem(STORAGE_VOLUME, String(this.volume));
    } catch {
      /* ignore */
    }
  }

  private applyVolume(timeConstant = 0.08) {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    const target = this.enabled ? this.volume * this.duck : 0;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(target, now, timeConstant);
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx && this.ctx.state !== "closed") return this.ctx;
    if (typeof window === "undefined") return null;

    const Ctor: typeof AudioContext | undefined =
      window.AudioContext ??
      (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;

    let ctx: AudioContext;
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }

    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    this.ctx = ctx;
    this.master = master;
    this.silent = ctx.createBuffer(1, 1, ctx.sampleRate);
    this.unlocked = false;
    this.applyVolume(0.02);
    return ctx;
  }

  // ユーザー操作のイベントハンドラから直接呼ぶ（Safari / iOS の自動再生制限対策）
  private unlock() {
    this.tryStart();
  }

  private tryStart() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state !== "running") {
      try {
        void ctx.resume().catch(() => {});
      } catch {
        /* ignore */
      }
    }

    // 古い iOS Safari 向け: 最初の1回だけ無音バッファを鳴らして解放する
    if (!this.unlocked) {
      try {
        const silent = this.silent;
        if (silent) {
          const source = ctx.createBufferSource();
          source.buffer = silent;
          source.connect(ctx.destination);
          source.onended = () => source.disconnect();
          source.start(0);
          this.unlocked = true;
        }
      } catch {
        /* ignore */
      }
    }

    if (this.enabled) {
      this.startLoop(ctx);
    }
  }

  private startLoop(ctx: AudioContext) {
    if (this.loopSource || this.rendering || ctx.state === "closed") return;
    if (this.loopBuffer) {
      this.playLoopBuffer(ctx, this.loopBuffer);
      return;
    }

    const OfflineCtor: typeof OfflineAudioContext | undefined =
      window.OfflineAudioContext ??
      (window as typeof window & { webkitOfflineAudioContext?: typeof OfflineAudioContext })
        .webkitOfflineAudioContext;
    if (!OfflineCtor) return;

    const rate = Math.min(ctx.sampleRate, 44100);
    const loopFrames = Math.max(1, Math.round(LOOP_SECONDS * rate));
    const totalFrames = Math.max(loopFrames, Math.round((LOOP_SECONDS + TAIL_SECONDS) * rate));
    const token = ++this.renderToken;
    this.rendering = true;

    let offline: OfflineAudioContext;
    try {
      offline = new OfflineCtor(2, totalFrames, rate);
    } catch {
      this.rendering = false;
      return;
    }

    const master = offline.createGain();
    master.gain.value = 0.9;
    const compressor = offline.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 20;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.006;
    compressor.release.value = 0.25;
    master.connect(compressor);
    compressor.connect(offline.destination);

    const dry = offline.createGain();
    dry.gain.value = 0.92;
    const wet = offline.createGain();
    wet.gain.value = 0.3;
    const convolver = offline.createConvolver();
    convolver.buffer = makeImpulse(offline as unknown as AudioContext, 1.5, 2.4);
    dry.connect(master);
    wet.connect(convolver);
    convolver.connect(master);

    const noise = makeNoise(offline as unknown as AudioContext, 1);
    this.scheduleLoop(offline as unknown as AudioContext, dry, wet, noise, 0);

    void offline
      .startRendering()
      .then((rendered) => {
        if (token !== this.renderToken || !this.ctx || this.ctx !== ctx || ctx.state === "closed") {
          return;
        }
        const looped = this.foldLoopBuffer(ctx, rendered, loopFrames);
        this.loopBuffer = looped;
        this.rendering = false;
        if (this.enabled && !this.loopSource) {
          this.playLoopBuffer(ctx, looped);
        }
      })
      .catch(() => {
        if (token === this.renderToken) this.rendering = false;
      });
  }

  // 後半の残響テールをループ先頭に重ねて、継ぎ目なしでループさせる
  private foldLoopBuffer(ctx: AudioContext, rendered: AudioBuffer, loopFrames: number): AudioBuffer {
    const channels = Math.min(2, rendered.numberOfChannels);
    const out = ctx.createBuffer(channels, loopFrames, rendered.sampleRate);
    const tailFrames = Math.min(loopFrames, Math.max(0, rendered.length - loopFrames));
    for (let ch = 0; ch < channels; ch++) {
      const src = rendered.getChannelData(ch);
      const dst = out.getChannelData(ch);
      for (let i = 0; i < loopFrames; i++) {
        dst[i] = src[i] ?? 0;
      }
      for (let i = 0; i < tailFrames; i++) {
        dst[i] = (dst[i] ?? 0) + (src[loopFrames + i] ?? 0);
      }
    }
    return out;
  }

  private playLoopBuffer(ctx: AudioContext, buffer: AudioBuffer) {
    const master = this.master;
    if (!master || this.loopSource || ctx.state === "closed") return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(master);
    source.onended = () => {
      source.disconnect();
      if (this.loopSource === source) this.loopSource = null;
    };
    source.start(ctx.currentTime + 0.04);
    this.loopSource = source;
    this.applyVolume(0.08);
  }

  // ページを離れるとき・コンポーネント破棄時に完全停止する
  private stop() {
    this.renderToken++;
    this.rendering = false;
    this.unlocked = false;
    if (this.loopSource) {
      try {
        this.loopSource.stop();
        this.loopSource.disconnect();
      } catch {
        /* ignore */
      }
      this.loopSource = null;
    }
    this.loopBuffer = null;
    const ctx = this.ctx;
    this.ctx = null;
    this.master = null;
    this.silent = null;
    if (ctx && ctx.state !== "closed") {
      void ctx.close().catch(() => {});
    }
  }

  private scheduleLoop(
    ctx: AudioContext,
    dry: GainNode,
    wet: GainNode,
    noise: AudioBuffer,
    start: number,
  ) {
    for (let bar = 0; bar < LOOP_BARS; bar++) {
      const chord = PROGRESSION[bar];
      if (!chord) continue;
      const barStart = start + bar * BAR;
      this.playPad(ctx, dry, wet, barStart, BAR, chord.pad);
      this.playBass(ctx, dry, barStart, chord.bass);
      this.playPiano(ctx, dry, wet, barStart, chord.bass, chord.pad);
      this.playJingle(ctx, dry, wet, noise, barStart, bar);
    }
    for (const [beat, midi, beats] of MELODY) {
      this.playBell(ctx, dry, wet, start + beat * BEAT, midi, beats * BEAT);
    }
  }

  // 優しいベル（FM合成のきらめき）
  private playBell(
    ctx: AudioContext,
    dry: GainNode,
    wet: GainNode,
    at: number,
    midi: number,
    seconds: number,
  ) {
    const freq = midiToHz(midi);
    const carrier = ctx.createOscillator();
    const shimmer = ctx.createOscillator();
    const modulator = ctx.createOscillator();
    const modDepth = ctx.createGain();
    const shimmerGain = ctx.createGain();
    const envelope = ctx.createGain();

    carrier.type = "sine";
    carrier.frequency.value = freq;
    shimmer.type = "sine";
    shimmer.frequency.value = freq * 2.004;
    shimmerGain.gain.value = 0.18;
    modulator.type = "sine";
    modulator.frequency.value = freq * 2.76;

    const decay = clamp(seconds * 1.7 + 0.9, 1.4, 2.8);
    modDepth.gain.setValueAtTime(freq * 1.45, at);
    modDepth.gain.exponentialRampToValueAtTime(freq * 0.045, at + 0.38);
    modulator.connect(modDepth);
    modDepth.connect(carrier.frequency);

    carrier.connect(envelope);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(envelope);

    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.exponentialRampToValueAtTime(0.15, at + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.045, at + 0.3);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    envelope.connect(dry);
    envelope.connect(wet);

    const stopAt = at + decay + 0.05;
    carrier.start(at);
    shimmer.start(at);
    modulator.start(at);
    carrier.stop(stopAt);
    shimmer.stop(stopAt);
    modulator.stop(stopAt);
    carrier.onended = () => {
      envelope.disconnect();
      modDepth.disconnect();
      shimmerGain.disconnect();
    };
  }

  // やわらかいピアノ風（分散和音）
  private playPiano(
    ctx: AudioContext,
    dry: GainNode,
    wet: GainNode,
    at: number,
    bass: number,
    pad: readonly number[],
  ) {
    const p0 = pad[0] ?? bass + 12;
    const p1 = pad[1] ?? p0 + 4;
    const p2 = pad[2] ?? p1 + 3;
    const p3 = pad[3];
    const pattern =
      p3 !== undefined
        ? [bass, p0, p1, p2, p3, p2, p1, p0]
        : [bass, p0, p1, p2, p1, p2, p1, p0];
    for (let i = 0; i < pattern.length; i++) {
      const velocity = i === 0 ? 0.95 : i === 4 ? 0.8 : i % 2 === 0 ? 0.6 : 0.48;
      this.pianoNote(ctx, dry, wet, at + i * (BEAT / 2), pattern[i]!, velocity);
    }
  }

  private pianoNote(
    ctx: AudioContext,
    dry: GainNode,
    wet: GainNode,
    at: number,
    midi: number,
    velocity: number,
  ) {
    const freq = midiToHz(midi);
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const envelope = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.value = freq;
    filter.type = "lowpass";
    filter.Q.value = 0.5;
    filter.frequency.setValueAtTime(Math.min(5200, 1800 + freq * 3.2), at);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(600, Math.min(3200, 650 + freq * 1.1)),
      at + 0.5,
    );
    osc.connect(filter);
    filter.connect(envelope);

    const peak = 0.09 * velocity;
    const decay = clamp(0.95 + 180 / Math.max(freq, 110), 1.0, 2.3);
    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.exponentialRampToValueAtTime(peak, at + 0.008);
    envelope.gain.exponentialRampToValueAtTime(peak * 0.34, at + 0.16);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    envelope.connect(dry);
    envelope.connect(wet);

    const stopAt = at + decay + 0.05;
    osc.start(at);
    osc.stop(stopAt);
    osc.onended = () => {
      envelope.disconnect();
      filter.disconnect();
    };
  }

  // 冬らしいシンセパッド（デチューンしたソウ波をローパスに通す）
  private playPad(
    ctx: AudioContext,
    dry: GainNode,
    wet: GainNode,
    at: number,
    seconds: number,
    notes: readonly number[],
  ) {
    const attack = 0.65;
    const release = 1.1;
    const hold = Math.max(0.4, seconds - 0.12);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.Q.value = 0.6;
    filter.frequency.setValueAtTime(1500, at);
    filter.frequency.linearRampToValueAtTime(860, at + seconds);
    const envelope = ctx.createGain();
    const level = notes.length > 3 ? 0.036 : 0.046;
    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.linearRampToValueAtTime(level, at + attack);
    envelope.gain.setValueAtTime(level, at + hold);
    envelope.gain.linearRampToValueAtTime(0.0001, at + hold + release);
    filter.connect(envelope);
    envelope.connect(dry);
    envelope.connect(wet);

    const stopAt = at + hold + release + 0.1;
    let last: OscillatorNode | null = null;
    for (const midi of notes) {
      const freq = midiToHz(midi);
      for (const detune of [-7, 7]) {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.value = freq;
        osc.detune.value = detune;
        osc.connect(filter);
        osc.start(at);
        osc.stop(stopAt);
        last = osc;
      }
    }
    if (last) {
      last.onended = () => {
        envelope.disconnect();
        filter.disconnect();
      };
    }
  }

  private playBass(ctx: AudioContext, dry: GainNode, at: number, root: number) {
    const freq = midiToHz(root);
    this.bassNote(ctx, dry, at, freq, BEAT * 1.7, 1);
    this.bassNote(ctx, dry, at + BEAT * 2, freq, BEAT * 1.35, 0.82);
    this.bassNote(ctx, dry, at + BEAT * 3.5, freq * 2, BEAT * 0.42, 0.34);
  }

  private bassNote(
    ctx: AudioContext,
    dry: GainNode,
    at: number,
    freq: number,
    seconds: number,
    velocity: number,
  ) {
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const overtoneGain = ctx.createGain();
    const envelope = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    overtone.type = "triangle";
    overtone.frequency.value = freq * 2;
    overtoneGain.gain.value = 0.26;
    osc.connect(envelope);
    overtone.connect(overtoneGain);
    overtoneGain.connect(envelope);

    const peak = 0.13 * velocity;
    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.exponentialRampToValueAtTime(peak, at + 0.018);
    envelope.gain.exponentialRampToValueAtTime(peak * 0.58, at + Math.min(0.35, seconds * 0.6));
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + seconds + 0.12);
    envelope.connect(dry);

    const stopAt = at + seconds + 0.2;
    osc.start(at);
    overtone.start(at);
    osc.stop(stopAt);
    overtone.stop(stopAt);
    osc.onended = () => {
      envelope.disconnect();
      overtoneGain.disconnect();
    };
  }

  // そりの鈴のようなシャンシャン（ノイズ＋ハイパス）
  private playJingle(
    ctx: AudioContext,
    dry: GainNode,
    wet: GainNode,
    noise: AudioBuffer,
    barStart: number,
    bar: number,
  ) {
    for (let i = 0; i < 4; i++) {
      const velocity = i % 2 === 0 ? 0.9 : 0.55;
      this.jingleTick(ctx, dry, wet, noise, barStart + (i + 0.5) * BEAT, velocity);
    }
    if (bar % 4 === 3) {
      for (let i = 0; i < 3; i++) {
        this.jingleTick(ctx, dry, wet, noise, barStart + (3 + i * 0.2) * BEAT, 0.45 + i * 0.12);
      }
    }
  }

  private jingleTick(
    ctx: AudioContext,
    dry: GainNode,
    wet: GainNode,
    buffer: AudioBuffer,
    at: number,
    velocity: number,
  ) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 5600;
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0.0001, at);
    envelope.gain.exponentialRampToValueAtTime(0.055 * velocity, at + 0.005);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + 0.09);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(dry);
    envelope.connect(wet);
    source.start(at, Math.random() * 0.5, 0.14);
    source.stop(at + 0.15);
    source.onended = () => {
      envelope.disconnect();
      filter.disconnect();
    };
  }
}

export const bgm = new ChristmasBgm();
