import { loadSettings, saveSettings } from '../settings';
import type { Notation, ProfileId } from './notes';

export const TUNER_DEFAULTS = { profile: 'trompete' as ProfileId, a4: 442, notation: 'de' as Notation, tuning: 'standard', micAllowed: false, collect: false };

export const readTuner = () => loadSettings('tuner', TUNER_DEFAULTS);
/** Von außerhalb des Tuners. Er liest seine Einstellungen neu, sobald man ihn öffnet. */
export const changeTuner = (part: Partial<typeof TUNER_DEFAULTS>) => saveSettings('tuner', { ...readTuner(), ...part });
