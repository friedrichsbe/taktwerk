# Gestaltung

**Gewählt am 21.12.2026: Richtung B, „Die Amsel dirigiert“.** Scherenschnitt, eine Amsel als Dirigent.
Vorlage: `design/canvas/project/Amsel.dc.html` (online: https://claude.ai/artifact/WznBH9EsQB9Yr275r52Nzs).
Erster Start, Übungstempi und Einstellungen: `design/ankommen/`, freigegeben am 22.12.2026.
Papierkante der Amsel und Vögel im Studio: `design/feinschliff/`, Variante A, freigegeben am 22.12.2026.

Dieses Dokument ersetzt die visuellen Vorgaben in Sektion 10 des PRD (Farben, Schriften, „Precision Flat Minimalism“).

## Wunsch

Seriös und elegant, dabei niedlich und spielerisch. Für einen Musiker und Künstler, der ernst genommen werden will.

## Vorgaben zur gewählten Richtung

- Der Zeichenstil der Vorlage bleibt die Grundlage.
- Die Animationen sind fließend **und** der Schlag ist trotzdem eindeutig ablesbar. Im Zweifel gewinnt der Takt.
- Die Amsel soll richtig gut aussehen.
- Der Hintergrund sieht gut aus und lenkt nicht ab. Er bewegt sich nicht.
- Ganz am Ende gibt es eine eigene Runde nur für den Feinschliff.

## Bausteine

| Rolle | Wert |
| --- | --- |
| Himmel (Grund) | `#2a45b8` |
| Hügel | `#1f3488` |
| Amsel, Tinte | `#16141a` |
| Papier | `#f8f6ef` |
| Schnabel, Sonne, aktiver Schlag | `#f5b81f` |
| Taktstockspitze | `#ee6a4d` |
| Blatt | `#2f8a63` |
| Titel und Zahlen | Young Serif, Versalziffern |
| Bedienung | Karla |

Formen wirken von Hand geschnitten: leicht unregelmäßig, keine exakten Kreise oder gleichen Eckenradien.

## Die Vögel

- Die Amsel hat immer einen weißen Papierrand (`Edge` in `takt/Amsel.tsx`), damit sie sich vom Blau abhebt.
- Im Studio ist jede Stimme ein Vogel: Gelb Trompete, Grün Gitarre, Grau alles andere. Stumm schläft er,
  ohne Aufnahme bleibt sein Platz auf der Leitung leer.
- Solange aufgenommen wird, bewegt sich kein Vogel. Die Bühne in „Bühne und Raum“ behält die Instrumente.

## Dirigieren

Die Figur ist so gezeichnet, wie man einen Dirigenten vom Pult aus sieht: Im Vierertakt geht die Zwei nach rechts,
die Drei nach links. Vor der ersten Eins steht immer ein stiller Auftakt.

## Arbeitsweise

1. Neue Screens werden zuerst als Entwurf gezeigt und dann gebaut.
2. Jeder Screen braucht mindestens ein Detail, das nur aus der Welt eines Musikers stammen kann.
3. Ernst, solange gespielt wird. Charme davor und danach. Tuner, laufende Aufnahme und Mixer bleiben ruhig und exakt.

## Nicht verwenden

- Fast-Schwarz mit einer einzelnen Akzentfarbe
- Cremefarbenes Papier mit Serifenschrift und Terrakotta oder Messing als Gesamtbild
- Gleichförmige abgerundete Karten untereinander
- Inter als bequeme Standardschrift
- Verläufe, Emojis als Icons, Konfetti, Punkte, Streak-Druck

## Liste für den Feinschliff

- Flügel und Körper der Amsel feiner zeichnen, Gelenk sichtbar mitschwingen lassen
- Blinzeln und kleine Regungen im Stillstand
- Querformat und Tablet (Notenständer)
- Übergänge zwischen den Bereichen
