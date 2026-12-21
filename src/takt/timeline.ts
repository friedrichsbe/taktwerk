/** Ein dirigierter Schlag, wie ihn der Audio-Thread meldet. `beat` -1 ist der stille Auftakt. */
export interface BeatEvent {
  frame: number;
  beat: number;
  beats: number;
  /** Schlagfigur, siehe pose.ts. */
  figure: string;
  /** Erste Zähleinheit dieses Schlags und wie viele er umfasst; -1 beim Auftakt. */
  unit: number;
  span: number;
  /** Dauer dieses Schlags in Frames. */
  framesPerBeat: number;
}

export interface Position {
  beat: number;
  beats: number;
  figure?: string;
  /** Welche Zähleinheit im Takt gerade klingt, -1 im Auftakt. */
  unit?: number;
  /** Fortschritt bis zum nächsten Schlag, 0 bis 1. */
  t: number;
}

/**
 * Wo im Takt ist das, was gerade *zu hören* ist? Die Meldungen aus dem Audio-Thread
 * kommen früher an, als der Lautsprecher spielt, darum wird nach Frame gesucht.
 * Ältere Einträge werden dabei aus `events` entfernt.
 */
export function positionAt(events: BeatEvent[], frame: number): Position | null {
  while (events.length > 1 && events[1].frame <= frame) events.shift();
  const current = events[0];
  if (!current) return null;
  const t = Math.min(1, Math.max(0, (frame - current.frame) / current.framesPerBeat));
  const unit = current.unit < 0 ? -1 : current.unit + Math.min(current.span - 1, Math.floor(t * current.span + 1e-6));
  return { beat: current.beat, beats: current.beats, figure: current.figure, unit, t };
}
