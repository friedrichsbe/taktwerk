import { useEffect, useRef } from 'react';
import { REST, headTilt, poseAt, wingFor, type Point } from './pose';
import type { Position } from './timeline';

interface Props {
  running: boolean;
  getPosition: () => Position | null;
  /** Nur beim Wechsel der Zähleinheit gerufen; -1 steht für „keine“. */
  onUnit: (unit: number) => void;
}

const REST_TILT = -6;

/**
 * Die Bühne. React zeichnet sie einmal; bewegt wird direkt am SVG,
 * damit bei 60 Bildern pro Sekunde nichts neu gerendert werden muss.
 */
export function Amsel({ running, getPosition, onUnit }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const tipRef = useRef<Point>(REST);

  useEffect(() => {
    const root = svg.current!;
    const part = (name: string) => root.querySelector<SVGElement>(`[data-part="${name}"]`)!;
    const body = part('body');
    const tail = part('tail');
    const head = part('head');
    const wing = part('wing');
    const stick = part('stick');
    const hand = part('hand');
    const trail = part('trail');
    const dot = part('dot');
    const ring = part('ring');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

    const set = (element: SVGElement, values: Record<string, string | number>) => {
      for (const [key, value] of Object.entries(values)) element.setAttribute(key, String(value));
    };

    const draw = (tip: Point, bob: number, tilt: number) => {
      const shape = wingFor(tip);
      const [hx, hy] = shape.hand;
      set(body, { transform: `translate(0 ${bob.toFixed(2)})` });
      set(tail, { transform: `rotate(${(-bob * 0.9).toFixed(2)} 150 278)` });
      set(head, { transform: `rotate(${tilt.toFixed(2)} 184 170)` });
      set(wing, { d: shape.wing });
      set(stick, { d: `M${hx.toFixed(1)} ${hy.toFixed(1)} L${tip[0].toFixed(1)} ${tip[1].toFixed(1)}` });
      set(hand, { cx: hx.toFixed(1), cy: hy.toFixed(1) });
      set(dot, { cx: tip[0].toFixed(1), cy: tip[1].toFixed(1) });
    };

    let frame = 0;
    let lastUnit = -1;
    let tilt = REST_TILT;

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
        draw(pose.tip, pose.bob, pose.tilt);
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
        draw(tipRef.current, 0, tilt);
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
      <path d="M82 46 C114 40 146 66 148 102 C150 138 122 166 86 167 C50 168 24 140 24 108 C24 76 48 52 82 46 Z" fill="#f5b81f" />
      <path d="M-600 384 C-300 350 -120 388 -10 372 C60 352 112 366 190 356 C272 346 330 362 402 346 C520 326 700 372 990 352 L990 470 L-600 470 Z" fill="#1f3488" />
      <path d="M46 318 C40 296 52 272 70 262 C78 288 70 310 46 318 Z M48 318 C28 310 16 292 18 274 C38 278 50 296 48 318 Z" fill="#2f8a63" />
      <path d="M46 316 C50 336 50 352 46 372" stroke="#2f8a63" strokeWidth="3" fill="none" />

      {/* Pult */}
      <path d="M100 330 L232 324 L240 372 L94 376 Z" fill="#f8f6ef" />
      <path d="M110 340 L226 335" stroke="#2a45b8" strokeWidth="3" fill="none" />

      <path d="M150 298 L146 327 M146 327 L134 331 M146 327 L157 332 M184 296 L190 324 M190 324 L178 329 M190 324 L202 327" stroke="#f5b81f" strokeWidth="5" strokeLinecap="round" fill="none" />

      <g data-part="body">
        <path data-part="tail" d="M138 260 C116 290 92 326 70 350 L92 346 L84 362 C116 336 144 310 164 290 Z" fill="#16141a" />
        <g className="breathe">
          <path d="M128 252 C124 204 146 172 182 168 C222 164 240 200 236 238 C232 282 204 304 172 304 C142 304 130 282 128 252 Z" fill="#16141a" />
          <g data-part="head" transform={`rotate(${headTilt(REST)} 184 170)`}>
            <path d="M147 152 C145 118 168 96 194 98 C224 100 240 124 236 152 C232 180 210 194 188 192 C164 190 148 176 147 152 Z" fill="#16141a" />
            <path d="M182 99 C178 86 184 78 192 74 C190 84 194 92 198 98 Z" fill="#16141a" />
            <path d="M230 140 L272 150 L232 164 C226 156 226 146 230 140 Z" fill="#f5b81f" />
            <path d="M234 153 L262 151" stroke="#c98d0c" strokeWidth="1.6" fill="none" />
            <circle cx="208" cy="137" r="12" fill="#f5b81f" />
            <g className="eye-open">
              <circle cx="209" cy="137" r="6.2" fill="#16141a" />
              <circle cx="211" cy="134" r="2.2" fill="#f8f6ef" />
            </g>
            <path className="eye-happy" d="M202 139 Q209 131 216 139" stroke="#16141a" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          </g>
        </g>
      </g>

      <circle data-part="ring" cx="324" cy="272" r="8" fill="none" opacity="0" />
      <path data-part="wing" d={rest.wing} fill="#16141a" stroke="#4257c4" strokeWidth="3" strokeLinejoin="round" />
      <path data-part="stick" d={`M${rest.hand[0]} ${rest.hand[1]} L${REST[0]} ${REST[1]}`} stroke="#f8f6ef" strokeWidth="5" strokeLinecap="round" fill="none" />
      <circle data-part="hand" cx={rest.hand[0]} cy={rest.hand[1]} r="7" fill="#f8f6ef" />
      <path data-part="trail" d="" fill="none" stroke="#f8f6ef" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 9" opacity="0.9" />
      <circle data-part="dot" cx={REST[0]} cy={REST[1]} r="7" fill="#ee6a4d" />
    </svg>
  );
}
