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

export interface Pose {
  tip: Point;
  hand: Point;
  wing: string;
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

export function wingFor(tip: Point): { hand: Point; wing: string } {
  const hand: Point = [222 + (tip[0] - 222) * 0.52, 222 + (tip[1] - 222) * 0.52];
  const [hx, hy] = hand;
  const wing =
    `M178 206 Q${xy([(180 + hx) / 2 + 6, (206 + hy) / 2 - 30])} ${xy([hx + 4, hy - 6])}` +
    ` L${xy([hx + 2, hy + 8])} Q${xy([(180 + hx) / 2, (250 + hy) / 2 + 14])} 172 252 Z`;
  return { hand, wing };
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

  const distance = Math.min(t, 1 - t);
  const accent = beat === 0;
  const spread = Math.min(1, t / 0.4);

  return {
    tip,
    ...wingFor(tip),
    trail,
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
