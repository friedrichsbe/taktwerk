# Musiker-Begleiter

Offline-App (PWA und Android-APK) für Trompete und Gitarre. Kein Backend, kein Konto.

- Anforderungen: `docs/PRD.md`
- Gestaltung: `docs/DESIGN.md`. Vor jeder Arbeit an der Oberfläche lesen; bei Widersprüchen gilt sie vor dem PRD.
- `spike/` enthält Wegwerf-Tests, `design/` die Entwürfe. Beides ist nicht die App.
- App: `src/` (React, TypeScript), je Bereich ein Ordner (`takt`, `tuner`, `studio`, `heft`, erster Start in `start`). Audio-Thread in `public/click.worklet.js` und `public/record.worklet.js`, Android in `android/`. Befehle: `README.md`.
- Zeit im Studio kommt nur aus `studio/score.ts` (mit und ohne Ablauf); Klang, Raum und Bühne aus `studio/stage.ts`. Abhören und WAV-Export nutzen denselben Signalweg in `engine.ts`.
- Die Vögel im Studio zeichnet `studio/Bird.tsx`; wer wo sitzt und wie es ihm geht, rechnet `studio/orchestra.ts`.
- Was sich öffnen lässt (Schublade, Seite, Vollbild), meldet sich mit `useBack` aus `src/back.ts` an, damit die Zurück-Geste es schließt.
- Einstellungen, die mehrere Bereiche zugleich sehen (Verzögerung, Pult, Besetzung), laufen über `useShared`/`changeShared` in `settings.ts`.
- „Alles sichern“ (`studio/archive.ts`) umfasst Stücke, Heft und Pult. Neue Daten der Nutzenden gehören mit hinein.
- `loadSettings` liest nur die Schlüssel der Vorgabe; Sammlungen mit freien Schlüsseln in ein Feld legen.
- Rechnungen (Taktmuster, Schlagfigur, Tonhöhe, Mischung, Sicherung, Übezeit) stehen ohne Browser-APIs in eigenen Dateien und haben Tests. Web Audio fasst im Studio nur `studio/engine.ts` an.
- Eine neu eingespielte Stelle wird in eine Kopie des alten Takes gesetzt (`patch` in `model.ts`, `takes.ts`); ein Take ist immer eine durchgehende Datei.
- Aufnahmen: erst der Ton in die Datenbank, dann der Verweis. Gelöschter Ton wird erst beim nächsten App-Start entfernt, damit „Rückgängig“ geht.
- Timing läuft nur über die Audio-Uhr, nie über `setInterval`. Bewegungen werden direkt am SVG gezeichnet, nicht über React-State.
- Kein `vite-plugin-pwa`: Windows blockiert hier die native Rollup-Datei. Den Offline-Cache schreibt `vite.config.ts` selbst.
- Veröffentlichen: `node scripts/release.mjs --publish` (fragt das Passwort des Schlüssels ab; Schlüssel und Passwort nie ins Repository). Version nur in `package.json`.
