// Das Übungsheft: was wann wie lange geübt wurde. Alles bleibt auf dem Gerät.

import type { Instrument } from '../studio/model';

export type Source = 'takt' | 'tuner' | 'studio' | 'hand';

export interface Entry {
  id: string;
  startedAt: number;
  endedAt: number;
  seconds: number;
  instrument: Instrument;
  source: Source;
  note?: string;
}

/** Wer nach so kurzer Pause weitermacht, übt noch an derselben Einheit. */
const SAME_SITTING = 5 * 60_000;

/**
 * Schreibt geübte Sekunden gut: an die laufende Einheit, sonst als neue, sobald es
 * mindestens `min` Sekunden sind. `used` sagt, ob die Sekunden untergekommen sind.
 */
export function credit(
  entries: Entry[],
  { instrument, source, seconds, now, min, id }: { instrument: Instrument; source: Source; seconds: number; now: number; min: number; id: string },
): { entries: Entry[]; used: boolean } {
  if (seconds <= 0) return { entries, used: false };
  const began = now - seconds * 1000;
  const open = entries.find((e) => e.source !== 'hand' && e.instrument === instrument && began - e.endedAt < SAME_SITTING);
  if (open) {
    // Studio wiegt mehr als Tuner, Tuner mehr als Takt.
    const rank: Source[] = ['takt', 'tuner', 'studio'];
    const best = rank.indexOf(source) > rank.indexOf(open.source) ? source : open.source;
    return { entries: entries.map((e) => (e === open ? { ...e, seconds: e.seconds + seconds, endedAt: now, source: best } : e)), used: true };
  }
  if (seconds < min) return { entries, used: false };
  return { entries: [...entries, { id, instrument, source, seconds, startedAt: began, endedAt: now }], used: true };
}

const KEY = 'heft';
const INSTRUMENTS: Instrument[] = ['trompete', 'gitarre', 'andere'];
const SOURCES: Source[] = ['takt', 'tuner', 'studio', 'hand'];

/** Einträge aus einer Sicherung dazunehmen. Fremdes wird geprüft, Vorhandenes bleibt. */
export function mergeEntries(current: Entry[], incoming: unknown): Entry[] {
  const known = new Set(current.map((e) => e.id));
  const added: Entry[] = [];
  for (const e of Array.isArray(incoming) ? incoming.slice(0, 100_000) : []) {
    const fine =
      typeof e?.id === 'string' &&
      !known.has(e.id) &&
      [e.startedAt, e.endedAt, e.seconds].every((n) => typeof n === 'number' && Number.isFinite(n) && n >= 0) &&
      e.seconds <= 86_400 &&
      INSTRUMENTS.includes(e.instrument) &&
      SOURCES.includes(e.source);
    if (!fine) continue;
    known.add(e.id);
    const { id, startedAt, endedAt, seconds, instrument, source } = e as Entry;
    added.push({ id, startedAt, endedAt, seconds, instrument, source, note: typeof e.note === 'string' ? e.note.slice(0, 120) : undefined });
  }
  return [...current, ...added];
}

export function readEntries(): Entry[] {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(stored) ? stored.filter((e) => e && typeof e.seconds === 'number' && typeof e.startedAt === 'number') : [];
  } catch {
    return [];
  }
}

export function writeEntries(entries: Entry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries));
  } catch {
    // Voller Speicher darf nie das Üben stören.
  }
}

export function addPractice(instrument: Instrument, source: Source, seconds: number, min = 30): boolean {
  const result = credit(readEntries(), { instrument, source, seconds, min, now: Date.now(), id: crypto.randomUUID() });
  if (result.used) writeEntries(result.entries);
  return result.used;
}

/** Bis wohin je Instrument schon gezählt ist, damit Takt und Tuner gleichzeitig nicht doppelt zählen. */
const counted = new Map<Instrument, number>();

/**
 * Sammelt Übezeit, solange `ping` kommt. Lücken länger als `maxGap` zählen nicht.
 */
export class Sitting {
  private last: number | null = null;
  private pending = 0;
  private saved: number;

  constructor(
    readonly instrument: Instrument,
    readonly source: Source,
    private maxGap: number,
    private save: (instrument: Instrument, source: Source, seconds: number) => boolean = addPractice,
    private clock: () => number = Date.now,
  ) {
    this.saved = clock();
  }

  ping() {
    const now = this.clock();
    if (this.last !== null && now - this.last <= this.maxGap) {
      this.pending += Math.max(0, now - Math.max(this.last, counted.get(this.instrument) ?? 0)) / 1000;
      counted.set(this.instrument, Math.max(now, counted.get(this.instrument) ?? 0));
    }
    this.last = now;
    // Zwischendurch sichern, falls die App einfach geschlossen wird.
    if (now - this.saved >= 15_000) this.flush();
  }

  flush() {
    this.saved = this.clock();
    if (this.pending > 0 && this.save(this.instrument, this.source, this.pending)) this.pending = 0;
  }
}

/** Zählt fortlaufend, bis die Rückgabe aufgerufen wird. Für den laufenden Takt. */
export function sitWhile(instrument: Instrument, source: Source): () => void {
  const sitting = new Sitting(instrument, source, 90_000);
  sitting.ping();
  const timer = setInterval(() => sitting.ping(), 5000); // reine Buchführung, kein Takt
  return () => {
    clearInterval(timer);
    sitting.ping();
    sitting.flush();
  };
}

export function currentInstrument(): Instrument {
  return localStorage.getItem('instrument') === 'gitarre' ? 'gitarre' : 'trompete';
}
export function chooseInstrument(instrument: 'trompete' | 'gitarre') {
  localStorage.setItem('instrument', instrument);
}

/** Tag in Ortszeit als 2026-03-09. */
export function dayKey(time: number): string {
  const d = new Date(time);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function secondsByDay(entries: Entry[]): Map<string, number> {
  const days = new Map<string, number>();
  for (const e of entries) days.set(dayKey(e.startedAt), (days.get(dayKey(e.startedAt)) ?? 0) + e.seconds);
  return days;
}

/** Montag, 0 Uhr, der Woche von `time`. */
export function weekStart(time: number): number {
  const d = new Date(time);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}

/** Die letzten `count` Wochen, älteste zuerst, je Instrument. */
export function weekTotals(entries: Entry[], now: number, count: number) {
  const starts = Array.from({ length: count }, (_, i) => {
    const d = new Date(weekStart(now));
    d.setDate(d.getDate() - 7 * (count - 1 - i));
    return d.getTime();
  });
  return starts.map((start) => {
    const week: Record<Instrument, number> = { trompete: 0, gitarre: 0, andere: 0 };
    for (const e of entries) if (weekStart(e.startedAt) === start) week[e.instrument] += e.seconds;
    return { start, ...week };
  });
}

/** Die Tage eines Monats in Wochen ab Montag, mit `null` als Lücke davor und danach. */
export function monthGrid(year: number, month: number): (number | null)[] {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [...Array<null>(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  return cells;
}

/** Übezeit als Notenwert: 0 nichts, 1 Achtel, 2 Viertel, 3 Halbe, 4 Ganze. */
export function noteValue(seconds: number): 0 | 1 | 2 | 3 | 4 {
  if (seconds <= 0) return 0;
  if (seconds < 15 * 60) return 1;
  if (seconds < 30 * 60) return 2;
  if (seconds < 60 * 60) return 3;
  return 4;
}

export function formatDuration(seconds: number): string {
  const minutes = Math.max(seconds > 0 ? 1 : 0, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} Min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} Std${rest ? ` ${rest} Min` : ''}`;
}

/** Für Tabellenprogramme. Texte werden so verpackt, dass nichts als Formel gelesen wird. */
export function toCsv(entries: Entry[]): string {
  const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;
  const rows = [...entries]
    .sort((a, b) => a.startedAt - b.startedAt)
    .map((e) => [dayKey(e.startedAt), new Date(e.startedAt).toTimeString().slice(0, 5), String(Math.round(e.seconds / 60)), e.instrument, e.source, e.note ?? ''].map(cell).join(';'));
  return ['"Datum";"Beginn";"Minuten";"Instrument";"Quelle";"Notiz"', ...rows].join('\r\n');
}
