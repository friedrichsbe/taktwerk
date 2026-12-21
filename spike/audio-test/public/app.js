import { makeChirp, measureLatency, alignTake, peakDb, encodeWav } from './analyse.js';

const $ = (id) => document.getElementById(id);
// ?sim=180 ersetzt Mikrofon und Kopfhörer durch eine Schleife mit 180 ms Verzögerung (Selbsttest am PC).
const simMs = Number(new URLSearchParams(location.search).get('sim')) || 0;

let ctx, node, chirp, pending = null;
const takes = [null, null];
const report = { seite: 'audio-test 1', simulation: simMs || undefined, userAgent: navigator.userAgent, messungen: [], aufnahmen: [] };

function showReport() {
  $('report').value = JSON.stringify(report, null, 1);
}

function setStatus(text, bad = false) {
  $('status').textContent = text;
  $('status').className = 'result ' + (bad ? 'bad' : 'muted');
}

function setBusy(busy) {
  const ready = !!node;
  $('start').disabled = busy || ready;
  $('calibrate').disabled = busy || !ready;
  $('verify').disabled = busy || !ready || !report.messungen.length;
  $('rec1').disabled = busy || !ready;
  $('rec2').disabled = busy || !ready || !takes[0];
  $('play').disabled = busy || !takes[0];
  $('save').disabled = busy || !takes[0];
  $('stop').disabled = !busy;
}

async function start() {
  $('start').disabled = true;
  try {
    ctx = new AudioContext({ latencyHint: 'interactive' });
    await ctx.audioWorklet.addModule('engine.worklet.js');
    node = new AudioWorkletNode(ctx, 'engine', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] });
    node.port.onmessage = onMessage;

    let settings = {};
    let label = 'Simulation';
    if (simMs) {
      const delay = ctx.createDelay(2);
      delay.delayTime.value = simMs / 1000;
      node.connect(delay).connect(node);
      node.connect(ctx.destination);
    } else {
      // Die drei "false" sind entscheidend: sonst regelt der Browser gehaltene Töne weg.
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
      });
      const track = stream.getAudioTracks()[0];
      settings = track.getSettings();
      label = track.label;
      ctx.createMediaStreamSource(stream).connect(node);
      node.connect(ctx.destination);
    }
    await ctx.resume();
    chirp = makeChirp(ctx.sampleRate);

    report.geraet = {
      mikrofon: label,
      sampleRate: ctx.sampleRate,
      mikrofonSampleRate: settings.sampleRate,
      baseLatencyMs: Math.round((ctx.baseLatency || 0) * 1000),
      outputLatencyMs: Math.round((ctx.outputLatency || 0) * 1000),
      echoCancellation: settings.echoCancellation,
      noiseSuppression: settings.noiseSuppression,
      autoGainControl: settings.autoGainControl,
    };
    const filtered = settings.echoCancellation || settings.noiseSuppression || settings.autoGainControl;
    $('device').textContent = `${label}\n${ctx.sampleRate} Hz` + (filtered ? '\nAchtung: Der Browser filtert das Signal trotzdem.' : '\nSprachfilter aus.');
    $('device').className = 'result ' + (filtered ? 'bad' : 'muted');
    setStatus('');
  } catch (error) {
    node = undefined;
    ctx?.close();
    setStatus(`Mikrofon nicht verfügbar (${error.name}: ${error.message}). Erlaube den Zugriff und prüfe, ob die Adresse mit https:// beginnt.`, true);
  }
  setBusy(false);
  showReport();
}

function onMessage({ data }) {
  if (data.type === 'meter') {
    const db = data.peak > 0 ? 20 * Math.log10(data.peak) : -60;
    $('meter').style.width = `${Math.max(0, Math.min(100, ((db + 60) / 60) * 100))}%`;
    $('meter').style.background = db > -1 ? 'var(--bad)' : 'var(--ok)';
  } else if (data.type === 'done' && pending) {
    const resolve = pending;
    pending = null;
    resolve(data);
  }
}

function run(play, frames, record) {
  return new Promise((resolve) => {
    pending = resolve;
    node.port.postMessage({ type: 'run', play, frames, record });
  });
}

/** Fügt `sound` ab `at` in `target` ein. */
function mixInto(target, sound, at, gain = 1) {
  const from = Math.max(0, -at);
  for (let i = from; i < sound.length && at + i < target.length; i++) target[at + i] += sound[i] * gain;
}

async function measure() {
  const rate = ctx.sampleRate;
  const starts = [0, 1, 2, 3, 4, 5].map((i) => Math.round((0.5 + i) * rate));
  const frames = Math.round(7 * rate);
  const play = new Float32Array(frames);
  for (const s of starts) mixInto(play, chirp, s, 0.8);
  const { rec, aborted, dropped } = await run(play, frames, true);
  if (aborted) return null;
  return { ...measureLatency(rec, chirp, starts, rate), dropped, pegelDb: Math.round(peakDb(rec)) };
}

async function calibrate(isCheck) {
  const target = $(isCheck ? 'verifyResult' : 'calResult');
  setBusy(true);
  target.textContent = 'Misst …';
  target.className = 'result';
  const result = await measure();
  if (!result) {
    target.textContent = 'Abgebrochen.';
  } else if (!result.ok) {
    target.textContent = `Nicht verlässlich: ${result.found} von ${result.total} Klicks erkannt (Pegel ${result.pegelDb} dB).\nHörmuschel dichter ans Mikrofon, Lautstärke höher.`;
    target.className = 'result bad';
  } else if (!isCheck) {
    $('offset').value = result.lagMs.toFixed(1);
    target.textContent = `Latenz: ${result.lagMs.toFixed(1)} ms\n${result.found} von ${result.total} Klicks, Streuung ${result.spreadMs.toFixed(2)} ms`;
    target.className = 'result good';
  } else {
    const rest = result.lagMs - Number($('offset').value);
    const good = Math.abs(rest) <= 3;
    target.textContent = `Restfehler: ${rest.toFixed(1)} ms ${good ? '✓ (Ziel: höchstens 3 ms)' : '✗ (Ziel: höchstens 3 ms)'}`;
    target.className = 'result ' + (good ? 'good' : 'bad');
    result.restfehlerMs = Number(rest.toFixed(2));
  }
  if (result) report.messungen.push({ art: isCheck ? 'kontrolle' : 'messung', ...result });
  setBusy(false);
  showReport();
}

function click(frequency) {
  const rate = ctx.sampleRate;
  const out = new Float32Array(Math.round(rate * 0.03));
  for (let i = 0; i < out.length; i++) out[i] = Math.sin((2 * Math.PI * frequency * i) / rate) * Math.exp(-i / (rate * 0.006));
  return out;
}

async function record(index) {
  const rate = ctx.sampleRate;
  const bpm = Math.min(220, Math.max(40, Number($('bpm').value) || 90));
  const bars = Math.min(16, Math.max(1, Math.round(Number($('bars').value) || 4)));
  const beat = (60 / bpm) * rate;
  const countIn = Math.round(beat * 4);
  const length = Math.round(beat * 4 * bars);
  const lag = Math.round((Number($('offset').value) / 1000) * rate);
  const frames = countIn + length + Math.max(0, lag) + Math.round(rate * 0.2);

  const play = new Float32Array(frames);
  const beats = $('click').checked ? 4 + bars * 4 : 4;
  for (let b = 0; b < beats; b++) mixInto(play, click(b % 4 === 0 ? 1600 : 1000), Math.round(b * beat), 0.5);
  if (index === 1) mixInto(play, takes[0].samples, countIn, Number($('vol1').value));

  const target = $(index ? 'rec2Result' : 'rec1Result');
  target.textContent = 'Läuft: erst vier Schläge Vorzähler …';
  target.className = 'result';
  setBusy(true);
  const { rec, aborted, dropped } = await run(play, frames, true);
  if (aborted) {
    target.textContent = 'Abgebrochen, nichts gespeichert.';
  } else {
    takes[index] = { samples: alignTake(rec, lag, countIn, length), rate };
    if (index === 0) {
      takes[1] = null;
      $('rec2Result').textContent = '';
    }
    const db = peakDb(takes[index].samples);
    const clipped = db > -0.2;
    target.textContent = `Gespeichert. Spitzenpegel ${db.toFixed(1)} dB` + (clipped ? ' – übersteuert, mehr Abstand halten.' : '') + (dropped ? `\nAussetzer: ${dropped} Samples` : '');
    target.className = 'result ' + (clipped || dropped ? 'bad' : 'good');
    report.aufnahmen.push({ stimme: index + 1, bpm, takte: bars, versatzMs: Number($('offset').value), pegelDb: Number(db.toFixed(1)), aussetzer: dropped });
  }
  setBusy(false);
  showReport();
}

function mix() {
  const rate = takes[0].rate;
  const out = new Float32Array(takes[0].samples.length);
  mixInto(out, takes[0].samples, 0, Number($('vol1').value));
  // Positiver Wert = Stimme 2 später.
  if (takes[1]) mixInto(out, takes[1].samples, Math.round((Number($('nudge').value) / 1000) * rate), Number($('vol2').value));
  return out;
}

async function play() {
  setBusy(true);
  const data = mix();
  await run(data, data.length, false);
  setBusy(false);
}

function save() {
  const url = URL.createObjectURL(new Blob([encodeWav(mix(), takes[0].rate)], { type: 'audio/wav' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: 'zwei-stimmen.wav' });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

$('start').onclick = start;
$('calibrate').onclick = () => calibrate(false);
$('verify').onclick = () => calibrate(true);
$('rec1').onclick = () => record(0);
$('rec2').onclick = () => record(1);
$('stop').onclick = () => node.port.postMessage({ type: 'stop' });
$('play').onclick = play;
$('save').onclick = save;
$('nudge').oninput = () => {
  $('nudgeValue').textContent = `${$('nudge').value} ms`;
  report.verschiebungNachGehoerMs = Number($('nudge').value);
  showReport();
};
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('report').value);
    $('copy').textContent = 'Kopiert';
  } catch {
    $('report').select();
    $('copy').textContent = 'Bitte von Hand kopieren';
  }
};
showReport();
