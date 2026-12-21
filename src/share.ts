import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  // In Stücken, weil ein einziger Aufruf bei großen Dateien den Stapel sprengt.
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

/** Dateiname ohne Zeichen, die Android oder Windows nicht mögen. */
export const safeFileName = (title: string) => title.replace(/[\\/:*?"<>|\x00-\x1f]+/g, ' ').trim().slice(0, 60) || 'Taktwerk';

/**
 * Gibt eine Datei heraus: in der App über das Teilen-Menü von Android,
 * im Browser als Download.
 */
export async function saveFile(name: string, bytes: Uint8Array, type: string) {
  if (Capacitor.isNativePlatform()) {
    const { uri } = await Filesystem.writeFile({ path: name, data: toBase64(bytes), directory: Directory.Cache });
    try {
      await Share.share({ files: [uri], dialogTitle: name });
    } catch (error) {
      // Das Menü ohne Wahl zu schließen ist kein Fehler.
      if (!/cancel/i.test(String(error))) throw error;
    }
    return;
  }
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
