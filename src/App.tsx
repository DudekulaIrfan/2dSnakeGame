import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronRight,
  Flame,
  Gauge,
  Gamepad2,
  Grid3X3,
  HelpCircle,
  Leaf,
  MousePointer2,
  Pause,
  Play,
  RotateCcw,
  Snowflake,
  Sparkles,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  BOARD_CELLS,
  createFood,
  createInitialSnake,
  drawGame,
  getFillPercentage,
  isBoardFull,
  isOpposite,
  LEVELS,
  LEVELS_PER_THEME,
  moveSnake,
  THEME_ORDER,
  THEMES,
  type Direction,
  type GameStatus,
  type Particle,
  type Point,
} from "./game";
import HowToPlay, { detectGuideDevice, type GuideDevice } from "./HowToPlay";

const BEST_SCORE_KEY = "snake-lab-best-v1";

const KEY_DIRECTIONS: Record<string, Direction> = {
  arrowup: "up",
  w: "up",
  arrowdown: "down",
  s: "down",
  arrowleft: "left",
  a: "left",
  arrowright: "right",
  d: "right",
};

const STATUS_LABELS: Record<GameStatus, string> = {
  ready: "Ready",
  playing: "Playing",
  paused: "Paused",
  gameover: "Game over",
  levelcomplete: "Board filled",
};

const THEME_ICONS = [Leaf, Sun, Sparkles, Snowflake, Flame];

function readBestScore(): number {
  try {
    const stored = Number(window.localStorage.getItem(BEST_SCORE_KEY));
    return Number.isFinite(stored) && stored > 0 ? stored : 0;
  } catch {
    return 0;
  }
}

function formatScore(value: number): string {
  return String(value).padStart(3, "0");
}

function SnakeMark() {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true">
      <path
        d="M11 29.5c-4.2 0-6.5-2.7-6.5-6.1 0-3.8 2.8-6.4 6.8-6.4h13.1c3.4 0 5.4-1.5 5.4-4.1 0-2.3-1.8-3.8-4.5-3.8h-8.1"
        fill="none"
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M9 12.5h.1" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
      <circle cx="29.5" cy="12" r="1.25" fill="currentColor" />
    </svg>
  );
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [levelIndex, setLevelIndex] = useState(0);
  const [status, setStatus] = useState<GameStatus>("ready");
  const [score, setScore] = useState(0);
  const [length, setLength] = useState(3);
  const [fruitCount, setFruitCount] = useState(0);
  const [best, setBest] = useState<number>(readBestScore);
  const [newBest, setNewBest] = useState(false);
  const [gameOverReason, setGameOverReason] = useState<"wall" | "self" | "">("");
  const [showHowTo, setShowHowTo] = useState(false);
  const [guideDevice, setGuideDevice] = useState<GuideDevice>(detectGuideDevice);
  const [soundOn, setSoundOn] = useState(true);

  const levelIndexRef = useRef(0);
  const statusRef = useRef<GameStatus>("ready");
  const snakeRef = useRef<Point[]>(createInitialSnake());
  const foodRef = useRef<Point | null>(createFood(snakeRef.current));
  const directionRef = useRef<Direction>("right");
  const directionQueueRef = useRef<Direction[]>([]);
  const scoreRef = useRef(0);
  const fruitCountRef = useRef(0);
  const particlesRef = useRef<Particle[]>([]);
  const reasonRef = useRef<"wall" | "self" | "">("");
  const bestRef = useRef(best);
  const soundOnRef = useRef(true);
  const canvasSizeRef = useRef(600);
  const audioContextRef = useRef<AudioContext | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const guideResumeRef = useRef(false);

  const currentLevel = LEVELS[levelIndex] ?? LEVELS[0];
  const currentTheme = currentLevel.theme;
  const currentThemeLevels = LEVELS.filter((level) => level.themeId === currentTheme.id);
  const fillPercentage = getFillPercentage(length);
  const isLastLevel = levelIndex === LEVELS.length - 1;

  const themeStyle = {
    "--game-accent": currentTheme.accent,
    "--game-accent-soft": `${currentTheme.accent}18`,
    "--game-board": currentTheme.board,
    "--game-board-alt": currentTheme.boardAlt,
  } as CSSProperties;

  const syncUI = useCallback(() => {
    setLevelIndex(levelIndexRef.current);
    setStatus(statusRef.current);
    setScore(scoreRef.current);
    setLength(snakeRef.current.length);
    setFruitCount(fruitCountRef.current);
    setGameOverReason(reasonRef.current);
  }, []);

  const updateBest = useCallback((value: number) => {
    if (value <= bestRef.current) return;
    bestRef.current = value;
    setBest(value);
    setNewBest(true);
    try {
      window.localStorage.setItem(BEST_SCORE_KEY, String(value));
    } catch {
      // The game still works when browser storage is unavailable.
    }
  }, []);

  const playTone = useCallback((kind: "eat" | "gameover" | "level" | "start") => {
    if (!soundOnRef.current) return;
    try {
      if (!audioContextRef.current) audioContextRef.current = new AudioContext();
      const audio = audioContextRef.current;
      if (audio.state === "suspended") void audio.resume();
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const now = audio.currentTime;
      const settings = kind === "gameover"
        ? { from: 220, to: 90, duration: 0.28 }
        : kind === "level"
          ? { from: 440, to: 880, duration: 0.25 }
          : kind === "eat"
            ? { from: 520, to: 760, duration: 0.09 }
            : { from: 330, to: 520, duration: 0.12 };
      oscillator.type = kind === "gameover" ? "sawtooth" : "sine";
      oscillator.frequency.setValueAtTime(settings.from, now);
      oscillator.frequency.exponentialRampToValueAtTime(settings.to, now + settings.duration);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.065, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + settings.duration);
      oscillator.connect(gain);
      gain.connect(audio.destination);
      oscillator.start(now);
      oscillator.stop(now + settings.duration);
    } catch {
      // Audio is optional and should never interrupt gameplay.
    }
  }, []);

  const spawnFood = useCallback(() => {
    foodRef.current = createFood(snakeRef.current);
  }, []);

  const createParticles = useCallback((point: Point) => {
    const theme = LEVELS[levelIndexRef.current].theme;
    const colors = [theme.particle, theme.food, theme.foodSecondary];
    const burst: Particle[] = Array.from({ length: 14 }, (_, index) => ({
      x: point.x + 0.5,
      y: point.y + 0.5,
      vx: (Math.random() - 0.5) * 5,
      vy: (Math.random() - 0.5) * 5,
      life: 1,
      size: 0.045 + Math.random() * 0.045,
      color: colors[index % colors.length],
    }));
    particlesRef.current = [...particlesRef.current, ...burst].slice(-90);
  }, []);

  const resetGame = useCallback((index: number, autoStart = false) => {
    const safeIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    levelIndexRef.current = safeIndex;
    snakeRef.current = createInitialSnake();
    directionRef.current = "right";
    directionQueueRef.current = [];
    scoreRef.current = 0;
    fruitCountRef.current = 0;
    particlesRef.current = [];
    reasonRef.current = "";
    foodRef.current = null;
    spawnFood();
    statusRef.current = autoStart ? "playing" : "ready";
    setNewBest(false);
    syncUI();
  }, [spawnFood, syncUI]);

  const startGame = useCallback(() => {
    resetGame(levelIndexRef.current, true);
    playTone("start");
  }, [playTone, resetGame]);

  const resumeGame = useCallback(() => {
    if (statusRef.current !== "paused") return;
    statusRef.current = "playing";
    syncUI();
    playTone("start");
  }, [playTone, syncUI]);

  const togglePause = useCallback(() => {
    if (statusRef.current === "playing") statusRef.current = "paused";
    else if (statusRef.current === "paused") statusRef.current = "playing";
    else return;
    syncUI();
  }, [syncUI]);

  const selectLevel = useCallback((index: number) => {
    if (index === levelIndexRef.current) return;
    resetGame(index);
  }, [resetGame]);

  const selectTheme = useCallback((themeIndex: number) => {
    const themeId = THEME_ORDER[themeIndex];
    if (!themeId) return;
    const nextIndex = LEVELS.findIndex((level) => level.themeId === themeId);
    if (nextIndex >= 0) selectLevel(nextIndex);
  }, [selectLevel]);

  const nextLevel = useCallback(() => {
    const next = (levelIndexRef.current + 1) % LEVELS.length;
    resetGame(next, true);
    playTone("level");
  }, [playTone, resetGame]);

  const endGame = useCallback((reason: "wall" | "self") => {
    if (statusRef.current !== "playing") return;
    statusRef.current = "gameover";
    reasonRef.current = reason;
    updateBest(scoreRef.current);
    syncUI();
    playTone("gameover");
  }, [playTone, syncUI, updateBest]);

  const completeLevel = useCallback(() => {
    if (statusRef.current !== "playing") return;
    statusRef.current = "levelcomplete";
    foodRef.current = null;
    updateBest(scoreRef.current);
    syncUI();
    playTone("level");
  }, [playTone, syncUI, updateBest]);

  const stepGame = useCallback(() => {
    if (statusRef.current !== "playing") return;
    if (isBoardFull(snakeRef.current)) {
      completeLevel();
      return;
    }

    const queuedDirection = directionQueueRef.current.shift();
    if (queuedDirection) directionRef.current = queuedDirection;
    const currentFood = foodRef.current;
    if (!currentFood) {
      spawnFood();
      return;
    }

    const result = moveSnake(snakeRef.current, directionRef.current, currentFood);
    if (result.type === "wall") {
      endGame("wall");
      return;
    }
    if (result.type === "self") {
      endGame("self");
      return;
    }
    if (result.type === "full") {
      completeLevel();
      return;
    }

    snakeRef.current = result.snake;
    if (result.foodEaten) {
      // Normal snake growth: exactly one new segment per fruit.
      scoreRef.current += 10;
      fruitCountRef.current += 1;
      createParticles(result.foodEaten);

      if (isBoardFull(snakeRef.current)) {
        foodRef.current = null;
        completeLevel();
      } else {
        spawnFood();
        updateBest(scoreRef.current);
        syncUI();
        playTone("eat");
      }
    }
  }, [completeLevel, createParticles, endGame, playTone, spawnFood, syncUI, updateBest]);

  const queueDirection = useCallback((direction: Direction) => {
    if (statusRef.current !== "playing") return;
    const queue = directionQueueRef.current;
    const lastDirection = queue.length > 0 ? queue[queue.length - 1] : directionRef.current;
    if (direction === lastDirection || isOpposite(direction, lastDirection)) return;
    if (queue.length < 2) queue.push(direction);
  }, []);

  const openHowTo = useCallback(() => {
    const wasPlaying = statusRef.current === "playing";
    guideResumeRef.current = wasPlaying;
    if (wasPlaying) {
      statusRef.current = "paused";
      syncUI();
    }
    setGuideDevice(detectGuideDevice());
    setShowHowTo(true);
  }, [syncUI]);

  const closeHowTo = useCallback(() => {
    setShowHowTo(false);
    if (guideResumeRef.current && statusRef.current === "paused") {
      statusRef.current = "playing";
      syncUI();
    }
    guideResumeRef.current = false;
  }, [syncUI]);

  const toggleSound = useCallback(() => {
    const next = !soundOnRef.current;
    soundOnRef.current = next;
    setSoundOn(next);
    if (next) playTone("eat");
  }, [playTone]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointerStartRef.current = { x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const start = pointerStartRef.current;
    pointerStartRef.current = null;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) queueDirection(dx > 0 ? "right" : "left");
    else queueDirection(dy > 0 ? "down" : "up");
  };

  // Keyboard controls work anywhere on the page, including after starting with a button.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (showHowTo) {
        if (event.key === "Escape") {
          event.preventDefault();
          closeHowTo();
        }
        return;
      }

      const direction = KEY_DIRECTIONS[event.key.toLowerCase()];
      if (direction) {
        event.preventDefault();
        queueDirection(direction);
        return;
      }

      if (event.code === "Space") {
        event.preventDefault();
        if (statusRef.current === "playing" || statusRef.current === "paused") togglePause();
        else if (statusRef.current === "levelcomplete") nextLevel();
        else startGame();
      } else if (event.key.toLowerCase() === "r") {
        event.preventDefault();
        startGame();
      } else if (event.key === "Escape" && (statusRef.current === "playing" || statusRef.current === "paused")) {
        togglePause();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [closeHowTo, nextLevel, queueDirection, showHowTo, startGame, togglePause]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden && statusRef.current === "playing") {
        statusRef.current = "paused";
        syncUI();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [syncUI]);

  // One animation loop handles both smooth drawing and fixed-step snake movement.
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let animationFrame = 0;
    let previousTime = performance.now();
    let accumulator = 0;
    let observer: ResizeObserver | null = null;
    const board = canvas.parentElement;

    const resize = () => {
      const rect = (board ?? canvas).getBoundingClientRect();
      const size = Math.max(1, rect.width || rect.height);
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const pixelSize = Math.max(1, Math.round(size * ratio));
      if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
        canvas.width = pixelSize;
        canvas.height = pixelSize;
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      canvasSizeRef.current = size;
    };

    resize();
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(resize);
      observer.observe(board ?? canvas);
    } else {
      window.addEventListener("resize", resize);
    }

    const frame = (now: number) => {
      const delta = Math.min(now - previousTime, 100);
      previousTime = now;

      if (statusRef.current === "playing") {
        accumulator += delta;
        const speed = LEVELS[levelIndexRef.current].speed;
        let steps = 0;
        while (accumulator >= speed && steps < 4 && statusRef.current === "playing") {
          accumulator -= speed;
          stepGame();
          steps += 1;
        }
      } else {
        accumulator = 0;
      }

      const particleDelta = delta / 1000;
      particlesRef.current = particlesRef.current
        .map((particle) => ({
          ...particle,
          x: particle.x + particle.vx * particleDelta,
          y: particle.y + particle.vy * particleDelta,
          life: particle.life - delta / 850,
        }))
        .filter((particle) => particle.life > 0);

      const level = LEVELS[levelIndexRef.current];
      drawGame(context, canvasSizeRef.current, {
        snake: snakeRef.current,
        food: foodRef.current,
        direction: directionRef.current,
        theme: level.theme,
        particles: particlesRef.current,
        time: now,
      });
      animationFrame = requestAnimationFrame(frame);
    };

    animationFrame = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(animationFrame);
      observer?.disconnect();
      if (!observer) window.removeEventListener("resize", resize);
    };
  }, [stepGame]);

  const renderBoardOverlay = () => {
    if (status === "playing") return null;

    if (status === "ready") {
      return (
        <div className="board-overlay">
          <div className="overlay-emblem"><Gamepad2 size={25} /></div>
          <span className="overlay-kicker">{currentTheme.name} · Level {currentLevel.levelNumber}</span>
          <h2>Fill the board.</h2>
          <p>Eat fruit to grow. <strong>No fruit limit</strong> — keep going until all {BOARD_CELLS} squares are yours.</p>
          <div className="overlay-meta">
            <span><Gauge size={14} /> {currentLevel.pace} pace</span>
            <span><Grid3X3 size={14} /> {BOARD_CELLS} squares</span>
          </div>
          <button className="primary-button" type="button" onClick={startGame}>
            <Play size={17} fill="currentColor" /> Start {currentLevel.name}
          </button>
          <span className="overlay-footnote desktop-footnote">Space to start · arrows or WASD to steer</span>
          <span className="overlay-footnote mobile-footnote">Start, then swipe or tap the direction pad</span>
        </div>
      );
    }

    if (status === "paused") {
      return (
        <div className="board-overlay">
          <div className="overlay-emblem"><Pause size={24} /></div>
          <span className="overlay-kicker">Take a breath</span>
          <h2>Paused</h2>
          <p>Your snake is safe right where you left it.</p>
          <div className="overlay-actions">
            <button className="primary-button" type="button" onClick={resumeGame}>
              <Play size={17} fill="currentColor" /> Resume
            </button>
            <button className="secondary-button" type="button" onClick={startGame}>
              <RotateCcw size={16} /> Restart
            </button>
          </div>
        </div>
      );
    }

    if (status === "gameover") {
      return (
        <div className="board-overlay">
          <div className="overlay-emblem danger"><X size={25} /></div>
          <span className="overlay-kicker">Run ended</span>
          <h2>Game over</h2>
          <p>{gameOverReason === "wall" ? "You bumped into the wall." : "You crossed your own path."}</p>
          <div className="overlay-score">
            <span>Score <strong>{score}</strong></span>
            <span>Length <strong>{length}</strong></span>
            <span>Best <strong>{best}</strong></span>
          </div>
          {newBest && <div className="new-best"><Trophy size={15} /> New personal best!</div>}
          <button className="primary-button" type="button" onClick={startGame}>
            <RotateCcw size={17} /> Try again
          </button>
          <span className="overlay-footnote">Press R for a quick restart</span>
        </div>
      );
    }

    const nextLevelInfo = LEVELS[(levelIndex + 1) % LEVELS.length];
    return (
      <div className="board-overlay level-complete-overlay">
        <div className="overlay-emblem trophy"><Trophy size={26} /></div>
        <span className="overlay-kicker">100% board filled</span>
        <h2>{isLastLevel ? "All worlds filled!" : "Board filled!"}</h2>
        <p>
          {isLastLevel
            ? "Every square in every world is yours. That was a legendary run."
            : `Next up: ${nextLevelInfo.theme.name} · ${nextLevelInfo.name}.`}
        </p>
        <div className="overlay-score">
          <span>Score <strong>{score}</strong></span>
          <span>Length <strong>{length}</strong></span>
          <span>Best <strong>{best}</strong></span>
        </div>
        {newBest && <div className="new-best"><Trophy size={15} /> New personal best!</div>}
        <button className="primary-button" type="button" onClick={nextLevel}>
          {isLastLevel ? "Play again" : "Next level"} <ChevronRight size={17} />
        </button>
        <button className="text-button" type="button" onClick={startGame}>Replay this level</button>
      </div>
    );
  };

  return (
    <div className="app" style={themeStyle}>
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"><SnakeMark /></div>
          <div>
            <div className="brand-name">snake<span>lab</span></div>
            <div className="brand-tagline">Five worlds. One very long snake.</div>
          </div>
        </div>
        <div className="top-actions">
          <button
            className="icon-button sound-button"
            type="button"
            onClick={toggleSound}
            aria-label={soundOn ? "Mute sound" : "Turn sound on"}
            title={soundOn ? "Mute sound" : "Turn sound on"}
          >
            {soundOn ? <Volume2 size={19} /> : <VolumeX size={19} />}
          </button>
          <button className="howto-button" type="button" onClick={openHowTo}>
            <HelpCircle size={18} /> <span>How to play</span>
          </button>
        </div>
      </header>

      <main className="workspace">
        <aside className="level-panel">
          <div className="panel-heading">
            <span className="eyebrow">Game setup</span>
            <span className="level-count">15 levels</span>
          </div>
          <h2>Choose your world.</h2>
          <p className="panel-description">Five themes. Three different speeds in each world.</p>

          <div className="theme-list" role="group" aria-label="Choose a theme">
            {THEME_ORDER.map((themeId, themeIndex) => {
              const theme = THEMES[themeId];
              const Icon = THEME_ICONS[themeIndex];
              const active = theme.id === currentTheme.id;
              return (
                <button
                  className={`theme-card${active ? " active" : ""}`}
                  type="button"
                  key={theme.id}
                  onClick={() => selectTheme(themeIndex)}
                  aria-pressed={active}
                  style={active ? { borderColor: theme.accent, background: `${theme.accent}12` } : undefined}
                >
                  <span
                    className="theme-orb"
                    style={{ background: `linear-gradient(135deg, ${theme.snake[0]}, ${theme.snake[2]})` }}
                  >
                    <Icon size={17} />
                  </span>
                  <span className="theme-card-copy">
                    <strong>{theme.name}</strong>
                    <small>3 speed levels</small>
                  </span>
                  <span className="theme-active-indicator">{active && <span />}</span>
                </button>
              );
            })}
          </div>

          <div className="level-picker">
            <div className="level-picker-heading"><span>{currentTheme.name} levels</span><span>Speed</span></div>
            <div className="level-list">
              {currentThemeLevels.map((level) => {
                const active = level.id === currentLevel.id;
                return (
                  <button
                    className={`level-card${active ? " active" : ""}`}
                    type="button"
                    key={level.id}
                    onClick={() => selectLevel(LEVELS.findIndex((item) => item.id === level.id))}
                    aria-pressed={active}
                    style={active ? { borderColor: currentTheme.accent, background: `${currentTheme.accent}12` } : undefined}
                  >
                    <span className="level-number">{level.levelNumber}</span>
                    <span className="level-card-copy">
                      <strong>{level.name}</strong>
                      <small>{level.pace} pace</small>
                    </span>
                    <span className="speed-value">
                      <Gauge size={13} />
                      {(1000 / level.speed).toFixed(1)}<small>cells/s</small>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="panel-tip">
            <Sparkles size={17} />
            <div><strong>Goal: fill the board</strong><p>Every fruit adds one segment. There is no fruit limit.</p></div>
          </div>
        </aside>

        <section className="game-column">
          <div className="mobile-level-picker">
            <div className="mobile-picker-heading"><span>Choose world & speed</span><span>{currentLevel.pace}</span></div>
            <div className="mobile-theme-list" role="group" aria-label="Choose a theme">
              {THEME_ORDER.map((themeId, themeIndex) => {
                const theme = THEMES[themeId];
                const Icon = THEME_ICONS[themeIndex];
                const active = theme.id === currentTheme.id;
                return (
                  <button
                    className={active ? "active" : ""}
                    type="button"
                    key={theme.id}
                    onClick={() => selectTheme(themeIndex)}
                    aria-pressed={active}
                    style={active ? { borderColor: theme.accent, color: theme.accent } : undefined}
                  >
                    <Icon size={14} /> {theme.name}
                  </button>
                );
              })}
            </div>
            <div className="mobile-level-options" role="group" aria-label={`Choose a ${currentTheme.name} level`}>
              {currentThemeLevels.map((level) => {
                const active = level.id === currentLevel.id;
                return (
                  <button
                    className={active ? "active" : ""}
                    type="button"
                    key={level.id}
                    onClick={() => selectLevel(LEVELS.findIndex((item) => item.id === level.id))}
                    aria-pressed={active}
                    style={active ? { borderColor: currentTheme.accent, background: `${currentTheme.accent}18` } : undefined}
                  >
                    <span>Level {level.levelNumber}</span>
                    <strong>{level.name}</strong>
                    <small>{level.pace}</small>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="game-card">
            <div className="game-card-header">
              <div>
                <span className="eyebrow">{currentTheme.name} <span className="eyebrow-dot">·</span> Level {currentLevel.levelNumber} of {LEVELS_PER_THEME}</span>
                <h1>{currentLevel.name}</h1>
                <p>{currentLevel.description}</p>
              </div>
              <div className={`status-badge ${status}`}>
                <span /> {STATUS_LABELS[status]}
              </div>
            </div>

            <div className="stats-row">
              <div className="stat score-stat">
                <span>Score</span>
                <strong>{formatScore(score)}</strong>
              </div>
              <div className="stat">
                <span>Best {newBest && <em>new!</em>}</span>
                <strong>{formatScore(best)}</strong>
              </div>
              <div className="stat">
                <span>Snake length</span>
                <strong>{length}<small> / {BOARD_CELLS}</small></strong>
              </div>
            </div>

            <div
              className="board-wrap"
              style={{ borderColor: `${currentTheme.accent}55`, boxShadow: `0 0 42px ${currentTheme.accent}12` }}
            >
              <canvas
                ref={canvasRef}
                tabIndex={0}
                aria-label={`${currentTheme.name} ${currentLevel.name} snake game board`}
                onPointerDown={handlePointerDown}
                onPointerUp={handlePointerUp}
                onPointerCancel={() => { pointerStartRef.current = null; }}
              />
              {renderBoardOverlay()}
            </div>

            <div className="game-progress">
              <div><span><Grid3X3 size={14} /> Board fill</span><strong>{Math.round(fillPercentage)}%</strong></div>
              <div className="progress-track"><span style={{ width: `${fillPercentage}%` }} /></div>
              <div className="progress-caption">
                <span>{length} / {BOARD_CELLS} segments</span>
                <span>{fruitCount} fruit{fruitCount === 1 ? "" : "s"} eaten</span>
              </div>
            </div>

            <div className="game-bottom">
              <div className="desktop-hint">
                <span className="key-group"><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd></span>
                <span>or WASD</span>
                <span className="hint-divider" />
                <span><MousePointer2 size={14} /> Swipe on touch screens</span>
              </div>
              <div className="action-buttons">
                <button
                  className="secondary-button compact-button"
                  type="button"
                  onClick={togglePause}
                  disabled={status === "ready" || status === "gameover" || status === "levelcomplete"}
                >
                  {status === "paused" ? <Play size={16} /> : <Pause size={16} />}
                  {status === "paused" ? "Resume" : "Pause"}
                </button>
                <button className="secondary-button compact-button" type="button" onClick={startGame}>
                  <RotateCcw size={16} /> Restart
                </button>
              </div>
            </div>
          </div>

          <div className="touch-controls" aria-label="Mobile direction controls">
            <button className="touch-button up" type="button" onClick={() => queueDirection("up")} aria-label="Move up"><ArrowUp size={23} /></button>
            <button className="touch-button left" type="button" onClick={() => queueDirection("left")} aria-label="Move left"><ArrowLeft size={23} /></button>
            <span className="pad-center"><Gamepad2 size={19} /></span>
            <button className="touch-button right" type="button" onClick={() => queueDirection("right")} aria-label="Move right"><ArrowRight size={23} /></button>
            <button className="touch-button down" type="button" onClick={() => queueDirection("down")} aria-label="Move down"><ArrowDown size={23} /></button>
          </div>
          <div className="mobile-tip"><MousePointer2 size={14} /> Swipe the board or use the pad to steer</div>
        </section>
      </main>

      <footer className="footer">
        <span>snake lab <span>·</span> eat, grow, fill the board</span>
        <span>5 worlds <span>·</span> 15 levels <span>·</span> endless fruit</span>
      </footer>

      {showHowTo && (
        <HowToPlay
          device={guideDevice}
          onDeviceChange={setGuideDevice}
          onClose={closeHowTo}
        />
      )}
    </div>
  );
}
