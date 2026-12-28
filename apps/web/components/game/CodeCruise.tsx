"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Heart, Pause, Play } from "lucide-react";
import { type KeyboardEvent, useEffect, useId, useRef } from "react";
import { type DriveHud, START_LIVES, type Steering } from "./engine";
import { useCruise } from "./useCruise";
import styles from "./CodeCruise.module.css";

function Stripes() {
  return <span aria-hidden="true" className={styles.stripes} />;
}

function Gauge({ seconds, active }: { seconds: number; active: boolean }) {
  const angle = active ? -78 + (45 - seconds) * 2.45 : -104;
  return (
    <div aria-hidden="true" className={styles.gauge}>
      <svg viewBox="0 0 120 120" className={styles.gaugeFace}>
        <circle cx="60" cy="60" r="54" fill="#0b1018" stroke="#4c6882" strokeWidth="2" />
        <path d="M22 92 A44 44 0 1 1 98 92" fill="none" stroke="#263448" strokeWidth="6" />
        <path d="M22 92 A44 44 0 0 1 88 26" fill="none" stroke="#78c4ef" strokeWidth="3.5" strokeDasharray="3 4" />
        <path d="M91 30 A44 44 0 0 1 98 92" fill="none" stroke="#e7222e" strokeWidth="5" strokeDasharray="3 2" />
        <text x="60" y="82" textAnchor="middle" fill="#f5f5f5" fontFamily="system-ui, sans-serif" fontSize="10" fontWeight="700">RPM</text>
        <text x="60" y="93" textAnchor="middle" fill="#a7adb4" fontFamily="system-ui, sans-serif" fontSize="7">×1000</text>
        <g className={styles.gaugeNeedle} style={{ transform: `rotate(${angle}deg)` }}>
          <path d="M58 64 60 18 62 64Z" fill="#78c4ef" />
          <circle cx="60" cy="60" r="5" fill="#0b1018" stroke="#315e84" strokeWidth="1.5" />
        </g>
      </svg>
    </div>
  );
}

function Scoreboard({ hud }: { hud: DriveHud }) {
  return (
    <dl className={styles.scoreboard} aria-label="Drive statistics">
      <div className={styles.stat}><dt>Score</dt><dd>{hud.score}</dd></div>
      <div className={styles.stat}><dt>Time</dt><dd>00:{String(hud.seconds).padStart(2, "0")}</dd></div>
      <div className={styles.stat}>
        <dt>Lives</dt>
        <dd className={styles.hearts}>
          <span className={styles.visuallyHidden}>{hud.lives} remaining</span>
          {Array.from({ length: START_LIVES }, (_, index) => (
            <Heart key={index} size={16} aria-hidden="true" className={index < hud.lives ? styles.life : styles.lostLife} />
          ))}
        </dd>
      </div>
    </dl>
  );
}

export function CodeCruise() {
  const { act, canvas, canvasSupported, hud } = useCruise();
  const heading = useId();
  const instructions = useId();
  const overlayHeading = useId();
  const gameRegion = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const mainAction = useRef<HTMLButtonElement>(null);
  const priorPhase = useRef(hud.phase);
  const running = hud.phase === "running";
  const counting = hud.phase === "countdown";
  const paused = hud.phase === "paused";
  const finished = hud.phase === "complete" || hud.phase === "game-over";

  useEffect(() => {
    const previous = priorPhase.current;
    if (previous === hud.phase) return;
    priorPhase.current = hud.phase;
    if (previous === "countdown" && running) return;
    const focused = document.activeElement;
    if ((paused || finished) && focused !== document.body && !gameRegion.current?.contains(focused)) return;
    const focusTarget = running || counting ? stage.current : mainAction.current;
    focusTarget?.focus({ preventScroll: true });
  }, [counting, finished, hud.phase, paused, running]);

  function steer(direction: Steering) {
    act((game) => game.steer(direction));
  }

  function pauseOrResume() {
    act((game) => paused ? game.resume() : game.pause());
  }

  function start() {
    act((game) => game.start());
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    if (!(event.target instanceof HTMLElement) || event.target.closest("a, input, select, textarea, [contenteditable]")) return;
    const key = event.key.toLowerCase();

    if ((running || counting || paused) && (key === "escape" || key === "p")) {
      event.preventDefault();
      pauseOrResume();
    } else if (running && (key === "arrowleft" || key === "a" || key === "arrowright" || key === "d")) {
      event.preventDefault();
      steer(key === "arrowleft" || key === "a" ? -1 : 1);
    }
  }

  return (
    <section ref={gameRegion} aria-labelledby={heading} className={styles.game} onKeyDown={onKeyDown}>
      <header className={styles.gameHeader}>
        <div className={styles.hud}>
          <div className={styles.title}>
            <div className={styles.titleRow}>
              <h1 id={heading}>Code &amp; Cruise</h1>
              <Stripes />
            </div>
            <p>Collect code. Dodge bugs.</p>
          </div>
          <Scoreboard hud={hud} />
          <div className={styles.headerActions}>
            <button type="button" className={`${styles.action} ${styles.pause}`} aria-label={paused ? "Resume game" : "Pause game"} disabled={!running && !counting && !paused} onClick={pauseOrResume}>
              {paused ? <Play size={20} aria-hidden="true" /> : <Pause size={20} aria-hidden="true" />}
            </button>
            <Link href="/" className={`${styles.action} ${styles.headerExit}`} aria-label="Exit to Portfolio">
              Exit<span className={styles.exitSuffix}>&nbsp;to Portfolio</span><ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <div className={styles.track}>
        <div ref={stage} className={styles.stage} tabIndex={running || counting ? 0 : -1} role="group" aria-label="Driving area" aria-describedby={instructions}>
          <canvas ref={canvas} className={styles.road} role="img" aria-label="A blue car on a three-lane midnight highway" />
          <Gauge seconds={hud.seconds} active={running || paused} />
          <p id={instructions} className={`${styles.hints} ${running ? styles.hintsVisible : ""}`}>
            <span><kbd><ArrowLeft size={15} aria-label="Left arrow" /></kbd> <kbd><ArrowRight size={15} aria-label="Right arrow" /></kbd> <span>Steer or press A / D</span></span>
            <span><kbd>Esc</kbd> <span>Pause</span></span>
          </p>

          {hud.phase === "ready" && (
            <div className={styles.overlay}>
              <section className={styles.panel} aria-labelledby={overlayHeading}>
                <div className={styles.panelHeading}>
                  <div>
                    <p className={styles.kicker}>45-Second Midnight Run</p>
                    <h2 id={overlayHeading}>Code &amp; Cruise</h2>
                  </div>
                  <Stripes />
                </div>
                <p className={styles.desktopOnly}>Steer across three midnight lanes. Collect <strong className={styles.react}>React</strong>, <strong>JS</strong>, and <strong>&lt;/&gt;</strong> icons for +10 points each, and dodge red bugs. You have 45 seconds and 3 lives.</p>
                <p className={styles.touchCopy}>Tap Left or Right to switch lanes. Collect <strong className={styles.react}>React</strong>, <strong>JS</strong>, and <strong>&lt;/&gt;</strong> icons for +10 points and dodge red bugs. You have 45 seconds and 3 lives.</p>
                <div className={`${styles.instructions} ${styles.desktopOnly}`}>
                  <div><span className={styles.kicker}>Steer</span><span>Left / Right Arrows or A / D</span></div>
                  <div><span className={styles.kicker}>Pause</span><span>Esc, P, or Pause button</span></div>
                </div>
                {!canvasSupported && <p role="alert">This browser couldn’t start the game canvas.</p>}
                <div className={styles.panelActions}>
                  <button type="button" className={`${styles.action} ${styles.primary}`} ref={mainAction} onClick={start} disabled={!canvasSupported}>Start Drive <Play size={16} aria-hidden="true" /></button>
                  <Link href="/" className={styles.action}>Exit to Portfolio</Link>
                </div>
              </section>
            </div>
          )}

          {counting && (
            <div className={`${styles.overlay} ${styles.countdown}`} role="status" aria-live="polite" aria-atomic="true">
              <span className={styles.kicker}>Get Ready</span>
              <span>{hud.countdown}</span>
            </div>
          )}

          {paused && (
            <div className={styles.overlay}>
              <section className={`${styles.panel} ${styles.pausePanel}`} aria-labelledby={overlayHeading}>
                <div className={styles.panelHeading}>
                  <h2 id={overlayHeading}>Drive Paused</h2>
                </div>
                <p>Take a breather or jump right back onto the highway.</p>
                <div className={`${styles.panelActions} ${styles.stackedActions}`}>
                  <button type="button" className={`${styles.action} ${styles.primary}`} ref={mainAction} onClick={pauseOrResume}>Resume</button>
                  <button type="button" className={styles.action} onClick={start}>Restart</button>
                  <Link href="/" className={styles.action}>Exit to Portfolio</Link>
                </div>
              </section>
            </div>
          )}

          {finished && (
            <div className={styles.overlay}>
              <section className={styles.panel} aria-labelledby={overlayHeading}>
                <div className={styles.panelHeading}>
                  <div>
                    <p className={styles.kicker}>{hud.phase === "complete" ? "Time Up" : "Out of Lives"}</p>
                    <h2 id={overlayHeading}>{hud.phase === "complete" ? "Run Complete" : "Game Over"}</h2>
                  </div>
                  <Stripes />
                </div>
                <p>Nice drive. Now explore what I build.</p>
                <dl className={styles.results}>
                  <div className={styles.stat}><dt>Final Score</dt><dd>{hud.score}</dd></div>
                  <div className={styles.stat}><dt>Collected</dt><dd>{hud.collected}</dd></div>
                  <div className={styles.stat}><dt>Lives Left</dt><dd>{hud.lives}</dd></div>
                </dl>
                <div className={styles.panelActions}>
                  <button type="button" className={`${styles.action} ${styles.primary}`} ref={mainAction} onClick={start}>Drive Again</button>
                  <Link href="/projects" className={styles.action}>Explore Projects</Link>
                  <Link href="/" className={`${styles.action} ${styles.desktopOnly}`}>Exit</Link>
                </div>
              </section>
            </div>
          )}
        </div>

        <div className={styles.touch} role="group" aria-label="Touch steering controls">
          <button className={styles.action} type="button" aria-label="Steer left" disabled={!running} onClick={() => steer(-1)}><ChevronLeft size={22} aria-hidden="true" /> Left</button>
          <button className={styles.action} type="button" aria-label="Steer right" disabled={!running} onClick={() => steer(1)}>Right <ChevronRight size={22} aria-hidden="true" /></button>
        </div>
      </div>
    </section>
  );
}
