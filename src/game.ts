export type Direction = "up" | "down" | "left" | "right";
export type GameStatus = "ready" | "playing" | "paused" | "gameover" | "levelcomplete";

export interface Point {
  x: number;
  y: number;
}

export interface Theme {
  id: "garden" | "sunset" | "nebula" | "arctic" | "inferno";
  name: string;
  board: string;
  boardAlt: string;
  grid: string;
  accent: string;
  snake: [string, string, string];
  food: string;
  foodSecondary: string;
  particle: string;
}

export interface Level {
  name: string;
  tagline: string;
  pace: string;
  target: number;
  speed: number;
  theme: Theme;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  color: string;
}

export const GRID_SIZE = 20;

export const THEMES: Record<Theme["id"], Theme> = {
  garden: {
    id: "garden",
    name: "Garden",
    board: "#10251e",
    boardAlt: "#132b22",
    grid: "rgba(190, 242, 100, 0.075)",
    accent: "#c6f36b",
    snake: ["#d2fa7d", "#70d98b", "#279b70"],
    food: "#ffb86b",
    foodSecondary: "#ffe0a3",
    particle: "#c6f36b",
  },
  sunset: {
    id: "sunset",
    name: "Sunset",
    board: "#2b191e",
    boardAlt: "#321d22",
    grid: "rgba(255, 183, 112, 0.08)",
    accent: "#ffbd69",
    snake: ["#ffe08a", "#fb8c55", "#d94b5b"],
    food: "#fff0a6",
    foodSecondary: "#ff9f68",
    particle: "#ffbd69",
  },
  nebula: {
    id: "nebula",
    name: "Nebula",
    board: "#171a35",
    boardAlt: "#1c2040",
    grid: "rgba(196, 181, 253, 0.09)",
    accent: "#c4b5fd",
    snake: ["#e9d5ff", "#a78bfa", "#6366f1"],
    food: "#67e8f9",
    foodSecondary: "#c4b5fd",
    particle: "#c4b5fd",
  },
  arctic: {
    id: "arctic",
    name: "Arctic",
    board: "#102733",
    boardAlt: "#13303d",
    grid: "rgba(165, 243, 252, 0.09)",
    accent: "#a5f3fc",
    snake: ["#ecfeff", "#67e8f9", "#38bdf8"],
    food: "#fb7185",
    foodSecondary: "#fecdd3",
    particle: "#a5f3fc",
  },
  inferno: {
    id: "inferno",
    name: "Inferno",
    board: "#2b1717",
    boardAlt: "#331b19",
    grid: "rgba(253, 186, 116, 0.09)",
    accent: "#fdba74",
    snake: ["#fef08a", "#fb923c", "#ef4444"],
    food: "#a3e635",
    foodSecondary: "#ecfccb",
    particle: "#fdba74",
  },
};

export const LEVELS: Level[] = [
  {
    name: "Garden",
    tagline: "Find your rhythm",
    pace: "Easy going",
    target: 5,
    speed: 155,
    theme: THEMES.garden,
  },
  {
    name: "Sunset",
    tagline: "Chase the golden hour",
    pace: "Steady",
    target: 8,
    speed: 135,
    theme: THEMES.sunset,
  },
  {
    name: "Nebula",
    tagline: "Drift through deep space",
    pace: "Quick",
    target: 12,
    speed: 115,
    theme: THEMES.nebula,
  },
  {
    name: "Arctic",
    tagline: "Keep your cool up north",
    pace: "Fast",
    target: 16,
    speed: 95,
    theme: THEMES.arctic,
  },
  {
    name: "Inferno",
    tagline: "One last fiery run",
    pace: "Fierce",
    target: 20,
    speed: 80,
    theme: THEMES.inferno,
  },
];

export const DIRECTION_VECTORS: Record<Direction, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export function isOpposite(a: Direction, b: Direction): boolean {
  const av = DIRECTION_VECTORS[a];
  const bv = DIRECTION_VECTORS[b];
  return av.x === -bv.x && av.y === -bv.y;
}

export function createInitialSnake(): Point[] {
  const center = Math.floor(GRID_SIZE / 2);
  return [
    { x: center, y: center },
    { x: center - 1, y: center },
    { x: center - 2, y: center },
  ];
}

export function createFood(snake: Point[]): Point | null {
  const occupied = new Set(snake.map((segment) => `${segment.x},${segment.y}`));
  const available: Point[] = [];
  for (let y = 0; y < GRID_SIZE; y += 1) {
    for (let x = 0; x < GRID_SIZE; x += 1) {
      if (!occupied.has(`${x},${y}`)) available.push({ x, y });
    }
  }
  if (available.length === 0) return null;
  return available[Math.floor(Math.random() * available.length)];
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace("#", "");
  const full = value.length === 3
    ? value.split("").map((character) => character + character).join("")
    : value;
  const number = Number.parseInt(full, 16);
  return [(number >> 16) & 255, (number >> 8) & 255, number & 255];
}

function mixColor(from: string, to: string, amount: number): string {
  const a = hexToRgb(from);
  const b = hexToRgb(to);
  const channels = a.map((channel, index) => Math.round(channel + (b[index] - channel) * amount));
  return `rgb(${channels[0]}, ${channels[1]}, ${channels[2]})`;
}

function drawAmbient(ctx: CanvasRenderingContext2D, size: number, theme: Theme, time: number) {
  ctx.save();
  if (theme.id === "sunset") {
    const gradient = ctx.createRadialGradient(size * 0.82, size * 0.12, 0, size * 0.82, size * 0.12, size * 0.7);
    gradient.addColorStop(0, "rgba(255, 157, 92, 0.16)");
    gradient.addColorStop(1, "rgba(255, 157, 92, 0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  }

  if (theme.id === "nebula" || theme.id === "arctic") {
    for (let index = 0; index < 24; index += 1) {
      const x = ((index * 73 + 17) % 101) / 101 * size;
      const y = ((index * 47 + 31) % 97) / 97 * size;
      const twinkle = 0.18 + (Math.sin(time / 700 + index) + 1) * 0.08;
      ctx.fillStyle = `rgba(255, 255, 255, ${twinkle})`;
      ctx.beginPath();
      ctx.arc(x, y, index % 4 === 0 ? 1.4 : 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (theme.id === "garden") {
    for (let index = 0; index < 15; index += 1) {
      const x = ((index * 61 + 9) % 97) / 97 * size;
      const y = ((index * 83 + 23) % 89) / 89 * size;
      ctx.fillStyle = "rgba(198, 243, 107, 0.09)";
      ctx.beginPath();
      ctx.arc(x, y, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (theme.id === "inferno") {
    for (let index = 0; index < 12; index += 1) {
      const x = ((index * 67 + 13) % 93) / 93 * size;
      const y = ((index * 41 + 7) % 83) / 83 * size;
      const drift = Math.sin(time / 500 + index) * 3;
      ctx.fillStyle = "rgba(253, 186, 116, 0.16)";
      ctx.beginPath();
      ctx.arc(x + drift, y, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawFood(
  ctx: CanvasRenderingContext2D,
  food: Point,
  bonus: boolean,
  cell: number,
  theme: Theme,
  time: number,
) {
  const centerX = (food.x + 0.5) * cell;
  const centerY = (food.y + 0.5) * cell;
  const pulse = 1 + Math.sin(time / 260) * 0.07;
  const radius = cell * (bonus ? 0.29 : 0.27) * pulse;
  const color = bonus ? "#ffe66d" : theme.food;

  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.shadowColor = color;
  ctx.shadowBlur = cell * 0.65;
  ctx.fillStyle = color;
  if (bonus) {
    ctx.rotate(Math.PI / 4);
    roundedRect(ctx, -radius * 0.72, -radius * 0.72, radius * 1.44, radius * 1.44, radius * 0.25);
    ctx.fill();
    ctx.rotate(-Math.PI / 4);
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = theme.foodSecondary;
    ctx.beginPath();
    ctx.ellipse(-radius * 0.28, -radius * 0.3, radius * 0.28, radius * 0.16, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = theme.snake[1];
    ctx.lineWidth = Math.max(1, cell * 0.055);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(radius * 0.05, -radius * 0.8);
    ctx.quadraticCurveTo(radius * 0.2, -radius * 1.25, radius * 0.62, -radius * 1.1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSnake(
  ctx: CanvasRenderingContext2D,
  snake: Point[],
  direction: Direction,
  cell: number,
  theme: Theme,
) {
  const vector = DIRECTION_VECTORS[direction];
  // Draw tail first so the head and nearby segments stay visually on top.
  for (let index = snake.length - 1; index >= 0; index -= 1) {
    const segment = snake[index];
    const ratio = snake.length <= 1 ? 0 : index / (snake.length - 1);
    const color = ratio < 0.5
      ? mixColor(theme.snake[0], theme.snake[1], ratio * 2)
      : mixColor(theme.snake[1], theme.snake[2], (ratio - 0.5) * 2);
    const padding = cell * (index === 0 ? 0.08 : 0.06);
    const x = segment.x * cell + padding;
    const y = segment.y * cell + padding;
    const dimension = cell - padding * 2;

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.22)";
    ctx.shadowBlur = cell * 0.18;
    ctx.shadowOffsetY = cell * 0.08;
    ctx.fillStyle = color;
    roundedRect(ctx, x, y, dimension, dimension, cell * (index === 0 ? 0.32 : 0.25));
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.13)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    if (index === 0) {
      const centerX = (segment.x + 0.5) * cell;
      const centerY = (segment.y + 0.5) * cell;
      const forward = cell * 0.13;
      const side = cell * 0.16;
      const eyeRadius = cell * 0.105;
      const eyeCenters = vector.x !== 0
        ? [
            { x: centerX + vector.x * forward, y: centerY - side },
            { x: centerX + vector.x * forward, y: centerY + side },
          ]
        : [
            { x: centerX - side, y: centerY + vector.y * forward },
            { x: centerX + side, y: centerY + vector.y * forward },
          ];

      eyeCenters.forEach((eye) => {
        ctx.fillStyle = "#f8fffb";
        ctx.beginPath();
        ctx.arc(eye.x, eye.y, eyeRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#14231d";
        ctx.beginPath();
        ctx.arc(
          eye.x + vector.x * cell * 0.035,
          eye.y + vector.y * cell * 0.035,
          eyeRadius * 0.46,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      });
    }
  }
}

export interface DrawState {
  snake: Point[];
  food: Point | null;
  foodBonus: boolean;
  direction: Direction;
  theme: Theme;
  particles: Particle[];
  time: number;
}

export function drawGame(ctx: CanvasRenderingContext2D, size: number, state: DrawState) {
  if (size <= 0) return;
  const cell = size / GRID_SIZE;
  const { theme } = state;

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = theme.board;
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < GRID_SIZE; y += 1) {
    for (let x = 0; x < GRID_SIZE; x += 1) {
      if ((x + y) % 2 === 0) {
        ctx.fillStyle = theme.boardAlt;
        ctx.fillRect(x * cell, y * cell, cell + 0.5, cell + 0.5);
      }
    }
  }

  drawAmbient(ctx, size, theme, state.time);

  ctx.strokeStyle = theme.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let index = 1; index < GRID_SIZE; index += 1) {
    const position = index * cell;
    ctx.moveTo(position, 0);
    ctx.lineTo(position, size);
    ctx.moveTo(0, position);
    ctx.lineTo(size, position);
  }
  ctx.stroke();

  if (state.food) drawFood(ctx, state.food, state.foodBonus, cell, theme, state.time);
  drawSnake(ctx, state.snake, state.direction, cell, theme);

  state.particles.forEach((particle) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, particle.life);
    ctx.fillStyle = particle.color;
    ctx.shadowColor = particle.color;
    ctx.shadowBlur = cell * 0.25;
    ctx.beginPath();
    ctx.arc(particle.x * cell, particle.y * cell, particle.size * cell * particle.life, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}
