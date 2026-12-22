// Worüber gerade Ton kommt. In der Android-App sagt es das System (OutputPlugin.java),
// im Browser verraten es höchstens die Gerätenamen.

import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { useEffect, useState } from 'react';

export type Output = 'kabel' | 'bluetooth' | 'lautsprecher' | null;

interface OutputPlugin {
  current(): Promise<{ kind: Output }>;
  addListener(event: 'changed', listener: (data: { kind: Output }) => void): Promise<PluginListenerHandle>;
}
const plugin = registerPlugin<OutputPlugin>('Output');

/** Aus Gerätenamen lässt sich nur Bluetooth erkennen, alles andere bleibt offen. */
export function outputFromLabels(labels: string[]): Output {
  return labels.some((label) => /bluetooth|airpods|buds/i.test(label)) ? 'bluetooth' : null;
}

export function watchOutput(notify: (output: Output) => void): () => void {
  let done = false;
  const tell = (output: Output) => !done && notify(output);
  if (Capacitor.isNativePlatform()) {
    const handle = plugin.addListener('changed', ({ kind }) => tell(kind));
    plugin.current().then(({ kind }) => tell(kind), () => tell(null));
    return () => {
      done = true;
      handle.then((h) => h.remove(), () => {});
    };
  }
  const devices = navigator.mediaDevices;
  if (!devices?.enumerateDevices) return () => {};
  const look = () => devices.enumerateDevices().then((list) => tell(outputFromLabels(list.map((d) => d.label))), () => {});
  look();
  devices.addEventListener?.('devicechange', look);
  return () => {
    done = true;
    devices.removeEventListener?.('devicechange', look);
  };
}

export function useOutput(): Output {
  const [output, setOutput] = useState<Output>(null);
  useEffect(() => watchOutput(setOutput), []);
  return output;
}
