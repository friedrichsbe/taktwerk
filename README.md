# Taktwerk (Arbeitstitel)

Takt mit dirigierender Amsel. Ohne Netz, ohne Konto.

## Befehle

| Befehl | Wirkung |
| --- | --- |
| `npm run dev` | Am PC entwickeln (http://localhost:5173) |
| `npm run handy` | Am Handy im selben WLAN ausprobieren (https, Zertifikatswarnung bestätigen) |
| `npm test` | Tests für Taktgeber, Tempo und Schlagfigur |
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
