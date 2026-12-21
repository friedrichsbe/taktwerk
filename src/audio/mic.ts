/**
 * Das Mikrofon so roh wie möglich. Echounterdrückung, Rauschfilter und automatische
 * Lautstärke sind für Sprache gebaut und verbiegen Instrumentenklang.
 */
export function openMicrophone(): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
  });
}

export function closeStream(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop());
}

/** Eine verständliche Meldung statt des Fehlernamens. */
export function microphoneProblem(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError') return 'Das Mikrofon ist nicht freigegeben. Erlaube es in den Einstellungen der App.';
  if (name === 'NotFoundError') return 'Kein Mikrofon gefunden.';
  if (name === 'NotReadableError') return 'Das Mikrofon ist gerade von einer anderen App belegt.';
  return 'Das Mikrofon ließ sich nicht starten.';
}
