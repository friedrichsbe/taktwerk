import { changeShared, readShared, useShared } from '../settings';
import type { Piece } from './pieces';

const DESK = { pieces: [] as Piece[], current: '' };

export const useDesk = () => useShared('pult', DESK);
export const readDesk = () => readShared('pult', DESK);
export const changeDesk = (part: Partial<typeof DESK>) => changeShared('pult', DESK, part);
