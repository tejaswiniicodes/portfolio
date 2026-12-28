export const ROUND_SECONDS = 45;
export const START_LIVES = 3;
export const CAR_DEPTH = 0.84;

const COUNTDOWN_SECONDS = 3;
const LANES = [0, 1, 2] as const;
const CODE_ICONS = ["react", "js", "code"] as const;
const EPSILON = 1e-8;

export type DrivePhase = "ready" | "countdown" | "running" | "paused" | "complete" | "game-over";
export type Steering = -1 | 1;
export type IconKind = "bug" | (typeof CODE_ICONS)[number];
type Lane = (typeof LANES)[number];

export interface RoadIcon {
  kind: IconKind;
  lane: Lane;
  depth: number;
}

export interface DriveHud {
  phase: DrivePhase;
  countdown: number;
  seconds: number;
  score: number;
  lives: number;
  collected: number;
}

export class CruiseEngine {
  phase: DrivePhase = "ready";
  pausedPhase: "countdown" | "running" = "running";
  lane: Lane = 1;
  position = 1;
  lean = 0;
  roadScroll = 0;
  cooldown = 0;
  feedback: { kind: IconKind; duration: number } | null = null;
  entities: RoadIcon[] = [];

  private countdown = COUNTDOWN_SECONDS;
  private seconds = ROUND_SECONDS;
  private collected = 0;
  private lives = START_LIVES;
  private spawnIn = 0.45;
  private random: () => number;

  constructor(random = Math.random) {
    this.random = random;
  }

  get active() {
    return this.phase === "countdown" || this.phase === "running";
  }

  get progress() {
    return 1 - this.seconds / ROUND_SECONDS;
  }

  hud(): DriveHud {
    return {
      phase: this.phase,
      countdown: Math.max(0, Math.ceil(this.countdown - EPSILON)),
      seconds: Math.max(0, Math.ceil(this.seconds - EPSILON)),
      score: this.collected * 10,
      lives: this.lives,
      collected: this.collected,
    };
  }

  start() {
    this.phase = "countdown";
    this.countdown = COUNTDOWN_SECONDS;
    this.seconds = ROUND_SECONDS;
    this.collected = 0;
    this.lives = START_LIVES;
    this.lane = 1;
    this.position = 1;
    this.lean = 0;
    this.roadScroll = 0;
    this.cooldown = 0;
    this.spawnIn = 0.45;
    this.feedback = null;
    this.entities = [];
  }

  pause() {
    if (this.phase !== "running" && this.phase !== "countdown") return;
    this.pausedPhase = this.phase;
    this.phase = "paused";
  }

  resume() {
    if (this.phase === "paused") this.phase = this.pausedPhase;
  }

  steer(direction: Steering) {
    if (this.phase !== "running") return;
    const nextLane = LANES[this.lane + direction];
    if (nextLane === undefined) return;
    this.lane = nextLane;
    this.lean = direction * 0.14;
  }

  advance(elapsed: number) {
    if (!this.active || !Number.isFinite(elapsed) || elapsed <= 0) return;
    if (this.phase === "countdown") {
      const counting = Math.min(elapsed, this.countdown);
      this.countdown -= counting;
      elapsed -= counting;
      if (this.countdown > EPSILON) return;
      this.phase = "running";
    }

    // Short steps also check collisions when the display drops a frame.
    while (elapsed > EPSILON && this.phase === "running") {
      const step = Math.min(elapsed, 1 / 30);
      this.advanceRoad(step);
      elapsed -= step;
    }
  }

  private advanceRoad(step: number) {
    this.seconds = Math.max(0, this.seconds - step);
    if (this.seconds <= EPSILON) {
      this.phase = "complete";
      return;
    }

    const speed = 0.42 + this.progress * 0.34;
    this.roadScroll = (this.roadScroll + step * speed * 1.45) % 1;
    this.position += (this.lane - this.position) * (1 - Math.exp(-13 * step));
    this.lean *= Math.exp(-6 * step);
    this.cooldown = Math.max(0, this.cooldown - step);
    if (this.feedback) {
      this.feedback.duration -= step;
      if (this.feedback.duration <= 0) this.feedback = null;
    }

    this.spawnIn -= step;
    if (this.spawnIn <= 0) {
      this.spawnWave();
      this.spawnIn += Math.max(0.48, 0.92 - this.progress * 0.38);
    }

    for (let index = 0; index < this.entities.length; ) {
      const icon = this.entities[index];
      icon.depth += speed * step;
      const collision = Math.abs(icon.depth - CAR_DEPTH) < 0.055 && Math.abs(icon.lane - this.position) < 0.43;
      if (collision) this.hit(icon.kind);
      if (collision || icon.depth > 1.1) this.entities.splice(index, 1);
      else index += 1;
      if (!this.active) return;
    }
  }

  private spawnWave() {
    const safeLane = LANES[Math.floor(this.random() * LANES.length)];
    const hazardLanes = LANES.filter((lane) => lane !== safeLane);
    const hazardCount = this.progress > 0.45 && this.random() < 0.45 ? 2 : 1;

    for (let count = 0; count < hazardCount; count += 1) {
      const [lane] = hazardLanes.splice(Math.floor(this.random() * hazardLanes.length), 1);
      this.entities.push({ kind: "bug", lane, depth: 0.02 });
    }
    if (this.random() < 0.85) {
      const kind = CODE_ICONS[Math.floor(this.random() * CODE_ICONS.length)];
      this.entities.push({ kind, lane: safeLane, depth: 0.02 });
    }
  }

  private hit(kind: IconKind) {
    if (kind === "bug") {
      if (this.cooldown > 0) return;
      this.lives -= 1;
      this.cooldown = 1.5;
      if (!this.lives) this.phase = "game-over";
    } else {
      this.collected += 1;
    }
    this.feedback = { kind, duration: 0.8 };
  }
}
