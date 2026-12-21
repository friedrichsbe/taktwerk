import { toInt16 } from './model';

/** 16-Bit-WAV aus einem (mono) oder zwei (stereo) Kanälen. */
export function encodeWav(channels: (Float32Array | Int16Array)[], sampleRate: number): Uint8Array {
  const data = channels.map((c) => (c instanceof Int16Array ? c : toInt16(c)));
  const frames = data[0].length;
  const blockAlign = data.length * 2;
  const bytes = new Uint8Array(44 + frames * blockAlign);
  const view = new DataView(bytes.buffer);
  const text = (offset: number, value: string) => [...value].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  text(0, 'RIFF');
  view.setUint32(4, 36 + frames * blockAlign, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, data.length, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, frames * blockAlign, true);
  let offset = 44;
  for (let i = 0; i < frames; i++) {
    for (const channel of data) {
      view.setInt16(offset, channel[i], true);
      offset += 2;
    }
  }
  return bytes;
}

/** Liest 16-Bit-PCM-WAV, wie es diese App schreibt. Mehrkanalig wird der erste Kanal genommen. */
export function decodeWav(bytes: Uint8Array): { samples: Int16Array; sampleRate: number } {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (offset: number) => String.fromCharCode(...bytes.subarray(offset, offset + 4));
  if (bytes.length < 44 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE') throw new Error('Keine WAV-Datei.');
  let offset = 12;
  let channels = 0;
  let sampleRate = 0;
  while (offset + 8 <= bytes.length) {
    const size = view.getUint32(offset + 4, true);
    if (tag(offset) === 'fmt ') {
      if (view.getUint16(offset + 8, true) !== 1 || view.getUint16(offset + 22, true) !== 16) throw new Error('Nur 16-Bit-PCM wird gelesen.');
      channels = view.getUint16(offset + 10, true);
      sampleRate = view.getUint32(offset + 12, true);
    } else if (tag(offset) === 'data') {
      if (!channels || sampleRate < 8000 || sampleRate > 192000) break;
      const frames = Math.floor(Math.min(size, bytes.length - offset - 8) / (channels * 2));
      const samples = new Int16Array(frames);
      for (let i = 0; i < frames; i++) samples[i] = view.getInt16(offset + 8 + i * channels * 2, true);
      return { samples, sampleRate };
    }
    offset += 8 + size + (size % 2);
  }
  throw new Error('Die WAV-Datei ist unvollständig.');
}
