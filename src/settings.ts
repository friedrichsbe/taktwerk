/**
 * Kleine Einstellungen im Gerät. Kaputte oder fehlende Werte fallen auf den Standard zurück.
 * Gelesen werden nur die Namen aus `defaults`: Sammlungen mit freien Schlüsseln gehören in ein Feld darin.
 */
export function loadSettings<T extends object>(key: string, defaults: T): T {
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? '{}');
    const result = { ...defaults };
    for (const name of Object.keys(defaults) as (keyof T)[]) {
      const value = stored?.[name];
      const fallback = defaults[name];
      // `null` als Standard erlaubt jeden Wert, sonst muss die Art passen.
      if (value !== undefined && (fallback === null || typeof value === typeof fallback)) result[name] = value;
    }
    return result;
  } catch {
    return { ...defaults };
  }
}

export function saveSettings(key: string, value: object) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Privater Modus oder voller Speicher: Dann gilt die Einstellung nur bis zum Schließen.
  }
}
