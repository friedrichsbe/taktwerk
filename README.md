# Taktwerk (Arbeitstitel)

Begleiter für Trompete und Gitarre. Ohne Netz, ohne Konto: Alles bleibt auf dem Gerät.

## Was drin ist

- **Takt:** Metronom auf der Audio-Uhr mit einer Amsel, die dirigiert. 20 bis 300 Schläge, 14 Taktarten
  samt 5/4 und 7/8, Betonungen je Zählzeit, Unterteilung mit Swing, fünf Klänge. Tempo-Treppe mit
  stillem Takt zum Selberzählen. Antippen der Bühne macht daraus einen Notenständer.
  Übungstempi je Stück: Die App merkt sich, wie schnell es zuletzt ging und wohin es soll.
- **Tuner:** transponierend (B, C, Es, F) oder Gitarrensaiten, a′ von 432 bis 448 Hz, Notenbild,
  Verlauf der letzten Sekunden, Referenzton. Auf Wunsch merkt er sich, welche Töne gern zu hoch oder
  zu tief geraten.
- **Studio:** Je Stimme ein Vogel auf der Leitung. Stimmen nacheinander übereinander aufnehmen, mit Vorzähler, Anläufen, Schleife und
  Einmessen der Verzögerung. Einzelne Takte neu einspielen, Zoom, Hinweis bei Bluetooth und ohne Kopfhörer. Ablauf mit Probenbuchstaben (Taktwechsel, accel. und rit., Fermate,
  Wiederholung), dirigiert von der Amsel. Klang je Stimme, Bühne zum Platzieren, vier Räume.
  Ausgabe als WAV, als einzelne Stimmen oder als Sicherung.
- **Heft:** schreibt die Übezeit mit, als Kalender in Notenwerten. Nachtragen, CSV und JSON. Von hier geht es zu den
  Einstellungen (Besetzung, Stimmton, Verzögerung, Sicherung).
- **Erster Start:** drei Schritte, jeder lässt sich auslassen.

Noch nicht gebaut (siehe `docs/PRD.md`): hell/dunkel umschalten,
FLAC-Verkleinerung, eigene Android-Audio-Brücke (Oboe). Die Web-Fassung ist noch nirgends veröffentlicht.

## Befehle

| Befehl | Wirkung |
| --- | --- |
| `npm run dev` | Am PC entwickeln (http://localhost:5173) |
| `npm run handy` | Am Handy im selben WLAN ausprobieren (https, Zertifikatswarnung bestätigen) |
| `npm test` | Tests für die Rechnungen und die Audio-Bausteine |
| `npm run build` | Web-Fassung (PWA) nach `dist/` |
| `npm run icons` | App-Symbole neu zeichnen |

## APK bauen (Test-Fassung)

In PowerShell, im Projektordner:

```powershell
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"; $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"; npm run apk
```

Ergebnis: `android/app/build/outputs/apk/debug/app-debug.apk`

Die Test-Fassung ist mit dem Entwickler-Schlüssel dieses PCs signiert. Sie muss einmal
deinstalliert werden, bevor die veröffentlichte Fassung installiert werden kann.

## Neue Version veröffentlichen

1. Version in `package.json` erhöhen, committen und hochladen.
2. Im Projektordner ausführen und das Passwort des Signierschlüssels eingeben:

```powershell
node scripts/release.mjs --publish
```

Der Schlüssel liegt in `%USERPROFILE%\taktwerk-schluessel\`, nicht im Projekt.
**Schlüssel und Passwort sichern:** Geht eins davon verloren, lässt sich die installierte App
nicht mehr aktualisieren.

## Installieren mit Obtainium

In Obtainium „App hinzufügen“ und als Quelle
`https://github.com/friedrichsbe/taktwerk` eintragen.
