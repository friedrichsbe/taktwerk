// Die Choreografie der Amsel als reine Rechnung. Koordinaten gehören zur Bühne in Amsel.tsx.
import type { Position } from './timeline';

export type Point = readonly [number, number];

/**
 * Wo der Stab auf jedem Schlag aufsetzt, gesehen vom Pult aus: im Vierertakt geht
 * die Zwei nach rechts und die Drei nach links.
 */
export const ICTUS: Record<string, Point[]> = {
  '1': [[324, 272]],
  '2': [[322, 272], [340, 202]],
  '3': [[324, 272], [284, 232], [330, 178]],
  '4': [[324, 272], [368, 228], [284, 222], [332, 170]],
  // Fünf als 3+2 und als 2+3: Der große Schwung zur anderen Seite beginnt die zweite Gruppe.
  '5': [[324, 272], [352, 234], [382, 218], [278, 226], [332, 170]],
  '5b': [[324, 272], [364, 232], [292, 232], [262, 214], [332, 170]],
  '6': [[324, 272], [354, 240], [384, 220], [284, 232], [258, 212], [332, 172]],
};

/** Welche Figur zu dieser Stelle gehört. */
const figureOf = ({ figure, beats }: Position) => ICTUS[figure ?? String(beats)] ?? ICTUS['4'];

/** Stab in Ruhe, leicht gesenkt. */
export const REST: Point = [292, 302];

function bezier(a: Point, b: Point, c: Point, d: Point, u: number): Point {
  const v = 1 - u;
  const at = (i: 0 | 1) => v * v * v * a[i] + 3 * v * v * u * b[i] + 3 * v * u * u * c[i] + u * u * u * d[i];
  return [at(0), at(1)];
}

/**
 * Stabspitze. Sie verlässt jeden Aufsetzpunkt nach oben und fällt von oben in den nächsten,
 * schnell am Schlag und langsam im Scheitel. Der Knick unten macht den Schlag ablesbar.
 */
export function tipAt(position: Position): Point {
  const { beat, t } = position;
  const points = figureOf(position);
  const from = beat < 0 ? REST : points[beat % points.length];
  const next = beat < 0 ? 0 : (beat + 1) % points.length;
  const to = points[next];
  const dx = to[0] - from[0];
  const big = next === 0; // Vor der Eins holt sie am weitesten aus.
  const u = t + 0.12 * Math.sin(2 * Math.PI * t);
  return bezier(
    from,
    [from[0] + dx * 0.1, from[1] - (big ? 80 : 44)],
    [to[0] - dx * 0.1, to[1] - (big ? 170 : 64)],
    to,
    u,
  );
}

export interface Wing {
  hand: Point;
  elbow: Point;
  /** Umriss mit drei Schwungfedern an der Unterkante. */
  wing: string;
  /** Der Armknochen durch das Gelenk. */
  arm: string;
}

export interface Pose extends Wing {
  tip: Point;
  /** Wie weit der Schnabel offen ist, in Grad: Sie singt die Eins mit. */
  beak: number;
  /** Die Haube schwingt der Bewegung nach, in Grad. */
  tuft: number;
  trail: string;
  /** Wippen in px, 0 bis 5, am tiefsten genau auf dem Schlag. */
  bob: number;
  /** Kopfneigung in Grad, folgt dem Stab. */
  tilt: number;
  /** Auf der Eins kneift sie die Augen zu. */
  happy: boolean;
  /** Ring, der beim Aufsetzen aufspringt. */
  ring: { at: Point; r: number; opacity: number; accent: boolean } | null;
}

const round = (n: number) => Math.round(n * 10) / 10;
const xy = ([x, y]: Point) => `${round(x)} ${round(y)}`;

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

const SHOULDER: Point = [186, 214];
/** Länge von Oberarm und Unterarm. */
export const BONE = 62;

/**
 * Flügel als zwei Knochen: Aus Schulter und Hand ergibt sich, wo das Gelenk liegt.
 * `drag` ist die Bewegung der Stabspitze; die Federn hängen ihr hinterher.
 */
export function wingFor(tip: Point, drag: Point = [0, 0]): Wing {
  const hand: Point = [222 + (tip[0] - 222) * 0.52, 222 + (tip[1] - 222) * 0.52];
  const [sx, sy] = SHOULDER;
  const [hx, hy] = hand;
  const dx = hx - sx;
  const dy = hy - sy;
  const reach = Math.min(Math.hypot(dx, dy), BONE * 2);
  // Das Gelenk knickt nach unten; etwas gedämpft, sonst sieht es nach Insekt aus.
  const bend = Math.sqrt(BONE * BONE - (reach / 2) ** 2) * 0.55;
  const elbow: Point = [(sx + hx) / 2 - (dy / Math.max(reach, 1)) * bend, (sy + hy) / 2 + (dx / Math.max(reach, 1)) * bend];
  const [ex, ey] = elbow;
  const lx = clamp(-drag[0] * 0.5, 11);
  const ly = clamp(-drag[1] * 0.5, 11);

  const wrist: Point = [hx + 2, hy + 8];
  const first: Point = [(hx + ex) / 2 + lx * 0.6, (hy + ey) / 2 + 17 + ly * 0.6];
  const second: Point = [ex - 6 + lx, ey + 19 + ly];
  const feather = (from: Point, to: Point): string => `Q${xy([(from[0] + to[0]) / 2 + 8, (from[1] + to[1]) / 2 + 11])} ${xy(to)}`;
  const flank: Point = [170, 254];

  return {
    hand,
    elbow,
    wing:
      `M174 204 C${xy([sx + 26, sy - 26])} ${xy([hx - 24, hy - 20])} ${xy([hx + 5, hy - 6])}` +
      ` L${xy(wrist)} ${feather(wrist, first)} ${feather(first, second)} ${feather(second, flank)} Z`,
    arm: `M${xy([sx + 2, sy + 2])} Q${xy([ex, ey - 4])} ${xy([hx - 7, hy + 1])}`,
  };
}

export const headTilt = (tip: Point) => (tip[1] - 220) * 0.05;

/** `calm` = „Bewegung reduzieren“: Der Stab springt von Schlag zu Schlag, ohne Gleiten. */
export function poseAt(position: Position, calm = false): Pose {
  const { beat, t } = position;
  const points = figureOf(position);
  const landed = beat >= 0 ? points[beat % points.length] : null;
  const tip = calm ? (landed ?? REST) : tipAt(position);

  let trail = '';
  if (!calm) {
    trail = `M${xy(tip)}`;
    for (let k = 1; k <= 8; k++) trail += ` L${xy(tipAt({ ...position, t: Math.max(0, t - k * 0.04) }))}`;
  }

  // Wie schnell und wohin sich die Spitze gerade bewegt.
  const before = calm ? tip : tipAt({ ...position, t: Math.max(0, t - 0.07) });
  const drag: Point = [tip[0] - before[0], tip[1] - before[1]];

  const distance = Math.min(t, 1 - t);
  const accent = beat === 0;
  const spread = Math.min(1, t / 0.4);

  return {
    tip,
    ...wingFor(tip, drag),
    trail,
    beak: accent && !calm ? 15 * Math.max(0, 1 - t / 0.55) : 0,
    tuft: clamp(-drag[0] * 0.7 - drag[1] * 0.3, 16),
    bob: calm ? 0 : 5 * Math.max(0, 1 - distance / 0.3) ** 2,
    tilt: calm ? 0 : headTilt(tip),
    happy: accent && t < 0.5,
    ring:
      landed && spread < 1
        ? {
            at: landed,
            r: calm ? 18 : 8 + spread * (accent ? 34 : 22),
            opacity: calm ? 0.9 : 1 - spread,
            accent,
          }
        : null,
  };
}
