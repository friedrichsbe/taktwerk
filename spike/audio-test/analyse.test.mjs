import test from 'node:test';
import assert from 'node:assert/strict';
import { makeChirp, measureLatency, alignTake, encodeWav } from './public/analyse.js';

const rate = 48000;
const chirp = makeChirp(rate);
const starts = [0, 1, 2, 3, 4, 5].map((i) => Math.round((0.5 + i) * rate));

// Fester Zufall, damit der Test jedes Mal dasselbe rechnet.
let seed = 1;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;

function recording(lag, { gain = 0.2, noise = 0.005, which = starts } = {}) {
  const out = new Float32Array(7 * rate);
  for (let i = 0; i < out.length; i++) out[i] = random() * noise;
  for (const s of which) for (let i = 0; i < chirp.length; i++) out[s + lag + i] += chirp[i] * gain;
  return out;
}

test('findet die Latenz samplegenau trotz Rauschen', () => {
  for (const ms of [12, 87.5, 243, 610]) {
    const lag = Math.round((ms / 1000) * rate);
    const result = measureLatency(recording(lag), chirp, starts, rate);
    assert.equal(result.ok, true);
    assert.equal(result.lagFrames, lag);
  }
});

test('erkennt auch ein verpoltes Signal', () => {
  const result = measureLatency(recording(4000, { gain: -0.2 }), chirp, starts, rate);
  assert.equal(result.lagFrames, 4000);
});

test('meldet Stille und reines Rauschen als nicht verlässlich', () => {
  assert.equal(measureLatency(new Float32Array(7 * rate), chirp, starts, rate).ok, false);
  assert.equal(measureLatency(recording(4000, { which: [] , noise: 0.2 }), chirp, starts, rate).ok, false);
});

test('meldet zu wenige erkannte Klicks als nicht verlässlich', () => {
  assert.equal(measureLatency(recording(4000, { which: starts.slice(0, 2) }), chirp, starts, rate).ok, false);
});

test('alignTake entfernt Latenz und Vorzähler', () => {
  const rec = Float32Array.from({ length: 20 }, (_, i) => i);
  assert.deepEqual([...alignTake(rec, 3, 5, 4)], [8, 9, 10, 11]);
  assert.deepEqual([...alignTake(rec, 15, 3, 4)], [18, 19, 0, 0]);
});

test('WAV hat korrekten Kopf und Länge', () => {
  const view = new DataView(encodeWav(new Float32Array([0, 1, -1]), rate));
  assert.equal(view.byteLength, 50);
  assert.equal(view.getUint32(24, true), rate);
  assert.equal(view.getInt16(46, true), 32767);
  assert.equal(view.getInt16(48, true), -32768);
});
