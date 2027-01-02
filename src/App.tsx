import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type TouchEvent as ReactTouchEvent,
} from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronRight,
  HelpCircle,
  Gamepad2,
  Flame,
  Leaf,
  MousePointer2,
  Pause,
  Play,
  RotateCcw,
  Snowflake,
  Sparkles,
  Sun,
  Target,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  createFood,
  createInitialSnake,
  DIRECTION_VECTORS,
  drawGame,
  GRID_SIZE,
  isOpposite,
  LEVELS,
  type Direction,
  type GameStatus,
  type Particle,
  type Point,
} from "./game";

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
  levelcomplete: "Cleared",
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

function HowToPlay({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="howto-modal" role="dialog" aria-modal="true" aria-labelledby="howto-title">
        <div className="modal-header">
          <div>
            <span className="eyebrow">Field guide · 60 seconds</span>
            <h2 id="howto-title">How to play</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close how to play">
            <X size={20} />
          </button>
        </div>
        <p className="modal-intro">Keep it simple. Eat, grow, and give yourself plenty of room to turn.</p>

        <div className="guide-grid">
          <article className="guide-step">
            <div className="guide-visual key-reference" aria-hidden="true">
              <span />
              <kbd>↑</kbd>
              <span />
              <kbd>←</kbd>
              <kbd>↓</kbd>
              <kbd>→</kbd>
            </div>
            <span className="step-number">01</span>
            <h3>Steer your snake</h3>
            <p>Use arrow keys or WASD. On mobile, swipe the board or tap the direction pad.</p>
          </article>

          <article className="guide-step">
            <div className="guide-visual food-reference" aria-hidden="true">
              <span className="reference-food" />
              <span className="reference-spark">✦</span>
              <span className="reference-orbit" />
            </div>
            <span className="step-number">02</span>
            <h3>Grab the glow</h3>
            <p>Fruit grows your snake and scores points. Golden fruit is a little bonus.</p>
          </article>

          <article className="guide-step">
            <div className="guide-visual path-reference" aria-hidden="true">
              <svg viewBox="0 0 140 82">
                <path d="M17 63H58V22H116" fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="116" cy="22" r="7" fill="currentColor" />
                <circle cx="116" cy="22" r="2.5" fill="#17251f" />
                <path d="M17 63H58V22H116" fill="none" stroke="rgba(255,255,255,.22)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span className="step-number">03</span>
            <h3>Mind your tail</h3>
            <p>Avoid the walls and your own body. Clear the fruit goal to reach the next world.</p>
          </article>
        </div>

        <div className="hint-box">
          <Sparkles size={19} />
          <div>
            <strong>A tiny hint</strong>
            <p>Look one square ahead, then plan two turns. You do not need to chase every fruit at once.</p>
          </div>
        </div>

        <div className="modal-footer">
          <span className="keyboard-note"><kbd>Space</kbd> pause <span>·</span> <kbd>R</kbd> restart</span>
          <button className="primary-button" type="button" onClick={onClose}>
            Got it, let&apos;s play <ChevronRight size={17} />
          </button>
        </div>
      </section>
    </div>
  );
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [levelIndex, setLevelIndex] = useState(0);
  const [status, setStatus] = useState<GameStatus>("ready");
  const [score, setScore] = useState(0);
  const [length, setLength] = useState(3);
  const [foodEaten, setFoodEaten] = useState(0);
  const [best, setBest] = useState<number>(readBestScore);
  const [newBest, setNewBest] = useState(false);
  const [gameOverReason, setGameOverReason] = useState("");
  const [showHowTo, setShowHowTo] = useState(false);
  const [soundOn, setSoundOn] = useState(true);

  const levelIndexRef = useRef(0);
  const statusRef = useRef<GameStatus>("ready");
  const snakeRef = useRef<Point[]>(createInitialSnake());
  const foodRef = useRef<Point | null>(createFood(snakeRef.current));
  const foodBonusRef = useRef(false);
  const directionRef = useRef<Direction>("right");
  const directionQueueRef = useRef<Direction[]>([]);
  const scoreRef = useRef(0);
  const foodEatenRef = useRef(0);
  const particlesRef = useRef<Particle[]>([]);
  const reasonRef = useRef("");
  const bestRef = useRef(best);
  const soundOnRef = useRef(true);
  const canvasSizeRef = useRef(600);
  const audioContextRef = useRef<AudioContext | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const howToResumeRef = useRef(false);

  const currentLevel = LEVELS[levelIndex];
  const themeStyle = {
    "--game-accent": currentLevel.theme.accent,
    "--game-board": currentLevel.theme.board,
  } as CSSProperties;
  const progress = Math.min(100, (foodEaten / currentLevel.target) * 100);
  const isLastLevel = levelIndex === LEVELS.length - 1;

  const syncUI = useCallback(() => {
    setLevelIndex(levelIndexRef.current);
    setStatus(statusRef.current);
    setScore(scoreRef.current);
    setLength(snakeRef.current.length);
    setFoodEaten(foodEatenRef.current);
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
      // The game still works when storage is unavailable.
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
      // Audio is a nice-to-have; gameplay should never depend on it.
    }
  }, []);

  const spawnFood = useCallback(() => {
    const nextFood = createFood(snakeRef.current);
    foodRef.current = nextFood;
    foodBonusRef.current = Boolean(nextFood && foodEatenRef.current > 1 && Math.random() < 0.16);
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
    foodEatenRef.current = 0;
    foodBonusRef.current = false;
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
    resetGame(index);
  }, [resetGame]);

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
    updateBest(scoreRef.current);
    syncUI();
    playTone("level");
  }, [playTone, syncUI, updateBest]);

  const stepGame = useCallback(() => {
    if (statusRef.current !== "playing") return;

    const queuedDirection = directionQueueRef.current.shift();
    if (queuedDirection) directionRef.current = queuedDirection;
    const vector = DIRECTION_VECTORS[directionRef.current];
    const head = snakeRef.current[0];
    const nextHead = { x: head.x + vector.x, y: head.y + vector.y };
    const currentFood = foodRef.current;
    const willEat = Boolean(
      currentFood && currentFood.x === nextHead.x && currentFood.y === nextHead.y,
    );

    if (
      nextHead.x < 0 || nextHead.x >= GRID_SIZE ||
      nextHead.y < 0 || nextHead.y >= GRID_SIZE
    ) {
      endGame("wall");
      return;
    }

    // Moving into the cell the tail is leaving is safe when not eating.
    const bodyToCheck = willEat ? snakeRef.current : snakeRef.current.slice(0, -1);
    if (bodyToCheck.some((segment) => segment.x === nextHead.x && segment.y === nextHead.y)) {
      endGame("self");
      return;
    }

    snakeRef.current.unshift(nextHead);
    if (willEat && currentFood) {
      scoreRef.current += foodBonusRef.current ? 25 : 10;
      foodEatenRef.current += 1;
      createParticles(currentFood);
      spawnFood();
      updateBest(scoreRef.current);
      syncUI();
      playTone("eat");
      if (foodEatenRef.current >= LEVELS[levelIndexRef.current].target) completeLevel();
    } else {
      snakeRef.current.pop();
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
    howToResumeRef.current = statusRef.current === "playing";
    if (statusRef.current === "playing") {
      statusRef.current = "paused";
      syncUI();
    }
    setShowHowTo(true);
  }, [syncUI]);

  const closeHowTo = useCallback(() => {
    setShowHowTo(false);
    if (howToResumeRef.current && statusRef.current === "paused") {
      statusRef.current = "playing";
      syncUI();
    }
    howToResumeRef.current = false;
  }, [syncUI]);

  const toggleSound = useCallback(() => {
    const next = !soundOnRef.current;
    soundOnRef.current = next;
    setSoundOn(next);
    if (next) playTone("eat");
  }, [playTone]);

  const handleTouchStart = (event: ReactTouchEvent<HTMLCanvasElement>) => {
    const touch = event.touches[0];
    if (touch) touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event: ReactTouchEvent<HTMLCanvasElement>) => {
    const start = touchStartRef.current;
    const touch = event.changedTouches[0];
    touchStartRef.current = null;
    if (!start || !touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) queueDirection(dx > 0 ? "right" : "left");
    else queueDirection(dy > 0 ? "down" : "up");
  };

  // Keyboard controls live outside the canvas so the game is easy to pick up.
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
      } else if (event.key === "Escape" && statusRef.current === "playing") {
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

  // A single animation loop keeps rendering smooth and the simulation in sync.
  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    let animationFrame = 0;
    let previousTime = performance.now();
    let accumulator = 0;
    let observer: ResizeObserver | null = null;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const size = Math.max(1, rect.width);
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
      observer.observe(canvas);
    } else {
      window.addEventListener("resize", resize);
    }

    const frame = (now: number) => {
      const delta = Math.min(now - previousTime, 100);
      previousTime = now;

      if (statusRef.current === "playing") {
        accumulator += delta;
        const level = LEVELS[levelIndexRef.current];
        const speed = Math.max(55, level.speed - foodEatenRef.current * 2);
        let steps = 0;
        while (accumulator >= speed && steps < 3 && statusRef.current === "playing") {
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

      drawGame(context, canvasSizeRef.current, {
        snake: snakeRef.current,
        food: foodRef.current,
        foodBonus: foodBonusRef.current,
        direction: directionRef.current,
        theme: LEVELS[levelIndexRef.current].theme,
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
          <span className="overlay-kicker">Level {String(levelIndex + 1).padStart(2, "0")} · {currentLevel.theme.name}</span>
          <h2>Ready to slither?</h2>
          <p>Eat {currentLevel.target} fruits to clear <strong>{currentLevel.name}</strong>.<br />Golden fruit is worth extra.</p>
          <button className="primary-button" type="button" onClick={startGame}>
            <Play size={17} fill="currentColor" /> Start game
          </button>
          <span className="overlay-footnote">Swipe or use the direction pad on mobile</span>
        </div>
      );
    }

    if (status === "paused") {
      return (
        <div className="board-overlay">
          <div className="overlay-emblem"><Pause size={24} /></div>
          <span className="overlay-kicker">Take a breath</span>
          <h2>Paused</h2>
          <p>Your run is right where you left it.</p>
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

    return (
      <div className="board-overlay level-complete-overlay">
        <div className="overlay-emblem trophy"><Trophy size={26} /></div>
        <span className="overlay-kicker">Level cleared</span>
        <h2>{isLastLevel ? "You did it!" : "Nice slithering!"}</h2>
        <p>{isLastLevel ? "Every world conquered. That was a beautiful run." : `${currentLevel.name} is complete. A new world is waiting.`}</p>
        <div className="overlay-score">
          <span>Score <strong>{score}</strong></span>
          <span>Best <strong>{best}</strong></span>
        </div>
        {newBest && <div className="new-best"><Trophy size={15} /> New personal best!</div>}
        <button className="primary-button" type="button" onClick={nextLevel}>
          {isLastLevel ? "Play from the start" : "Next level"} <ChevronRight size={17} />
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
            <div className="brand-tagline">A little arcade. A lot of slither.</div>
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
            <span className="eyebrow">Choose your challenge</span>
            <span className="level-count">05 worlds</span>
          </div>
          <h2>Pick a world.</h2>
          <p className="panel-description">New colors, new pace, same little snake.</p>
          <div className="level-list">
            {LEVELS.map((level, index) => {
              const Icon = THEME_ICONS[index];
              const active = index === levelIndex;
              return (
                <button
                  className={`level-card${active ? " active" : ""}`}
                  type="button"
                  key={level.name}
                  onClick={() => selectLevel(index)}
                  aria-pressed={active}
                  style={active ? { borderColor: level.theme.accent, background: `${level.theme.accent}12` } : undefined}
                >
                  <span
                    className="level-orb"
                    style={{ background: `linear-gradient(135deg, ${level.theme.snake[0]}, ${level.theme.snake[2]})` }}
                  >
                    <Icon size={17} />
                  </span>
                  <span className="level-card-copy">
                    <strong>{level.name}</strong>
                    <small>{level.target} fruits <span>·</span> {level.pace}</small>
                  </span>
                  <span className="level-card-number" style={{ color: level.theme.accent }}>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="panel-progress">
            <div><span>Current world</span><strong>{foodEaten}/{currentLevel.target}</strong></div>
            <div className="panel-progress-track"><span style={{ width: `${progress}%` }} /></div>
          </div>
          <div className="panel-tip">
            <Sparkles size={17} />
            <div><strong>Small hint</strong><p>Plan two turns ahead. Your tail needs room, too.</p></div>
          </div>
        </aside>

        <section className="game-column">
          <div className="game-card">
            <div className="game-card-header">
              <div>
                <span className="eyebrow">Level {String(levelIndex + 1).padStart(2, "0")} <span className="eyebrow-dot">·</span> {currentLevel.theme.name}</span>
                <h1>{currentLevel.name}</h1>
                <p>{currentLevel.tagline}</p>
              </div>
              <div className={`status-badge ${status}`}>
                <span /> {STATUS_LABELS[status]}
              </div>
            </div>

            <div className="stats-row">
              <div className="stat score-stat">
                <span>Score</span>
                <strong>{String(score).padStart(3, "0")}</strong>
              </div>
              <div className="stat">
                <span>Best {newBest && <em>new!</em>}</span>
                <strong>{String(best).padStart(3, "0")}</strong>
              </div>
              <div className="stat">
                <span>Length</span>
                <strong>{length}</strong>
              </div>
            </div>

            <div
              className="board-wrap"
              style={{ borderColor: `${currentLevel.theme.accent}55`, boxShadow: `0 0 42px ${currentLevel.theme.accent}12` }}
            >
              <canvas
                ref={canvasRef}
                aria-label={`${currentLevel.name} snake game board`}
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                onTouchCancel={() => { touchStartRef.current = null; }}
              />
              {renderBoardOverlay()}
            </div>

            <div className="game-progress">
              <div><span><Target size={14} /> Food goal</span><strong>{foodEaten} / {currentLevel.target}</strong></div>
              <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>
            </div>

            <div className="game-bottom">
              <div className="desktop-hint">
                <span className="key-group"><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd></span>
                <span>or WASD</span>
                <span className="hint-divider" />
                <span><MousePointer2 size={14} /> Swipe on mobile</span>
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
        <span>snake lab <span>·</span> eat, grow, repeat</span>
        <span>Five worlds. Endless high scores.</span>
      </footer>

      {showHowTo && <HowToPlay onClose={closeHowTo} />}
    </div>
  );
}
