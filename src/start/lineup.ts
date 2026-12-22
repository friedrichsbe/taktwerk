import { chooseInstrument, currentInstrument } from '../heft/practice';
import { changeShared, useShared } from '../settings';
import { changeTuner, readTuner } from '../tuner/preferences';

/** Was gespielt wird. Ohne Angabe beides, damit nichts fehlt. */
const LINEUP = { trompete: true, gitarre: true };
export type Lineup = typeof LINEUP;

export const useLineup = () => useShared('besetzung', LINEUP);

/** Mit nur einem Instrument stehen Heft und Tuner gleich richtig. */
export function changeLineup(next: Lineup) {
  changeShared('besetzung', LINEUP, next);
  if (next.trompete && next.gitarre) return;
  const only = next.gitarre ? 'gitarre' : 'trompete';
  if (currentInstrument() !== only) chooseInstrument(only);
  const { profile } = readTuner();
  if ((profile === 'gitarre') !== next.gitarre) changeTuner({ profile: only });
}
