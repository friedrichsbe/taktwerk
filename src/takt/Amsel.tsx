import { useEffect, useRef, type ReactNode } from 'react';
import { REST, headTilt, poseAt, wingFor, type Point, type Wing } from './pose';
import type { Position } from './timeline';

interface Props {
  running: boolean;
  getPosition: () => Position | null;
  /** Nur beim Wechsel der Zähleinheit gerufen; -1 steht für „keine“. */
  onUnit: (unit: number) => void;
}

const REST_TILT = -6;

export const SUN = 'M82 46 C114 40 146 66 148 102 C150 138 122 166 86 167 C50 168 24 140 24 108 C24 76 48 52 82 46 Z';

const TAIL = 'M138 260 C116 290 92 326 70 350 L92 346 L84 362 C116 336 144 310 164 290 Z';
const TRUNK = 'M128 252 C124 204 146 172 182 168 C222 164 240 200 236 238 C232 282 204 304 172 304 C142 304 130 282 128 252 Z';
const HEAD = 'M147 152 C145 118 168 96 194 98 C224 100 240 124 236 152 C232 180 210 194 188 192 C164 190 148 176 147 152 Z';
const TUFT = 'M182 100 C176 88 180 77 193 71 C189 80 190 86 193 90 C196 83 202 79 208 80 C200 85 199 92 201 99 Z';
const JAW = 'M229 152 L263 153 C252 159 241 163 232 164 C228 160 228 156 229 152 Z';
const BEAK = 'M230 139 C244 140 260 145 273 150 C262 154 244 155 229 154 C227 148 228 143 230 139 Z';

export const Leaf = () => (
  <>
    <path d="M46 318 C40 296 52 272 70 262 C78 288 70 310 46 318 Z M48 318 C28 310 16 292 18 274 C38 278 50 296 48 318 Z" fill="#2f8a63" />
    <path d="M46 316 C50 336 50 352 46 372" stroke="#2f8a63" strokeWidth="3" fill="none" />
  </>
);

export const Legs = () => (
  <path d="M150 298 L146 327 M146 327 L134 331 M146 327 L157 332 M184 296 L190 324 M190 324 L178 329 M190 324 L202 327" stroke="#f5b81f" strokeWidth="5" strokeLinecap="round" fill="none" />
);

/**
 * Der weiße Papierrand, damit sie sich vom Blau abhebt. Er liegt unter der ganzen Amsel und ist
 * genauso aufgebaut wie sie: Gleiche Namen bei `data-part` bewegen sich gemeinsam.
 */
export function Edge({ tilt = 0, beak = 0, wing }: { tilt?: number; beak?: number; wing: string }) {
  return (
    <g className="edge">
      <g data-part="body">
        <path data-part="tail" d={TAIL} />
        <g className="breathe">
          <path d={TRUNK} />
          <g data-part="head" transform={`rotate(${tilt} 184 170)`}>
            <path d={HEAD} />
            <path data-part="tuft" d={TUFT} />
            <path data-part="jaw" transform={`rotate(${beak} 232 153)`} d={JAW} />
            <path d={BEAK} />
          </g>
        </g>
      </g>
      <path data-part="wing" d={wing} />
    </g>
  );
}

/** Rumpf und Kopf. `children` sitzen auf dem Kopf, etwa Kopfhörer. */
export function Body({ tilt = 0, beak = 0, children }: { tilt?: number; beak?: number; children?: ReactNode }) {
  return (
    <g data-part="body">
      <g data-part="tail">
        <path d={TAIL} fill="#16141a" />
        <path d="M140 276 C122 300 104 322 88 342" stroke="#4257c4" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      </g>
      <g className="breathe">
        <path d={TRUNK} fill="#16141a" />
        <path d="M150 268 q9 9 20 5 M171 281 q10 8 21 2 M196 270 q9 7 19 0" stroke="#4257c4" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.7" />
        <g data-part="head" transform={`rotate(${tilt} 184 170)`}>
          <path d={HEAD} fill="#16141a" />
          <path data-part="tuft" d={TUFT} fill="#16141a" />
          <path data-part="jaw" transform={`rotate(${beak} 232 153)`} d={JAW} fill="#c98d0c" />
          <path d={BEAK} fill="#f5b81f" />
          <circle cx="240" cy="146" r="1.4" fill="#c98d0c" />
          <circle cx="208" cy="137" r="12" fill="#f5b81f" />
          <g className="eye-open">
            <circle cx="209" cy="137" r="6.2" fill="#16141a" />
            <circle cx="211" cy="134" r="2.2" fill="#f8f6ef" />
          </g>
          <path className="eye-happy" d="M202 139 Q209 131 216 139" stroke="#16141a" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          {children}
        </g>
      </g>
    </g>
  );
}

/**
 * Die Bühne. React zeichnet sie einmal; bewegt wird direkt am SVG,
 * damit bei 60 Bildern pro Sekunde nichts neu gerendert werden muss.
 */
export function Amsel({ running, getPosition, onUnit }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const tipRef = useRef<Point>(REST);

  useEffect(() => {
    const root = svg.current!;
    const part = (name: string) => [...root.querySelectorAll<SVGElement>(`[data-part="${name}"]`)];
    const body = part('body');
    const tail = part('tail');
    const head = part('head');
    const wing = part('wing');
    const arm = part('arm');
    const jaw = part('jaw');
    const tuft = part('tuft');
    const stick = part('stick');
    const hand = part('hand');
    const trail = part('trail');
    const dot = part('dot');
    const ring = part('ring');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

    const set = (elements: SVGElement[], values: Record<string, string | number>) => {
      for (const [key, value] of Object.entries(values)) for (const element of elements) element.setAttribute(key, String(value));
    };

    const draw = (tip: Point, shape: Wing, { bob = 0, tilt = 0, beak = 0, sway = 0, flick = 0 }) => {
      const [hx, hy] = shape.hand;
      set(body, { transform: `translate(0 ${bob.toFixed(2)})` });
      set(tail, { transform: `rotate(${(flick - bob * 1.4).toFixed(2)} 150 278)` });
      set(head, { transform: `rotate(${tilt.toFixed(2)} 184 170)` });
      set(jaw, { transform: `rotate(${beak.toFixed(1)} 232 153)` });
      set(tuft, { transform: `rotate(${sway.toFixed(1)} 190 99)` });
      set(wing, { d: shape.wing });
      set(arm, { d: shape.arm });
      set(stick, { d: `M${hx.toFixed(1)} ${hy.toFixed(1)} L${tip[0].toFixed(1)} ${tip[1].toFixed(1)}` });
      set(hand, { cx: hx.toFixed(1), cy: hy.toFixed(1) });
      set(dot, { cx: tip[0].toFixed(1), cy: tip[1].toFixed(1) });
    };

    let frame = 0;
    let lastUnit = -1;
    let tilt = REST_TILT;
    // Im Stillstand rührt sie sich ab und zu.
    let gesture: { kind: number; from: number } | null = null;
    let nextGesture = performance.now() + 4000;

    const loop = () => {
      const position = running ? getPosition() : null;
      let unit = -1;
      let happy = false;

      if (position) {
        const pose = poseAt(position, calm.matches);
        unit = position.unit ?? position.beat;
        happy = pose.happy;
        tipRef.current = pose.tip;
        tilt = pose.tilt;
        draw(pose.tip, pose, { bob: pose.bob, tilt: pose.tilt, beak: pose.beak, sway: pose.tuft });
        set(trail, { d: pose.trail });
        set(dot, { r: (7 + (pose.ring ? pose.ring.opacity * 5 : 0)).toFixed(1) });
        if (pose.ring) {
          set(ring, {
            cx: pose.ring.at[0],
            cy: pose.ring.at[1],
            r: pose.ring.r.toFixed(1),
            opacity: pose.ring.opacity.toFixed(2),
            stroke: pose.ring.accent ? '#f5b81f' : '#f8f6ef',
            'stroke-width': pose.ring.accent ? 5 : 3,
          });
        } else set(ring, { opacity: 0 });
      } else {
        // Nach dem Abwinken sinkt der Stab weich in die Ruhelage.
        const [x, y] = tipRef.current;
        const ease = calm.matches ? 1 : 0.14;
        tipRef.current = [x + (REST[0] - x) * ease, y + (REST[1] - y) * ease];
        tilt += (REST_TILT - tilt) * ease;

        const now = performance.now();
        if (!gesture && !running && !calm.matches && now > nextGesture) gesture = { kind: Math.floor(Math.random() * 4), from: now };
        let nod = 0;
        let beak = 0;
        let sway = 0;
        let flick = 0;
        if (gesture) {
          const done = (now - gesture.from) / 1400;
          const swell = Math.sin(Math.PI * Math.min(1, done));
          if (gesture.kind === 0) {
            // Kopf schief legen
            nod = 11 * swell;
            sway = -8 * swell;
          } else if (gesture.kind === 1) {
            flick = -12 * Math.sin(5 * Math.PI * done) * (1 - done); // Schwanz wippen
          } else if (gesture.kind === 2) {
            beak = 16 * Math.abs(Math.sin(3 * Math.PI * done)); // zwitschern
            nod = -6 * swell;
          } else {
            nod = -12 * swell; // nach oben schauen
          }
          if (done >= 1) {
            gesture = null;
            nextGesture = now + 4000 + Math.random() * 7000;
          }
        }
        draw(tipRef.current, wingFor(tipRef.current), { tilt: tilt + nod, beak, sway, flick });
        set(trail, { d: '' });
        set(dot, { r: 7 });
        set(ring, { opacity: 0 });
      }

      root.classList.toggle('happy', happy);
      if (unit !== lastUnit) {
        lastUnit = unit;
        onUnit(unit);
      }
      frame = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(frame);
  }, [running, getPosition, onUnit]);

  const rest = wingFor(REST);

  return (
    <svg
      ref={svg}
      className={running ? 'stage' : 'stage idle'}
      viewBox="10 36 390 364"
      preserveAspectRatio="xMidYMax meet"
      role="img"
      aria-label={running ? 'Die Amsel dirigiert' : 'Die Amsel wartet mit gesenktem Taktstock'}
    >
      {/* Hintergrund: ruht immer, damit nur die Amsel den Blick führt. */}
      <path d={SUN} fill="#f5b81f" />
      <path d="M-600 384 C-300 350 -120 388 -10 372 C60 352 112 366 190 356 C272 346 330 362 402 346 C520 326 700 372 990 352 L990 900 L-600 900 Z" fill="#1f3488" />
      <Leaf />

      {/* Pult */}
      <path d="M100 330 L232 324 L240 372 L94 376 Z" fill="#f8f6ef" />
      <path d="M110 340 L226 335" stroke="#2a45b8" strokeWidth="3" fill="none" />

      <Edge tilt={headTilt(REST)} wing={rest.wing} />
      <Legs />
      <Body tilt={headTilt(REST)} />

      <circle data-part="ring" cx="324" cy="272" r="8" fill="none" opacity="0" />
      <path data-part="wing" d={rest.wing} fill="#16141a" stroke="#4257c4" strokeWidth="3" strokeLinejoin="round" />
      <path data-part="arm" d={rest.arm} fill="none" stroke="#4257c4" strokeWidth="2" strokeLinecap="round" opacity="0.75" />
      <path data-part="stick" d={`M${rest.hand[0]} ${rest.hand[1]} L${REST[0]} ${REST[1]}`} stroke="#f8f6ef" strokeWidth="5" strokeLinecap="round" fill="none" />
      <circle data-part="hand" cx={rest.hand[0]} cy={rest.hand[1]} r="7" fill="#f8f6ef" />
      <path data-part="trail" d="" fill="none" stroke="#f8f6ef" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 9" opacity="0.9" />
      <circle data-part="dot" cx={REST[0]} cy={REST[1]} r="7" fill="#ee6a4d" />
    </svg>
  );
}
