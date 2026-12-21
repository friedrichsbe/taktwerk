# Taktwerk — PRD & Technical Design Specification

**Dokumentstatus:** Execution-Ready Spec v1.0 (Stand: Dezember 2026)

**Arbeitstitel:** *Taktwerk* (Local-First Ensemble Companion)

**Plattformen:** Android (APK via GitHub Releases / Obtainium) & Installierbare PWA (Browser)

**Architektur-Prinzip:** 100 % Local-First · Zero Backend · Zero Cloud · Zero Account · Open-Source-Distribution

### Explizite Grundannahmen (Assumptions)

1. **Einzelentwickler- + KI-Workflow:** Umsetzung erfolgt primär solo mit KI-Coding-Assistenten (z. B. Claude Code, Gemini, Cursor). Architektur, Typisierung und Modul-Grenzen sind gezielt auf deterministische Code-Generierung und automatisierte Tests ausgelegt.
2. **Primäre Hardware-Basis:** Moderne Android-Smartphones (Android 10+, ARM64, z. B. Samsung Galaxy S-Serie / Pixel) sowie Desktop-/Mobile-Chromium-Browser; Fokus auf kabelgebundene Kopfhörer für Overdubbing (Bluetooth bleibt nutzbar mit aktiver Latenzwarnung).
3. **Musikalische Kern-Domäne:** Primär **Trompete** (insb. B-Trompete, transponierend, Blas-/Sinfonieorchester-Kontext mit 442/443 Hz Stimmton) und **Gitarre** (Konzert-/E-Gitarre, Standard- & Alternate-Tunings), flexibel erweiterbar auf beliebige Stimmen (z. B. Flügelhorn, Bass, Gesang).
4. **Statische Distribution:** Auslieferung der PWA über **GitHub Pages** (statische Dateien, keine Serverlogik, null Tracking) und signierte APKs über **GitHub Releases** (kompatibel mit **Obtainium**).

## Ursprüngliche Idee (Wortlaut)

> Ich möchte eine android app entwickeln mit KI, die ich per APK, Browser Installation PWA oder obtainium von github bekommen kann. ich spiele trompete und gitarre und wünsche mir eine app, die für mich ein companion wird: Metronom, Stimmgerät, Aufnahmen + Wiedergabe nach Stimmen sodass ich mein eigenes orchester werden kann. Evtl später sogar eine historie wann ich welches instrument gespielt habe. Taktgeber, Dirigent allgemein: kein backend, keine server, keine cloud, kein account. schreib bitte das prd dazu!

## Ergänzung: Designwunsch (21.12.2026)

> Dieser Abschnitt kam nach dem Gemini-PRD dazu. **Bei Widersprüchen hat er Vorrang**, insbesondere vor „ohne Verspieltheit“ (Sektion 10), „physikalisch-präzise statt verspielt“ (Motion Principles) und „ohne dekorativen Ballast“ (Sektion 2).

**Wunsch des Auftraggebers:** Vom Feeling und Design soll die App seriös und elegant sein, aber auch etwas Niedliches, Spielerisches haben. Sie soll zu einem Musiker und Künstler passen, der auch ernst genommen werden will.

Die Ausgestaltung steht in [DESIGN.md](DESIGN.md). Sie ersetzt die visuellen Vorgaben aus Sektion 10.

# 1. Executive Summary

**Taktwerk** ist eine 100 % lokale, serverlose Android-App und Progressive Web App (PWA), die Metronom, transponierendes Präzisions-Stimmgerät, visuellen Dirigenten und mehrspuriges Stimmen-Aufnahmestudio in einer einzigen, verzögerungsarmen Oberfläche vereint. Statt fünf fragmentierte Apps mit Accounts, Abos, Werbebannern und Cloud-Zwang zu jonglieren, erhalten Multi-Instrumentalisten (insbesondere Trompeter und Gitarristen) einen sofort einsatzbereiten Übe- und Arrangier-Begleiter, mit dem sie sich selbst als eigenes mehrstimmiges Orchester aufnehmen, mischen und dirigieren lassen können — inklusive lokaler Übe-Historie und offenem Datei-Export.

- **Core Value Proposition:** Vom Stimmen über das saubere Takt- und Dirigiergefühl bis zur latenzkompensierten Mehrspur-Aufnahme nach Stimmen in unter zehn Sekunden — komplett offline, ohne Login und mit voller Datenhoheit.
- **Primary Target Audience:** Ambitionierte Hobby-, Vereins- und Semi-Profi-Musiker (Multi-Instrumentalisten, Blechbläser + Gitarristen), die ihre Stücke allein einspielen, mehrstimmige Sätze üben und eine datensparsame, werbefreie Werkzeug-App bevorzugen.
- **Key Differentiator:** Die nahtlose Verbindung aus **musikspezifischem Blas-/Zupf-Tuner** (inkl. Transposition B/Es/F/D/C, deutscher H/B-Notation, 440–444 Hz), **echtem visuellem Dirigier-Taktgeber** (Schlagfiguren mit Iktus, Auftakt & Tempo-Map) und **stimmenbasiertem Multitrack-Overdubbing mit automatischer Latenzkompensation** — vollständig ohne Backend und über APK, Obtainium oder PWA installierbar.
- **Why This Product Should Exist Now:** Moderne Browser-APIs (AudioWorklet, OPFS, WebAssembly) und ausgereifte KI-gestützte Entwicklungsworkflows ermöglichen erstmals eine Audio-App in Studio-Qualität ohne eigene Serverkosten. Gleichzeitig steigt die Frustration über Abo-Paywalls (Moises, Soundbrenner, BandLab, Ultimate Guitar) und Kontozwang bei simplen Alltags-Werkzeugen drastisch.

# 2. Product Vision

- **Long-Term Vision:** Taktwerk wird zum offenen, standardsetzenden „Taschen-Konservatorium & Mini-Orchester“ für Solo-Musiker — ein langlebiges, unabhängig nutzbares Instrument-Werkzeug, das auch in zehn Jahren ohne laufende Firmenserver exakt so funktioniert wie am ersten Tag.
- **Mission Statement:** *„Mach jeden Musiker zu seinem eigenen Ensemble — mit Studio-Präzision, null Ablenkung und 100 % Eigentum an den eigenen Tönen.“*
- **Product Philosophy:**
    1. **Local-First & Zero-Trust by Default:** Keine Daten verlassen das Gerät ohne expliziten Export durch den Nutzer.
    2. **Instrument First, UI Second:** Kontrastreiches, auf 1,5 m Entfernung (Notenständer-Distanz) lesbares Interface ohne dekorativen Ballast.
    3. **Time Is Sacred:** Rhythmus-Scheduling und Latenzkompensation werden auf Sample-Ebene gelöst, nie mit ungenauen UI-Timern.
    4. **Offene Formate statt Lock-In:** Projekte sind exportierbare ZIP-Bundles (WAV/FLAC + JSON-Metadaten); Historie ist JSON/CSV.
    5. **Progressive Complexity:** Sofort nutzbar als simples Metronom/Stimmgerät; volle Tiefe (Tempo-Maps, Panorama-Orchestrierung, Intonationskurven) erscheint erst bei Bedarf.
- **Strategic Positioning:** Positioniert als **„Engineering-grade Utility“** an der Schnittstelle zwischen minimalistischen Pro-Werkzeugen (wie *Linear* / *Teenage Engineering* / *TonalEnergy*) und FOSS-Unabhängigkeit (*Obtainium / GitHub-Releases*). Keine Social-Network-Community, keine KI-Song-Spielereien, kein Abo-Lock-In.
- **Market Timing Rationale:**
    - **Technologie-Reife:** AudioWorklet + OPFS (Origin Private File System) + Capacitor-Native-Bridge erlauben 2026 echte Multitrack-Workflows in einer einzigen Codebasis.
    - **Abo-Müdigkeit:** Klassische Musiker-Apps (z. B. *Soundbrenner Plus*, *Ultimate Guitar Pro*, *Moises*, *Fender Tune+*) haben Grundfunktionen zunehmend hinter 5–15 €/Monat-Abos und Login-Walls verschoben.
    - **Independent Android Distribution:** Die Kombination aus PWA + signiertem GitHub-Release + Obtainium etabliert sich bei technikaffinen Android-Nutzern als bevorzugter Vertriebskanal jenseits des Google Play Stores (0 € Store-Gebühr, keine Review-Verzögerungen, volle Transparenz).

# 3. Problem Analysis

### Spezifische Pain Points

1. **App-Fragmentierung auf dem Notenständer:** Für eine einzige Übesession braucht man heute oft ein separates Metronom, einen Tuner (der häufig keine B-Trompete transponiert), einen Diktiergerät-Ersatz und eine Mobile-DAW für Overdubs. Jeder App-Wechsel reißt den Spielfluss ab und killed das laufende Tempo oder Mikrofon-Focus.
2. **Transpositions- & Stimmton-Ignoranz:** Die meisten kostenlosen Tuner zeigen nur internationale Konzertton-Namen (Bb, B) bei festem A4 = 440 Hz. Im deutschsprachigen Raum spielen Trompeter jedoch **B-Trompete** (gespieltes C = klingendes B/int. Bb), nutzen **H** statt **B** und stimmen im Orchester/Blasorchester oft auf **442 Hz** oder **443 Hz**.
3. **Click-Müdigkeit & fehlende visuelle Führung:** Akustische Klicks sind bei lauten Blechblasinstrumenten (Trompete: 95–110 dB in 1 m Abstand) kaum hörbar oder übersteuern das Kopfhörer-Monitoring. Ein reines Blinklicht ersetzt keine **echte Dirigierbewegung** (Auftakt/Vorbereitungsschlag, Schlagfigur, Iktus, Dynamik).
4. **Latenz-Chaos bei „Eigenes-Orchester“-Aufnahmen:** Einfache Recorder erlauben kein synchrones Overdubbing; DAWs (BandLab, n-Track, Cubasis) sind für das schnelle Einspielen von zwei Trompetenstimmen + Gitarrenbegleitung überladen, erfordern Accounts/Cloud-Sync und lassen Aufnahmen ohne Latenz-Korrektur auseinanderlaufen.
5. **Fehlende Verbindung von Üben & Dokumentation:** Musiker wissen nach Monaten nicht mehr, wie oft sie Trompete vs. Gitarre geübt haben, bei welchem Tempo ein Stück stabil lief oder wie sich ihre Intonations-Tendenz (z. B. C#5 auf der B-Trompete konstant zu tief) entwickelt hat.

### Aktuelle Alternativen & warum sie scheitern

- **TonalEnergy Tuner & Metronome:** Exzellentes DSP/Tuner-Modul, aber veraltetes, überfrachtetes UI, kein echtes stimmenbasiertes Multitrack-Orchester-Studio, keine offene JSON/ZIP-Architektur, kein PWA/Obtainium-Support.
- **BandLab / Soundtrap:** Mächtiges Multitrack-Recording, aber Cloud- & Account-Zwang, Social-Feed-Bloat, kein Blasorchester-Tuner, kein Dirigent.
- **Soundbrenner:** Gutes Metronom, aber aggressives Upselling auf Hardware & Plus-Abo, Account-Bindung, kein Multitrack-Recorder.
- **Audacity / Reaper (Desktop):** Hervorragende Qualität, aber völlig ungeeignet für schnelles mobiles Üben direkt am Notenständer auf Android.
- **Standard-Sprachmemo + manuelle Notiz-App:** Null Synchronisation zwischen Stimmen, keine Tempo-Führung, kein Intonations-Feedback, kein Tracking.

### Marktlücke (Opportunity Gap)

Es existiert **keine** moderne, werbefreie, komplett offline arbeitende Android/PWA-Suite, die **Bläser- + Gitarristen-Präzision (Transposition, 442 Hz, Dirigent)** direkt mit einem **stimmengruppierten One-Tap-Overdub-Studio** und **automatischer, lokaler Übe-Historie** koppelt.

# 4. Target Users

### Persona 1: Der Multi-Instrumentalist & Arrangierer (Primary User)

- **Name:** Lukas, 23 Jahre, Wirtschaftsingenieur-Student / Young Professional (DACH-Raum).
- **Demografie:** Technikaffin, spielt seit 12 Jahren B-Trompete (Musikverein / Bigband) und seit 6 Jahren Akustik-/E-Gitarre im Wohnzimmer.
- **Verhalten:** Übt 3–5×/Woche 20–45 Minuten, häufig abends in der Wohnung oder im Probenraum. Baut sich gern eigene 3- bis 5-stimmige Arrangements (z. B. 2 Trompeten + Rhythmus-/Lead-Gitarre + Bass-Gitarre/Ersatz).
- **Technische Raffinesse:** Hoch. Nutzt Android-Flagship (Samsung Galaxy S-Serie), installiert Apps teils via Obtainium/GitHub, bevorzugt JSON-Exports, Dark Mode, cleane UIs ohne Gamification-Kitsch.
- **Ziele:** Schneller Start ohne Anmelde-Reibung, präzise Intonation (442 Hz, H/B-Notation), Stimmen sofort übereinanderlegen, später Fortschritt und Übezeit nach Instrument nachvollziehen.
- **Schmerzpunkte:** Übersteuerte Diktiergerät-Spuren, zeitlicher Versatz beim Overdubbing, fehlendes visuelles Taktgefühl beim lauten Trompetenspielen.
- **Buying Intent / Commitment:** Würde sofort als Open-Source-Nutzer einsteigen; hohe Bereitschaft für freiwilliges Sponsoring (10–25 € einmalig) bei herausragender Qualität.
- **Typischer Workflow:** Smartphone auf Notenständer (Querformat oder Hochformat), Kabelkopfhörer/IEM rein → 10 s Stimmen (B-Trompete, 442 Hz) → neues Projekt → Taktgeber/Dirigent 4/4 bei 112 BPM → Spur 1 („Gitarre Rhythmus“) einspielen → Spur 2 („Trompete 1“) darüber aufnehmen → Spur 3 („Trompete 2“) → Panning leicht links/rechts → Mix anhören & als WAV/Bundle exportieren.
- **Geräte:** Android-Smartphone (Primary), Android-Tablet auf Notenständer (Secondary), Desktop-Browser (PWA für Export/Nachbearbeitung).
- **Quote:** *„Ich brauche kein Mini-Spotify und keinen Cloud-Account — ich will mich einfach hinstellen, zwei Gitarrenspuren und drei Trompetenstimmen sauber übereinanderlegen und wissen, dass es im Takt ist.“*

### Persona 2: Der Blasorchester-/Musikvereins-Spieler (Secondary User)

- **Name:** Hannah, 34 Jahre, Berufsmusikerin im Ehrenamt (Waldhorn / Trompete / Posaune).
- **Demografie:** Weniger technikaffin als Lukas, installiert primär die PWA per Browser-Link („Zum Startbildschirm hinzufügen“) oder über geteilte APK.
- **Verhalten:** Übt Orchesterstimmen zu Hause; spielt im Verein auf 442–443 Hz; möchte kniffelige Stellen (z. B. Taktartwechsel 3/4 → 5/8) üben.
- **Technische Raffinesse:** Mittel. Nutzt Standard-Android, möchte klare Knöpfe ohne Audio-Jargon („Buffer Size“, „Sample Rate“ sollen automatisch oder versteckt im Experten-Menü liegen).
- **Ziele:** Zuverlässiges Stimmen mit Transposition, optische Hilfe bei schwierigen Taktwechseln/Auftakten, einzelne Übestimmen schnell abhören.
- **Schmerzpunkte:** Versteht englische Note-Names (Bb/B Verwirrung) nicht intuitiv; gibt frustriert auf, wenn Aufnahmen hallig oder asynchron klingen.
- **Quote:** *„Wenn ich mir endlich nicht mehr selbst überlegen muss, ob mein Tuner jetzt ‚B‘ oder ‚H‘ meint, und ich den Auftakt als echte Dirigierhand sehe, spare ich mir jede Probe Peinlichkeiten.“*

### Persona 3: Der Arrangement-Tüftler & Songwriter (Power User)

- **Name:** David, 29 Jahre, Indie-Produzent & Gitarrist mit Nebeninstrument Flügelhorn.
- **Verhalten:** Nutzt Tempo-Maps mit Accelerando/Fermaten, mehrere Alternate-Tunings (Drop D, Open G, DADGAD), organisiert 15–20 Takes pro Idee, exportiert rohe WAV-Stems regelmäßig in Ableton/Reaper auf dem PC.
- **Ziele:** Sample-genaues Punch-In/Out, A/B-Takes pro Stimme, sauberes Gain-Staging, ZIP-Stem-Export mit BPM- & Marker-JSON.
- **Quote:** *„Die App ersetzt nicht Reaper — sie fängt Ideen so sauber ein, dass ich die Stems direkt auf die Grid ziehen kann.“*

### Persona 4: Instrumentallehrer / Ensemble-Leiter (Optional / Admin-naher Nutzer)

- *Anmerkung:* Da kein Backend/Enterprise-Mandantensystem existiert, tritt diese Rolle nur **offline-lokal** auf (z. B. nutzt ein Trompetenlehrer Taktwerk auf einem Tablet im Unterricht, schaltet zwischen Schüler-Stimmprofilen/Noten um und teilt eine fertige Übe-Begleitspur per .taktwerk.zip via Signal/USB/Local-Share an Schüler).

# 5. Core Product Strategy

- **Product Category:** Local-First Musician Companion & Pocket Multitrack Studio (Audio Utilities / Creative Tools).
- **Core Wedge:** Die Kombination aus **Bläser-/Gitarren-Stimmgerät + visuellem Dirigenten + sofortigem Overdub-Recorder** („Record Voice 2 over Voice 1 in 2 Taps“). Das Stimmgerät & Metronom gewinnen den täglichen Gewohnheits-Slot; der Stimmen-Recorder liefert das „Wow“-Erlebnis.
- **Expansion Opportunities:**
    1. **Stimmen-Templates & Satzbau-Presets:** Vorlagen wie „Brass Trio“, „Bigband Horn Section (5 Stimmen)“, „Akustik-Duo + Lead“.
    2. **Automatische Übe-Historie & Intonations-Heatmaps:** Passiv aus Recorder-/Tuner-Sessions abgeleitete Instrumenten-Statistiken (Streuungsdiagramm pro Ton auf der Trompete!).
    3. **Offline MIDI/MusicXML-Guide-Import:** Import einer .musicxml- oder .mid-Stimme als visueller Noten-/Tempo-Karten-Führer oder synthetischer Referenz-Ton.
- **Retention Loops (Rein lokal, ohne Dark Patterns):**
    - *Habit Loop:* Instrument auspacken → Schnellstart-Widget/PWA-Shortcut → 10 s Stimmen → Übesession startet automatisch Timer → Abschluss zeigt kurzes „Session gespeichert: Trompete · 28 min · 116 BPM“.
    - *Creative Loop:* Unfertige Spur 1 einer Idee (z. B. Gitarren-Riff) wartet im Session-Hub auf die fehlende Trompetenstimme → starker intrinsischer Wiederkehranreiz.
    - *Progress Loop:* Lokale Wochensicht (Trompete vs. Gitarre Balance) + Tempo-Steigerung bei schwierigen Passagen.
- **Network Effects:** Bewusst **kein klassischer plattformseitiger Netzwerkeffekt** (kein Backend, keine Konten). Stattdessen **Dateibasierte Kollaboration (Indirect Sharing Loop):** Exportierte .taktwerk.zip-Projekte lassen sich über WhatsApp/Signal/Email an Bandkollegen schicken, die sie per Klick in der PWA öffnen und ihre Stimme lokal dazu einspielen.
- **Moat Potential:**
    - Höchste Vertrauenswürdigkeit durch Open-Source + Zero-Telemetry + Offline-Verlässlichkeit.
    - Tiefe Domänen-Feinheiten (Transposition + H/B + 442 Hz + Brass-Oberton-Filterung + Dirigier-Iktus), die generische Audio-Apps regelmäßig falsch machen.
    - Hoher persönlicher Datenwert im lokalen Archiv (eigene Arrangements + langfristige Übe-Historie).
- **Monetization Strategy & Pricing Model:** Primär als **Free & Open-Source Software (FOSS)** (AGPLv3 oder MIT für maximale Obtainium/Community-Akzeptanz). Langfristige optionale Kommerzialisierung (Details in Sektion 16): *Open-Core / Supporter Model* — 0 € für Core-App, freiwilliges Sponsoring, optionaler einmaliger „Supporter Key“ (offline kryptografisch verifiziert) oder kommerzielle Lizenzen für Musikschulen/Vereine.
- **Go-to-Market & Distribution Channels:**
    - **GitHub Releases + Obtainium** (signed arm64-v8a + universal APK mit stabiler SemVer-Konvention).
    - **GitHub Pages PWA** (One-Click-Test ohne Installation; ideal für Teilen per Link).
    - **Optionale FOSS-Verzeichnisse:** *IzzyOnDroid* (F-Droid-kompatibles Repo für GitHub-APKs, extrem hohe Entdeckbarkeit für Android-Power-User!).
    - **Community-Seeding:** Demo-Videos (Short-Form: „Ich spiele mit mir selbst ein 4-stimmiges Trompeten- & Gitarren-Cover nur auf dem Handy, komplett offline“), Posts in r/trumpet, r/brass, r/guitar, r/fossdroid, r/selfhosted & lokalen Musikvereinen.
- **Viral Mechanics:** Export von fertigen Mehrspur-Mixes mit optionalem, dezentem Wasserzeichen-Splitscreen-Video („4-Spur-Kachel-Export“, V1/Future) oder teilbaren .taktwerk.zip-Jam-Templates, die direkt in der Web-PWA ohne App-Installation abspielbar sind.

# 6. Competitive Analysis

| Wettbewerber | Typ | Stärken | Schwächen | Preismodell | UX-Qualität | Marktposition | Chancen, sie zu übertreffen |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **TonalEnergy Tuner & Metronome** | Direkt | Goldstandard für Blasorchester-Intonation, Transposition, Analyse-Smileys | Überladenes, altbackenes UI; kein echtes Mehrspur-Stimmenstudio; kein PWA/FOSS | Einmalpreis (~5–6 €) + In-Apps | Mittel (stark verschachtelt) | Platzhirsch bei Profis & Bläsern | Modernes minimalistisches UI, echte Mehrspur-Orchestrierung, offene Daten, Zero-Paywall |
| **Soundbrenner** | Direkt (Metronom) | Poliertes UI, starker Haptik-/Smartwatch-Fokus | Account-Zwang, aggressives Abo-Upselling, kein Fokus auf Bläser-Tuner/Multitrack | Freemium + ~5–9 €/Mo | Sehr gut | Marktführer bei modernen Metronomen | Kein Account, kein Abo, echter visueller Dirigent + integriertes Aufnahmestudio |
| **BandLab** | Indirekt (Mobile DAW) | Kostenloses Multitrack, cloudbasiert, viele Effekte | Online-/Account-Zwang, Social-Media-Bloat, hoher Speicher-/Akkuverbrauch, kein Bläser-Tuner | Kostenlos (Ads/Membership) | Gut (aber überfrachtet) | Massenmarkt-Mobile-DAW | 100 % offline & lokal, 3× schnellerer Start für Übe-Workflows, integriertes Tuning & Dirigieren |
| **Moises** | Indirekt (Übe-Studio) | KI-Stem-Separation, Akkorderkennung | Stark cloud-abhängig, teures Abo, kein eigenes mehrstimmiges Overdub-Studio | Abo (~4–25 €/Mo) | Sehr gut | KI-Übe-Tool für Cover-Musiker | Fokus auf *eigene* Stimmen statt fremde MP3s; offline ohne Upload-Wartezeit |
| **Loopify / Loopy Pro** *(iOS)* | Indirekt (Looping) | Geniales Looping-Konzept (Loopy Pro) | Loopy Pro ist iOS-only; Android-Alternativen oft instabil oder hässlich | Kauf (~30 € bei Loopy Pro) | Sehr gut (iOS) / Schwach (Android) | Nische Live-Looping | Linear-arrangierbare Orchester-Stimmen + Android-First + PWA + Dirigent |
| **gStrings / PanoTuner / F-Droid Metronomes** | DIY / FOSS | Kostenlos, datensparsam, schnell | Einzel-Apps ohne Verknüpfung, keine Transpositions-Suites, kein Recording | Kostenlos / FOSS | Funktional bis schwach | Open-Source-Nische | Erste FOSS-App, die alles auf Studio-Design-Niveau bündelt |
| **Diktiergerät + Papier-Notizbuch / Excel** | Manuell | Zero Setup, volle Kontrolle, kein Lock-in | Keine Synchronisation zwischen Spuren, kein Click/Dirigent, manuelles Logging | 0 € | Minimal | Immer noch Standard im Proberaum | Automatisierte Latenz-Kompensation, stimmenweises Mischen, passive Übe-Historie |

# 7. User Experience Strategy

- **UX Principles:**
    1. **One-Thumb & Music-Stand Ready:** Alle kritischen Aktionen (Record, Stop, Play, Tap-Tempo, Transposition wechseln) sind im unteren Daumenbereich ≥ 48×48 dp; Kernwerte (BPM, Note, Taktzahl, Schlagfigur) sind aus **1,5 m Entfernung** ablesbar.
    2. **Zero-Friction Cold Start:** App öffnet in **< 800 ms** direkt im letzten Kontext oder mit 1-Tap-Zugriff auf die 3 Hauptwerkzeuge (*Taktgeber*, *Tuner*, *Studio*). Kein Splash-Screen-Geplänkel, kein „Bitte registrieren“.
    3. **Honest Audio Feedback:** Klare Unterscheidung zwischen *Aufnahmebereit*, *Aktiv scharf (Recording)* und *Clipping/Latenz-Warnung*. Bluetooth-Kopfhörer lösen eine ruhige, unaufdringliche Warn-Badge aus (kein blockierendes Popup nach erstem Bestätigen).
    4. **Destructive Safety:** Versehentliches Überschreiben einer guten Trompeten-Spur ist unmöglich — jede Aufnahme erzeugt einen nicht-destruktiven *Take*; Löschen nutzt 5-Sekunden-Undo-Toast statt nerviger Bestätigungs-Modals.
    5. **Cognitive Separation:** *Übe-Modus* (Fokus: BPM/Dirigent/Tuner, max. 3 Elemente auf dem Screen) vs. *Studio-Modus* (Wellenformen, Mixer, Panning).
- **Design Philosophy:** **Minimalistische Studio-Geometrie** — inspiriert von *Linear*, *Teenage Engineering* und *Ableton Move*. Flache 2D-Flächen, feine 1 px Hairline-Border statt wuchtiger Drop-Shadows, präzise Monospace-Ziffern (tabular-nums) für BPM, Hz, Cent und Timecodes, sparsamer Einsatz genau einer Signalfarbe für Aufnahme/Iktus und einer ruhigen Statusfarbe für „In Tune“.
- **Emotional Design Goals:** *Ruhe, Kontrolle, Studio-Präzision.* Wenn ein Musiker beim Aufnehmen ins Flow-Stadium kommt, soll die App sich wie ein verlässliches physisches Messgerät anfühlen — nie wie ein grelles Smartphone-Spiel.
- **Information Architecture Philosophy:** Flache 4-Tab-Navigation (unten auf Mobile, schlanke Left-Rail auf Tablet/Desktop):
    1. **Takt** (Metronom + visueller Dirigent)
    2. **Tuner** (Stimmgerät + Stimmton-Check)
    3. **Studio** (Projekte & Mehrspur-Stimmen)
    4. **Log** (Übe-Historie & Bibliothek; Settings als Icon oben rechts in jedem Screen erreichbar)
- **Accessibility Goals:** WCAG 2.1 AA+ Kontrast (≥ 4.5:1 Text, ≥ 7:1 Hauptzahlen wie Note/BPM). **Farbenblindheits-sicherer Tuner:** „In Tune“ / „Zu tief“ / „Zu hoch“ wird sowohl farblich (Grün/Amber/Rot) als auch **räumlich + symbolisch** (Pfeil links/rechts, zentrierte Klammer) kodiert. Screen-Reader-Labels auf allen Controls, Haptik-Metronom-Puls als Alternative für hörgeschädigte / laut übende Umgebungen.
- **Responsiveness Strategy:**
    - **Mobile Portrait (360–480 px):** Vertikales Einhand-Layout, Bottom-Navigation.
    - **Mobile Landscape / Tablet (Notenständer, 640–1280 px):** Split-View-Superkraft — z. B. links Dirigent/Tuner, rechts Mehrspur-Spurenliste; ideal, wenn das Smartphone/Tablet quer auf dem Notenpult liegt.
    - **Desktop Browser PWA (1280 px+):** DAW-artige Multi-Column-Ansicht mit Tastatur-Shortcuts (Space Play/Pause, R Record, M Metronom, T Tap Tempo, 1–8 Mute Spur).
- **Mobile-First vs. Desktop-First Reasoning:** **Streng Mobile-First** für Aufnahme, Stimmgerät und Taktgeber (Hardware sitzt direkt beim Instrument auf dem Notenständer), aber **Progressive Desktop-Enhancement** für Mischung, Arrangement-Übersicht und Datei-Export.
- **Trust & Safety UX:** Transparenter Offline-Status-Badge („100 % Lokal · 0 KB gesendet“), expliziter Speicherplatz-Indikator („24,3 GB frei · ~420 Aufnahmestunden“), keine unerwarteten Berechtigungsabfragen vor erstem Tap auf *Tuner* oder *Record*.
- **Performance UX Goals:** Visueller Dirigent & Tuner-Nadel konstant bei **60 fps** (oder 120 fps auf LTPO-Displays), Tastendruck-zu-Audio-Click-Gefühl < 10 ms, App-Shell sofort interaktiv durch Service-Worker-Precaching.

# 8. Detailed User Flows

### 8.1 Onboarding (Zero-Account First Run)

- **User Intent:** Sofort loslegen und die App passend für seine Instrumente vorkonfigurieren.
- **Screens:** Welcome Sheet → Instrument-Auswahl → Stimmton & Notations-Setup → (Optional) Audio-Schnellkalibrierung / Storage Persistence Request → Home (*Takt* oder *Studio*).
- **System Actions:**
    1. Schreibt Defaults in IndexedDB (settings Store).
    2. Fordert navigator.storage.persist() still an, um automatisches Löschen durch Android Chrome zu verhindern.
    3. Erstellt 1 vorkonfiguriertes Beispiel-Projekt („Erstes Duett – Vorlage“) mit zwei leeren Stimmen (Trompete 1 (B) & Gitarre Rhythmus).
- **Edge Cases:** Nutzer bricht ab oder klickt „Überspringen“ → App nutzt sinnvolle Defaults (442 Hz, H/B, 4/4, 100 BPM, B-Trompete + Gitarre Standard).
- **Friction Points:** Mikrofon-Erlaubnis sofort beim Start → wirkt aufdringlich.
- **UX Improvements:** **Just-in-Time Permissions** (Mikrofon erst bei erstem Wechsel in *Tuner* oder *Record*). Maximal 3 Screens (< 20 Sekunden), immer überspringbar.

### 8.2 Authentication (Entfällt → Ersetzt durch Lokales Profil & Backup-Verifikation)

- **User Intent:** Kein Login! Optional: Geräteschutz/Key-Check für kryptografisch signierte Supporter-Keys (Future) oder verschlüsselten Backup-Export.
- **System Actions:** Kein Auth-Token, kein Session-Server. Lokale Datenhaltung unter App-Sandbox (Android APK) bzw. Origin-Sandbox (PWA).
- **Edge Cases:** Browser-Cache-Löschung im Inkognito-Modus → Banner im Home-Screen warnt, falls Inkognito/nicht-persistenter Storage erkannt wird (*„Privater Browser-Modus erkannt: Aufnahmen könnten beim Schließen verloren gehen. Nutze APK oder normale Browser-Installation.“*).
- **Friction Points:** Nutzer glaubt, PWA-Daten seien automatisch in der APK vorhanden (getrennte Sandboxes!).
- **UX Improvements:** Klarer 1-Tap-Hinweis in *Einstellungen → Daten & Migration*: „Wechsle von PWA zu APK? Exportiere hier dein .taktwerk.zip Backup.“

### 8.3 Main Core Loop: „Mein eigenes Orchester“ (Overdubbing nach Stimmen)

- **User Intent:** Mehrere Trompeten- und Gitarrenstimmen nacheinander passgenau aufeinander aufnehmen und abhören.
- **Screens:** Studio → Projekt öffnen/neu → Stimme scharfstellen (Arm) → Count-In Overlay (Dirigent) → Recording → Review & Pan/Volume → Nächste Stimme aufnehmen.
- **System Actions:**
    1. Nutzer wählt Template (z. B. *Brass & Guitar*).
    2. Nutzer tippt auf Stimme 1 (*Gitarre Rhythmus*) → wählt Optional-Tuner-Check (1 Tap) → tippt REC.
    3. System prüft aktives Audio-Output-Gerät (Wired vs. Speaker vs. Bluetooth) und schaltet Acoustic Echo Cancellation / Noise Suppression / Auto Gain explizit **AUS** (echoCancellation: false, noiseSuppression: false, autoGainControl: false — essenziell für Musikinstrumente!).
    4. **Count-In:** 1 oder 2 Takte über Metronom/visuellen Dirigenten.
    5. Paralleles Abspielen aller nicht-gemuteten Spuren (ab Spur 2) via Sample-Counter-Sync; gleichzeitiges Streamen des Mikrofons über AudioWorklet in einen Chunked-PCM-Writer in **OPFS**.
    6. Bei STOP: System verschiebt den Start-Offset des neuen Takes automatisch um -measuredRoundTripLatencySamples, berechnet Peak-Waveform (Downsampling für Canvas) in einem Web Worker und legt den Take in IndexedDB + OPFS ab.
    7. Automatischer Zeitstempel-Eintrag in die lokale Übe-Historie (Instrument: *Gitarre*, Dauer, Projekt, BPM).
- **Edge Cases:**
    - Eingehender Anruf während der Aufnahme → visibilitychange / Audio-Focus-Loss stoppt sauber, **speichert bisherige PCM-Chunks bis zum Abbruch** und markiert den Take als „Unterbrochen (wiederhergestellt)“.
    - Bluetooth-Kopfhörer verbunden → Monitoring bleibt zwangsweise AUS (vermeidet Echo-Matsch), Hinweis-Chip: „BT-Latenz erkannt (ca. 180 ms) – Auto-Offset aktiv oder Kabel empfohlen“.
    - Ohne Kopfhörer über Lautsprecher aufnehmen → Warnung vor Bleed/Rückkopplung; Ein-Tap-Option „Nur visueller Dirigent während Aufnahme“.
- **Friction Points:** Zu leise Gitarre vs. laute Trompete (Clipping!).
- **UX Improvements:** **Input-Gain-Preset pro Instrument**: „Trompete (Laut, Pad/Low-Gain-Empfehlung + Live-Peak-Meter mit roter Clip-LED)“ vs. „Gitarre Akustik (Mittel)“; Auto-Warnung bei > 0 dBFS Peak.

### 8.4 Empty States

- **User Intent:** Beim ersten Besuch ohne eigene Daten sofort Orientierung erhalten.
- **Screens:** Studio-Liste leer, Übe-Historie leer, Suchergebnis leer.
- **System Actions:** Zeigt 3 kompakte Schnellstart-Vorlagen („Solo-Trompete + Click“, „Trompete 1 & 2 + Gitarre“, „Freie Aufnahme“) + „Backup importieren (.taktwerk.zip)“. In der Historie ein dezenter Platzhalter-Chart mit Hinweis: *„Nach deiner ersten 2-Minuten-Session erscheint hier dein Instrumenten-Split.“*

### 8.5 Search & Discovery (Lokal)

- **User Intent:** Ein älteres Arrangement, einen Take oder ein Metronom-Preset in < 1 Sekunde wiederfinden.
- **Screens:** Suchleiste im *Studio*-Tab & *Log*-Tab (Command-Palette Ctrl/Cmd+K auf Desktop).
- **System Actions:** Rein lokale Fuzzy-Suche über IndexedDB-Index (title, tags, instrument, bpm range, key).
- **Edge Cases:** Tippfehler oder Suche nach Noten/BPM-Bereichen (120, Waltz, 3/4, Trompete).
- **UX Improvements:** Filter-Chips direkt unter der Suche (Alle, Trompete, Gitarre, > 2 Stimmen, Favoriten).

### 8.6 Settings

- **User Intent:** Audiogerät kalibrieren, Standard-Transposition/Stimmton anpassen, Backup ziehen, Theme wechseln.
- **Screens:** Settings Modal/Page gruppiert in *Musik & Instrumente*, *Audio-Engine & Latenz*, *Speicher & Backups*, *Darstellung & Haptik*, *Über Taktwerk & Updates*.
- **System Actions:** Live-Check gegen **GitHub Releases API** (ausschließlich **manuell auf Nutzerwunsch** per Button „Nach Updates prüfen“, um Zero-Background-Network-Versprechen zu halten!), zeigt aktuelle Version vs. Release-Tag (oder öffnet direkt Obtainium-Deep-Link).

### 8.7 Payments (Optional / Supporter-Key — kein Pflicht-Flow)

- **User Intent:** Entwicklung freiwillig unterstützen (oder in Zukunft ein Musikschul-Pro-Pack freischalten), ohne Account.
- **Screens:** *Einstellungen → Unterstützen* → Externer Link zu GitHub Sponsors / Ko-fi (öffnet Browser). Optionales Feld für lokalen Ed25519-Supporter-Key.
- **System Actions:** Keine Payment-SDKs, kein Stripe-Tracker im App-Bundle! Offline-Verifikation via integriertem Public Key.

### 8.8 Notifications (Rein lokal!)

- **User Intent:** Optional an tägliche Übesession erinnern — ohne Push-Server.
- **Screens:** *Einstellungen → Erinnerungen*.
- **System Actions:**
    - **Android APK:** AlarmManager / Capacitor LocalNotifications Plugin (100 % lokal).
    - **PWA:** Bewusst transparentes Hinweis-UI (da Web-Push ohne Backend im Browser nicht zuverlässig im Hintergrund läuft → „Tägliche Erinnerung ist in der Android-APK verfügbar“ + optionaler .ics-Kalender-Export!).

### 8.9 Collaboration Flows (File-Based Serverless Collaboration)

- **User Intent:** Eine aufgenommene Gitarren- und 1.-Trompeten-Spur einem Bandkollegen schicken, damit dieser die 2. Trompete dazu spielt.
- **Screens:** Projekt-Menü → *Teilen / Exportieren* → Modus: „Mixdown (WAV)“, „Stems (ZIP)“, oder „Taktwerk-Projekt (.taktwerk.zip)“.
- **System Actions:** Nutzt Android Intent.ACTION_SEND (Web Share API Level 2 für Files auf PWA), um die ZIP zu übergeben. Der Empfänger tippt die Datei an (Android File Association / Share Target) → Taktwerk entpackt lokal, fragt bei Kollision „Als neues Projekt“ oder „Neue Takes zum bestehenden hinzufügen“.
- **Edge Cases:** Sehr große Dateien (> 100 MB bei 6× 4 min WAV) → Warnung + Option „Für Versand verlustfrei komprimieren (FLAC)“ (V1).

### 8.10 Error States

- **Szenarien:** Mikrofon-Zugriff verweigert, AudioContext gesperrt (iOS/Android Autoplay-Policy), Speicher voll (< 200 MB frei), defektes Import-ZIP, Audio-Hardware disconnect (Kopfhörer gezogen!).
- **UX-Verhalten:** Kein kryptischer Stacktrace. Klare Ursache + 1 sofortiger Action-Button (z. B. Kopfhörer gezogen → sofort Auto-Pause aller Wiedergaben, Toast: *„Kopfhörer getrennt – Wiedergabe pausiert, um Rückkopplung zu vermeiden“*).

### 8.11 Upgrade / Paywall Flows

- **Kernprinzip:** **Keine Feature-Paywall** für Basis-Funktionen (Zero-Dark-Pattern). Die einzige „Upgrade“-Migration ist die freiwillige Migration **PWA → Android APK (via Obtainium)** für geringere Latenz, native Hintergrund-Aufnahme, lokale Erinnerungen und unbegrenzten Dateispeicher.

### 8.12 Retention Loops

- **Flow:** Session endet → Kompakte „Session Card“ gleitet kurz ein (dismissbar nach 4 s, kein Modal): *„Gitarre: 14 min · 1 neuer Take in ‚Herbst-Skizze‘“* + Quick-Action *„Noch eine Trompetenstimme?“*. Wochenrückblick am Sonntag lokal im *Log*-Tab.

# 9. Full Feature Breakdown

*Hinweis zu „Backend Logic“:* Da Taktwerk **ohne Remote-Backend** arbeitet, beschreibt das Feld die **lokale Engine- & Worker-Logik** (AudioWorklet, Web Worker, Capacitor Native Plugin, Repository Layer).

## MVP Features (Launch-fähig für sofortigen Alltags-Einsatz)

### F-01: Präzisions-Metronom & Taktgeber (Sample-Accurate Audio Engine)

- **Purpose:** Jitterfreier akustischer, haptischer und visueller Taktgeber für Übe- und Aufnahmesessions.
- **User Story:** *Als Musiker möchte ich komplexe Taktarten, Subdivisions und Betonungen ohne jegliche Temposchwankungen hören und fühlen.*
- **Functional Requirements:** 20–300 BPM (Tap-Tempo mit Median-Filter der letzten 4–8 Taps), Taktarten 1/4 bis 12/8 inkl. asymmetrischer Gruppierungen (5/4 = 3+2 / 2+3, 7/8 = 2+2+3 / 3+2+2), Subdivisions (Achtel, Triolen, Sechzehntel, Swing-Ratio 50–75 %), 4 Betonungsstufen pro Schlag (Mute, Soft, Normal, Akzent), 4 synthetisierte Klang-Sets (Woodblock, Rimshot, High-Click für lautes Blech, Sinus-Beep).
- **UI Behavior:** Großes Tap-Feld mit BPM-Stepper (±1 / ±5 / Scrubbing), interaktive Beat-Matrix (Tap wechselt Betonungsstufe), Mute-Switch für optisches Metronom.
- **Backend (Local Engine) Logic:** Eigener MetronomeProcessor als AudioWorkletProcessor mit Sample-Frame-Zähler (sampleRate-präzise, **0 ms Event-Loop-Jitter**). Click-Samples werden im RAM gehalten und direkt in den Output-Buffer gemischt. UI erhält Beat-Events via MessagePort (mit Display-Latency-Offset synchronisiert).
- **Data Requirements:** MetronomePreset in IndexedDB (BPM, timeSignature, subdivisionPattern, accentMatrix, soundKit, swingPct).
- **Permissions/Roles:** Keine (Android VIBRATE für Haptik-Option).
- **Edge Cases:** Bildschirm sperrt sich während des Übens → Screen Wake Lock API (PWA) bzw. FLAG_KEEP_SCREEN_ON (APK). Tempo-Änderung mitten im Takt → erst am nächsten Beat/Sample anwenden, kein Knacken.
- **Failure Handling:** Fallback von AudioWorklet auf lookahead AudioContext.currentTime Scheduler, falls ein Alt-Browser Probleme macht.
- **Success Metrics:** Gemessener Beat-Jitter < 1 ms (p99 Audio), < 50 ms Kaltstart bis erster Klick.
- **Priority:** P0 (Must-Have).
- **Technical Complexity:** Mittel.

### F-02: Visueller Dirigent (2D Schlagfiguren-Engine)

- **Purpose:** Natürliche visuelle Taktführung — essenziell bei lauter Trompete, bei der akustische Clicks übertönt werden, und zum Trainieren von Auftakten.
- **User Story:** *Als Trompeter möchte ich echte Dirigierfiguren (z. B. 4/4, 3/4, 6/8) mit Iktus-Punkt und Auftakt sehen, damit ich Einsätze präzise vorbereite.*
- **Functional Requirements:** Parametrische Bézier-/Spline-Schlagfiguren für 1/4, 2/4, 3/4, 4/4, 5/4, 6/8 (sowohl in 6 als auch „in 2“), 7/8, 9/8, 12/8. Darstellung als minimalistischer leuchtender Stabspitzen-Punkt mit nachziehendem Trail + Iktus-Aufblitzen am tiefsten Punkt (Schwerkraft-/Beschleunigungskurve statt linearer Bewegung!). Optional: Count-In-Auftakt (1 voller Vorbereitungsschlag), Schlagzahl-Anzeige, Taktzähler.
- **UI Behavior:** Vollbild-Option (Querformat auf Notenständer), 1-Tap-Wechsel zwischen „Beat-Bars“ und „Dirigierfigur“, Dynamik-Farbgebung (z. B. ruhiges Weiß/Grün bei Normal, verstärkter Iktus bei Schlag 1).
- **Backend (Local Engine) Logic:** Reine Canvas/SVG-Render-Loop (requestAnimationFrame), phase-locked auf den AudioWorklet-Clock-Counter (phase ∈ [0, beatsPerBar)). Nichtlineare Easing-Kurve simuliert realistischen Rebound des Dirigentenstocks (sin-artiges Abbremsen oben, Beschleunigen in den Iktus).
- **Data Requirements:** Nutzt MetronomePreset; SVG/Path-Daten statisch als JSON/TS-Vektoren definiert.
- **Permissions/Roles:** Keine.
- **Edge Cases:** Bildschirme mit 60 Hz vs. 120 Hz → zeitbasiertes Sampling (nie frame-basiert). Bei Bluetooth-Delay: manuelles *Visual Offset* (±100 ms), damit Auge und Ohr im Einklang bleiben.
- **Failure Handling:** Low-Power-Modus reduziert Trail-Partikel, behält aber Iktus-Signal.
- **Success Metrics:** 60/120 fps ohne Frame-Drops, subjektiv präziserer Einsatz als Blink-Metronome.
- **Priority:** P0 (Differentiator!).
- **Technical Complexity:** Mittel.

### F-03: Transponierendes Präzisions-Stimmgerät (Tuner)

- **Purpose:** Schnelles, jitterarmes Stimmen von Trompete (inkl. Transposition) und Gitarre (inkl. Alternate Tunings).
- **User Story:** *Als B-Trompeter und Gitarrist möchte ich per einem Tap zwischen „B-Trompete (442 Hz, H/B)“ und „Gitarre Standard / Drop D (440 Hz)“ umschalten und stabile Cent-Abweichungen sehen.*
- **Functional Requirements:**
    - Algorithmus: **YIN / McLeod Pitch Method (MPM)** (optimiert für obertonreiche Blechbläser UND ausschwingende Gitarrensaiten mit Transient-Suppression!).
    - Transpositions-Profile: C (Konzert / Gitarre), B / Bb (Trompete, Flügelhorn, Tenorhorn), Es / Eb (Es-Trompete), D (D-Trompete), F (Waldhorn).
    - Referenzton *A*4: 432–448 Hz (Schnellwahl: 440, 442, 443 Hz).
    - Notation: Toggle **Deutsch (C D E F G A H B)** vs. **International (C D E F G A B Bb)**.
    - Gitarren-Modus: Saiten-Erkennung mit Auto/Manual-Lock (Standard, Half-Step Down, Drop D, DADGAD, Open G).
    - Referenz-Dauerton-Generator (Drone/Sinus+Warme Sägezahn-Welle mit Tiefpassfilter) zum Üben von Intervallen und Gehörbildung.
- **UI Behavior:** Große Ton-Anzeige mit Oktavzahl, feine Cent-Skala (-50 bis +50 ct), farblicher & symbolischer „Locked In Tune“-Indikator (±3 ct), zeitlicher **Intonations-Verlaufsgraph** (letzte 5 Sekunden, Gold für Blechbläser-Stabilität!).
- **Backend (Local Engine) Logic:** Separater Web Worker / AudioWorklet (optional Rust-WASM MPM/YIN ab V1, MVP in optimiertem TypeScript Float32Array mit 2048–4096 Sample-Fenster → erfasst tiefes Gitarren-E2 ≈ 82,4 Hz mit ≥ 6 Perioden!). Median-Glättung über 5 Frames + Energy-Gate gegen Raumrauschen.
- **Data Requirements:** InstrumentProfile (transpositionSemitones, notationSystem, referenceHz, tuningPreset, noiseGateDb).
- **Permissions/Roles:** RECORD_AUDIO / getUserMedia.
- **Edge Cases:** Trompete übersteuert Mikrofon → Clipping-Warnung + Hinweis „Smartphone 1 m entfernt aufstellen“. Gitarren-Anschlag-Transient erzeugt kurzzeitig falschen Pitch → erste 40 ms nach Onset ignorieren.
- **Failure Handling:** Keine Mikrofon-Freigabe → Erklärender Button zum Öffnen der App-/Browser-Einstellungen.
- **Success Metrics:** Pitch-Genauigkeit < ±0,5 ct gegen Referenz-Sinus und < ±1,5 ct bei realer Trompete/Gitarre; Latenz < 80 ms.
- **Priority:** P0.
- **Technical Complexity:** Hoch (DSP-Qualität entscheidet über Glaubwürdigkeit).

### F-04: Stimmenbasiertes Multitrack-Aufnahmestudio („Eigenes Orchester“)

- **Purpose:** Mehrspurige Overdub-Aufnahmen nach Instrumenten/Stimmen mit automatischer Latenzkompensation.
- **User Story:** *Als Multi-Instrumentalist möchte ich Spur 1 (Gitarre), Spur 2 (Trompete 1) und Spur 3 (Trompete 2) nacheinander sauber synchron aufnehmen und wie ein Ensemble mischen.*
- **Functional Requirements:**
    - Projekte enthalten beliebig viele **Stimmen/Spuren** (empfohlene Praxis-Grenze MVP: 8 parallele Monospuren; technisch dynamisch).
    - Jede Spur hat: Name (z. B. Trompete 1), Instrumenten-Typ (für Icon & Historie & Gain-Empfehlung), **Volume-Fader**, **Stereo-Pan** (L100 bis R100), **Mute (M)**, **Solo (S)**, **Arm (R)**.
    - **Nicht-destruktive Takes:** Mehrere Aufnahmeversuche pro Spur speicherbar (Active Take wählbar).
    - **Count-In:** 1 oder 2 Takte über Metronom/Dirigent vor Aufnahmestart.
    - **Transport:** Play/Pause, Record, Return to Zero, Timeline-Scrubbing, Loop-Bereich (A–B) für geübte Stellen.
    - **Input-Kalibrierung:** Einmaliger Assistent (Klatsch-/Loopback-Test mit Kopfhörer ans Mikrofon oder manueller ms-Slider), der roundTripLatencyMs speichert und neue Aufnahmen automatisch links-verschiebt.
    - **Metronom-Verhalten beim Record:** „Aus“, „Nur Count-In“, „Immer an“ + Option „Nur visuell (Dirigent)“.
- **UI Behavior:** Kompakte Spur-Zeilen mit Peak-Waveform, klarer Farbcodierung nach Instrumentenfamilie (Blech: Warm-Amber/Gold, Gitarre: Teal/Cyan, Rhythmus: Slate), Sticky Transport Bar unten.
- **Backend (Local Engine) Logic:** Recording über AudioWorklet → RingBuffer → SharedArrayBuffer (falls COOP/COEP aktiv) oder MessagePort-Transfer (4096-Sample-Chunks) → Streaming-Write in **OPFS** (FileSystemSyncAccessHandle im Web Worker) als rohes Float32/Int16 PCM, damit der RAM nie überläuft. Wiedergabe streamt zeitgesteuert über AudioBufferSourceNodes mit Pre-Buffering und Gain-/StereoPanner-Nodes.
- **Data Requirements:** Project, Track, Take in IndexedDB; Audio-Dateien als .pcm/.wav in OPFS.
- **Permissions/Roles:** RECORD_AUDIO.
- **Edge Cases:** Audio-Dropouts bei vielen Spuren → automatisches Bounce/Pre-Render im Hintergrund. Handy geht aus / Tab wird gekillt → Chunked Headerless-PCM wird beim Neustart repariert und als „Wiederhergestellte Aufnahme“ angeboten. Bluetooth-Headset während Record → Monitor aus, klare Info.
- **Failure Handling:** Zu wenig Speicher (< 150 MB) vor Aufnahme → präventiver Stopp mit Verweis auf Storage-Manager.
- **Success Metrics:** Spur-zu-Spur-Drift < 2 ms über 5 Minuten Aufnahme; 0 verlorene Takes bei App-Wechsel.
- **Priority:** P0.
- **Technical Complexity:** Sehr hoch.

### F-05: Projekt-Bibliothek & Offener Export/Import (WAV & .taktwerk.zip)

- **Purpose:** Lokale Organisation aller Stücke/Ideen plus echtes Backup ohne Cloud-Bindung.
- **User Story:** *Als Nutzer möchte ich meine fertige Aufnahme als WAV teilen oder ein komplettes Projekt (alle Stimmen + Tempo) sichern und auf einem anderen Gerät wieder öffnen.*
- **Functional Requirements:** CRUD für Projekte (Titel, BPM, Taktart, Tonart, Tags, Notizen), Export als **Stereo-Mixdown WAV (16/24-bit, 48 kHz)**, **Stems-ZIP** (alle einzelnen Stimmen sauber ab Takt 1 aligniert), und **.taktwerk.zip** (komplettes Projekt inkl. Takes, Mixer-Einstellungen, Metronom/Tempo-JSON).
- **UI Behavior:** Kartenliste mit Dauer, Instrumenten-Icons, BPM-Badge; Export-Bottom-Sheet mit geschätzter Dateigröße vor Export.
- **Backend (Local Engine) Logic:** Offline Rendering über OfflineAudioContext im Browser/WebView für schnellen Mixdown (schneller als Echtzeit!); Streaming-ZIP via fflate im Web Worker (kein Einfrieren der UI).
- **Data Requirements:** Siehe Sektion 12 (Project, Track, Take).
- **Permissions/Roles:** Android Storage Access Framework / Web Share API.
- **Edge Cases:** Ungültiges oder manipuliertes ZIP → Schema-Validierung (Zod) + Größenlimit-Guard (Zip-Bomb-Schutz), atomarer Rollback bei Fehler.
- **Failure Handling:** Fehlermeldung pro fehlerhafter Datei ohne Beschädigung bestehender Projekte.
- **Success Metrics:** 100 % Verlustfreie Round-Trip-Import/Export-Tests (Hash-Gleichheit der Audio-Samples).
- **Priority:** P0.
- **Technical Complexity:** Mittel.

### F-06: PWA, APK & Obtainium Release-Pipeline

- **Purpose:** Alle drei vom Nutzer geforderten Bezugswege erstklassig unterstützen.
- **User Story:** *Als Android-Nutzer möchte ich Taktwerk sofort im Browser testen, als PWA installieren oder als signierte APK über Obtainium automatisch aktuell halten.*
- **Functional Requirements:** manifest.webmanifest (inkl. Shortcuts für *Tuner*, *Taktgeber*, *Neues Projekt*), Service Worker (Workbox / vite-plugin-pwa, vollständiges Offline-Precaching inkl. AudioWorklet & WASM), Capacitor Android Build mit festem Release-Keystore in GitHub Secrets, deterministische .apk-Benennung für Obtainium (taktwerk-v{semver}-universal.apk), SHA-256-Checksum-Datei pro Release.
- **UI Behavior:** Dezente Installations-Karte im Web-Modus (*„Als App installieren“* / *„APK für Obtainium herunterladen“*).
- **Backend (Local Engine) Logic:** GitHub Actions Workflow bei Git-Tag (v*.*.*).
- **Data Requirements:** manifest, Build-Metadata (APP_VERSION, COMMIT_SHA).
- **Permissions/Roles:** Keine.
- **Edge Cases:** Breaking Schema-Änderung zwischen Updates → automatische Dexie-Schema-Migration inkl. Snapshot vor Migration.
- **Failure Handling:** Rollback-fähige Migration; nie Destruktion bestehender OPFS-Dateien.
- **Success Metrics:** Lighthouse PWA Score = 100, Obtainium erkennt & aktualisiert Releases zuverlässig mit einem Tap.
- **Priority:** P0.
- **Technical Complexity:** Mittel.

## V1 Features (Der „Wow“-Ausbau nach stabilem MVP)

### F-07: Lokale Übe-Historie & Instrumenten-Dashboard

- **Purpose:** Nachvollziehen, wann man welches Instrument wie lange und bei welchem Tempo gespielt hat.
- **User Story:** *Als Multi-Instrumentalist möchte ich sehen, wie sich meine Übezeit zwischen Trompete und Gitarre über Wochen verteilt und welche Stücke ich zuletzt bearbeitet habe.*
- **Functional Requirements:** Automatisches Tracking (aktiv während Studio-Recording, Tuner > 30 s, laufendem Metronom mit gewähltem Instrument) + manuelles Nachbuchen („15 min Akkorde ohne App geübt“). Kalender-Heatmap (GitHub-Contribution-Stil), Balkendiagramm *Trompete vs. Gitarre pro Woche/Monat*, Streak (deaktivierbar!), CSV/JSON-Export.
- **UI Behavior:** Minimalistischer *Log*-Tab mit schnellem Instrumenten-Filter und „Session hinzufügen“-FAB.
- **Backend (Local Engine) Logic:** SessionTracker aggregiert aktive Audio-/Timer-Phasen (pausiert nach 3 min Inaktivität / Silence-Detection), speichert Events in practice_sessions.
- **Data Requirements:** PracticeSession, Instrument, optional ProjectId.
- **Permissions/Roles:** Keine.
- **Edge Cases:** Nutzer lässt Metronom versehentlich laufen → Smart-Idle-Prompt beim Zurückkehren („Hast du wirklich 2 Std. geübt? Kürzen auf 18 min?“).
- **Failure Handling:** Keine Auswirkung auf Audio-Engine bei Logging-Fehler.
- **Success Metrics:** ≥ 80 % korrekte Auto-Zuordnung ohne manuelle Nachkorrektur.
- **Priority:** P1.
- **Technical Complexity:** Niedrig–Mittel.

### F-08: Tempo-Map, Taktartwechsel & Arrangement-Dirigent

- **Purpose:** Ganze Orchester- oder Bigband-Stücke mit Taktwechseln (4/4 → 3/4 → 7/8), Ritardando, Accelerando und Fermaten abbilden.
- **User Story:** *Als Bläser möchte ich ein komplettes Stück mit Taktwechseln und Probenbuchstaben (A, B, C) programmieren, dem mich mein Dirigent während der Aufnahme führt.*
- **Functional Requirements:** Timeline-Liste aus *Sektionen* (Name/Buchstabe, Taktanzahl, Taktart, Ziel-BPM, Übergang: Hart, Accelerando, Ritardando, Fermate), Wiederholungszeichen, Vorzähler. Nahtlos verknüpft mit dem Multitrack-Studio!
- **UI Behavior:** Kompakte horizontale Block-Leiste über der Spuransicht + editierbare Kartenliste im Takt-Tab.
- **Backend (Local Engine) Logic:** Pre-kompiliertes Sample-Offset-Array (beatTimeMap[]) wandelt lineare Audio-Sample-Position deterministisch in (sectionId, bar, beat, tempoBpm) um — dadurch perfektes Scrubbing auch über Accelerandi!
- **Data Requirements:** TempoMapSection[] im Project-Datensatz.
- **Permissions/Roles:** Keine.
- **Edge Cases:** Tempo-Änderung nachträglich nach bereits erfolgter Audio-Aufnahme → Warnung: *„Audio-Spuren werden nicht automatisch gestretcht (Timestretch optional erst in Future).“*
- **Failure Handling:** Fallback auf festes Basis-Tempo, falls Map leer.
- **Success Metrics:** Sample-genauer Übergang an Taktwechsel-Grenzen.
- **Priority:** P1.
- **Technical Complexity:** Hoch.

### F-09: Orchester-Mixer (EQ, Raumhall, Kompressor, Stereo-Bühne)

- **Purpose:** Mehrere eigene Trompeten- und Gitarrenspuren klanglich in einen echten Raum setzen statt als trockene Mono-Handy-Aufnahme.
- **User Story:** *Als Solo-Musiker möchte ich meine 1. Trompete leicht links, 2. Trompete leicht rechts und beide in einen dezenten Konzertsaal-Hall setzen.*
- **Functional Requirements:** Pro Spur 3-Band-EQ (High-Pass Filter gegen Rumpeln + Low/Mid/High Shelf/Bell), leichter Kompressor (Presets: *Trompete Smooth*, *Gitarre Pick*, *Raw*), **Master Reverb Send** (Faltungs-Impulsantworten / IRs: *Wohnzimmer*, *Proberaum*, *Holzkirche*, *Konzertsaal* — winzige komprimierte IR-Assets lokal gebündelt!), visuelles **2D-Bühnen-Placement** (Stimmen auf einem Halbkreis per Drag verschieben → mappt direkt auf Pan + Reverb-Send + leichtes Pre-Delay!).
- **UI Behavior:** Umschaltbarer „Orchester-Bühne“-Toggle im Mixer-Sheet.
- **Backend (Local Engine) Logic:** Web Audio Graph: Source → BiquadFilterNode (HPF + 3-Band) → DynamicsCompressorNode → Gain → StereoPanner → Master Bus + paralleler ConvolverNode Send.
- **Data Requirements:** TrackMixerParams in Track.
- **Permissions/Roles:** Keine.
- **Edge Cases:** Zu hoher Reverb-CPU-Verbrauch auf günstigen Android-Geräten → ConvolverNode nur **1× auf Master-Send-Bus**, niemals pro Spur instanziiert!
- **Failure Handling:** Bypass-Toggle für Effekte bei Audio-Glitches.
- **Success Metrics:** < 25 % CPU-Auslastung bei 8 aktiven Spuren + Reverb auf Mittelklasse-Android.
- **Priority:** P1.
- **Technical Complexity:** Mittel.

### F-10: Native Android Ultra-Low-Latency Bridge (Oboe / AAudio Capacitor Plugin)

- **Purpose:** Auf Android-APK echte DAW-Latenz (< 15 ms Round-Trip) und optionales Live-Kopfhörer-Monitoring ohne Echo erreichen.
- **User Story:** *Als APK-Nutzer möchte ich auf meinem Android-Gerät noch strafferes Overdubbing und echtes Hintergrund-Metronom nutzen.*
- **Functional Requirements:** Eigenes schlankes Capacitor-Plugin (TaktwerkAudioEngine) in C++ via **Google Oboe (AAudio Exclusive/Shared)**, das exakt dieselbe TypeScript-Interface-Signatur implementiert wie die Web-Audio-Engine.
- **UI Behavior:** Identisch zur PWA; nur zusätzlicher Indikator „Native Low-Latency Engine (12 ms)“ in den Audio-Einstellungen und Option „Live-Monitoring“.
- **Backend (Local Engine) Logic:** Strategy Pattern: App wählt bei Boot automatisch OboeAudioEngine (wenn native APK + unterstütztes Gerät) oder WebAudioEngine (PWA / Fallback).
- **Data Requirements:** Gleiche OPFS-/App-Files-PCM-Ablage (keine doppelten Datenmodelle!).
- **Permissions/Roles:** RECORD_AUDIO, FOREGROUND_SERVICE_MICROPHONE (Android 14+).
- **Edge Cases:** Gerätespezifische AAudio-Bugs (manche OEM-ROMs) → automatischer Fallback auf OpenSL ES oder WebAudioEngine + manueller Override-Switch.
- **Failure Handling:** Crash-freier Switch mit Toast-Hinweis.
- **Success Metrics:** Round-Trip-Latenz < 20 ms (kabelgebunden) auf Pixel/Samsung-Flagships.
- **Priority:** P1 (aber erst nach bewiesenem WebAudio-MVP!).
- **Technical Complexity:** Sehr hoch.

### F-11: Verlustfreie Archiv-Kompression (FLAC WASM) & Automatischer Tempo-Trainer

- **Purpose:** Speicherplatz auf dem Handy halbieren (FLAC) und Tempo automatisch um +X BPM alle Y Takte steigern.
- **Functional Requirements:** On-demand Konvertierung inaktiver Takes von PCM → FLAC; Tempo-Trainer (Start-BPM, Ziel-BPM, Schrittweite, Taktintervall, optional „1 Takt aussetzen / Gap-Click“ für eigenes Time-Feeling!).
- **Priority:** P1. **Technical Complexity:** Mittel.

### F-12: Intonations-Profil pro Instrument (Tendenz-Analyse)

- **Purpose:** Automatische Erkennung chronischer Intonations-Abweichungen (z. B. *„Dein geschriebenes D5 auf der B-Trompete ist im Durchschnitt +14 ct zu hoch“*).
- **Functional Requirements:** Opt-in Auswertung während Tuner-/Aufnahme-Sessions; lokale Heatmap über den Tonumfang des Instruments (100 % lokal, keine Cloud!).
- **Priority:** P1. **Technical Complexity:** Mittel.

## Future Features (Langfristige Differenzierung, V2+)

| Feature | Zweck | Priorität | Komplexität |
| --- | --- | --- | --- |
| **F-13: On-Device Stimm-/Pitch-to-MIDI Export** | Eingespielte einstimmige Trompeten-Melodie lokal (Basic-Pitch / ONNX WASM) in .mid / Noten exportieren | P2 | Hoch |
| **F-14: MusicXML- & MIDI-Guide-Importer** | Echte Partiturstimmen importieren → Takt-Map & stumme/leise Leitstimme zum Mitspielen | P2 | Hoch |
| **F-15: Wear OS / Smartwatch Haptik-Companion** | Stilles Handgelenks-Metronom + Record-Start via Uhr (kein Backend, lokale Wearable Data Layer API) | P2 | Hoch |
| **F-16: Punch-In / Punch-Out & Waveform-Split** | Einzelne schiefe Takte mitten in einer Trompeten-Spur mit Crossfade ersetzen | P2 | Mittel |
| **F-17: 2×2 / 3×3 Split-Screen Video-Export** | Eigene Spuren direkt als synchronisiertes Social-Media-Orchester-Video lokal rendern (FFmpeg WASM / MediaCodec) | P3 | Sehr hoch |
| **F-18: Offline Time-Stretching (Pitch-Preserving)** | Ganze aufgenommenen Orchester-Skizzen zum Üben auf 75 % Tempo verlangsamen ohne Tonhöhenänderung (Signalsmith / RubberBand WASM) | P2 | Sehr hoch |
| **F-19: Kryptografischer Ed25519 Supporter/Edu-Key** | Optionale wertebasierte Musikschul-/Ensemble-Lizenzen ohne Lizenzserver | P3 | Niedrig |

*(Hinweis: Für jedes zukünftige Feature gelten identische Datenschutz- & Permissions-Invariants: kein Account, keine Cloud-Pflicht, lokale Datenhaltung in OPFS/IndexedDB, Gracefully degrading auf älterer Hardware.)*

# 10. UI/UX Design Specification

### Design-System-Grundlagen

- **Design Style:** **Precision Flat Minimalism** — flache geometrische Formen, 1 px Trennlinien statt starker Schatten, klare visuelle Ruhe nach dem Vorbild von *Linear*, *Teenage Engineering* und *Ableton Move*.
- **Visual Direction:** Studio-Hardware trifft moderne Mobile-Typografie. Hoher Informationsgehalt auf dem Notenständer ohne Verspieltheit.
- **Brand Personality:** Präzise, ruhig, technisch souverän, musikalisch-warm (kein kaltes Krankenhaus-Blau, sondern Graphit + warmes Messing/Trompeten-Gold-Akzent!).
- **Layout Philosophy:** 8 pt / 4 pt Raster, großzügige Safe Areas für einhändige Bedienung und Displays mit Notch/Punch-Hole.
- **Grid System:** Mobile: 4-Spalten-Fluid-Grid (16 px Außenrand, 12 px Gutter). Tablet/Desktop: 12-Spalten-Grid (24 px Außenrand, 16 px Gutter, Max-Content-Width 1280 px für Listen, *Full Bleed* für Timeline/Studio).
- **Spacing System (px):** 4 (xs), 8 (sm), 12 (md), 16 (lg), 24 (xl), 32 (2xl), 48 (3xl). Alle Touch-Targets mindestens 48×48 dp.

### Typography Hierarchy

- **Primary UI Font:** Inter (self-hosted WOFF2, keine Google-Fonts-CDN-Requests → 100 % offline & zero tracking!).
- **Monospace / Numeric Font:** JetBrains Mono (self-hosted, zwingend font-variant-numeric: tabular-nums, damit BPM, Cent, Timecodes beim Laufen nicht horizontal zucken!).

| Token | Größe / Line-Height | Gewicht | Verwendung |
| --- | --- | --- | --- |
| display-hero | 56 / 56 px | 700 (Mono) | Tuner-Note (C4), BPM-Hauptzahl |
| display-stat | 32 / 36 px | 600 (Mono) | Taktzahl, Timecode, Session-Dauer |
| h1 | 22 / 28 px | 600 | Screen-Titel, Projekt-Name |
| h2 | 16 / 22 px | 600 | Abschnitts-Header, Spur-Name |
| body | 14 / 20 px | 400 | Fließtext, Einstellungen |
| label | 12 / 16 px | 500 | Tabs, Badges, Instrumenten-Tags |
| micro | 10 / 12 px | 500 (Mono) | Timeline-Ticks, dB-Skala, Cent-Zahlen |

### Color System & Dark Mode Strategy

**Dark Mode ist Standard** (Probenräume, abendliches Üben, weniger Blendung am Notenständer, OLED-Akku-Ersparnis!). Ein vollwertiger **Light Mode** („Tageslicht / Open-Air-Konzert“) ist 1-Tap-umschaltbar.

| Token | Dark Mode (Default) | Light Mode | Einsatz |
| --- | --- | --- | --- |
| bg-canvas | #0B0C0E | #F6F6F4 | App-Hintergrund (echtes Fast-Schwarz, kein OLED-Smear) |
| bg-surface | #14161A | #FFFFFF | Karten, Spur-Container, Bottom-Sheets |
| bg-elevated | #1D2026 | #ECECE8 | Aktive Tabs, Buttons, Modals |
| border-subtle | #262A33 | #DCDCD6 | 1 px Hairline-Rahmen |
| text-primary | #F2F3F5 | #14161A | Haupttext, Zahlen |
| text-secondary | #9096A2 | #5B616E | Sekundärlabels, Metadaten |
| accent-brass | #E5A93C | #B87B14 | Primary Brand, Trompeten-Spuren, Schlag 1 / Iktus |
| accent-guitar | #3EB8A8 | #1E8578 | Gitarren-Spuren, Sekundärakzent |
| semantic-intune | #34C759 | #1C8A3A | „In Tune“ (±3 ct), erfolgreich |
| semantic-record | #EF4444 | #D12B2B | Aufnahme scharf/aktiv, Clipping |
| semantic-warn | #F59E0B | #C77A08 | Bluetooth-Latenz, Speicher knapp |

### Motion, Animation & Component Philosophy

- **Motion Principles:** *Physikalisch-präzise statt verspielt.* UI-Übergänge nutzen gedämpfte Feder-/Cubic-Kurven (cubic-bezier(0.2, 0.8, 0.2, 1), 150–220 ms).
- **Audio-gekoppelte Animation:** Dirigenten-Bahn, Meter-Balken und Tuner-Nadel umgehen React-Re-Renders komplett und zeichnen über imperativen Canvas 2D / requestAnimationFrame-Loop mit transform-only DOM-Updates (0 Layout-Thrashing).
- **Reduced Motion:** Respektiert prefers-reduced-motion (Dirigent nutzt ruhigen diskreten Quadranten-Wechsel statt gleitender Bahn).
- **Komponenten-Philosophie:** Eigenes schlankes Token-basiertes Primitives-System (Radix UI / React Aria headless für Accessibility + Tailwind CSS v4). Keine überladenen Material-Ripples.

### Navigation Structure & Interactions

- **Mobile:** Feste Bottom-Tabbar (64 px + Safe-Area) mit 4 Tabs: Takt, Tuner, Studio, Log. Top-Bar kompakt (48 px): Aktuelles Kontext-/Projekt-Label links, Status-Chips (z. B. 442 Hz, Offline-Punkt) + Settings-Icon rechts.
- **Desktop/Tablet:** Einklappbare 68 px / 220 px Left-Rail mit Keyboard-Shortcut-Badges.
- **Mobile Interactions:** Vertikales Ziehen auf BPM zum feinen Anpassen, Long-Press auf Beat-Balken für erweiterte Betonung, Swipe-Left auf Take zum Archivieren (mit Undo), Pinch-to-Zoom auf Timeline.
- **Desktop Interactions:** Hover-States, Drag-and-Drop für .taktwerk.zip-Import direkt ins Browserfenster, Shortcuts (Space, R, M, S, T, Ctrl+K).
- **Empty / Loading / Error States:**
    - *Loading:* Sofortiges Skeleton-Raster für Wellenformen; nie ein blockierender Fullscreen-Spinner.
    - *Empty:* Instrumenten-Icon (flache 1,5 px Linien-Grafik), 1 Satz Erklärung, max. 2 CTA-Buttons.
    - *Error:*Inline-Banner mit Diagnose-Code (z. B. AUDIO_INPUT_BUSY) und genau einer Reparatur-Aktion.
- **Accessibility Compliance:** WCAG 2.1 AA+, Fokus-Ringe für Tastaturnavigation, ARIA-Live-Region (optional leise) für Tuner-Note, Haptik-Optionen als sensorischer Ersatz.

## Screen-by-screen UI descriptions

### 1. Onboarding / Audio-Setup (Overlay-Flow, 3 Schritte)

- **Layout:** Zentrierte Karte mit Fortschrittspunkten oben, überspringbarer „Später“-Link rechts oben.
- **Sections:** (1) Instrumenten-Auswahl (Multi-Select-Chips: B-Trompete, C-Trompete, Gitarre, Bass, Flügelhorn, Waldhorn); (2) Stimmton (440/442/443 Hz) & Notation (H/B vs. B/Bb); (3) Optionaler Latenz-Check („Kopfhörer dran? 5-Sekunden-Klicktest starten“).
- **Mobile/Desktop:** Mobile Vollbild-Sheet; Desktop zentrierte 480 px-Karte.

### 2. Takt (Metronom & Visueller Dirigent)

- **Layout:** Vertikaler 3-Zonen-Stack (Top Status, Center Visual Stage ≥ 50 % Höhe, Bottom Control Deck).
- **Sections:**
    - *Top:* Preset-Selector (4/4 · Üben), Modus-Umschalter (Bars | Dirigent | Split).
    - *Center:* Entweder große geometrische Beat-Segmente ODER **Canvas-Dirigierfeld** (weiße hauchdünne Referenz-Bahn, leuchtender accent-brass-Iktus-Punkt mit Trail, dezente Schlagzahl in der Mitte, kleiner Taktzähler oben).
    - *Bottom:* Großes BPM-Display mit −5 / −1 / +1 / +5 und TAP-Taste, darunter primärer PLAY/STOP-Button + Chips für Taktart, Subdivision, Sound, Count-In/Haptik.
- **Interactions:** Tap auf Bühnen-Canvas → Vollbild-Notenständer-Modus (blendet Chrom aus).
- **Desktop/Tablet:** Links Dirigent (60 %), rechts Beat-Matrix & Tempo-Map-Editor (40 %).

### 3. Tuner (Präzisions-Stimmgerät)

- **Layout:** Ruhiges Präzisions-Instrument mit klarem Fokus auf Tonmitte.
- **Sections:**
    - *Top:* Instrumenten-/Transpositions-Leiste (Quick-Toggle: B-Trompete, Gitarre Std, Drop D, etc.) + 442 Hz / H/B-Pill.
    - *Center-Top:* Riesige erkannte Note (C4) inkl. kleiner Konzert-Referenz darunter (klingt B3 · 233,1 Hz).
    - *Center-Mid:* Horizontale Cent-Skala (−50 … 0 … +50 ct) mit Ziel-Korridor-Klammer (±3 ct), die bei Treffer grün leuchtet und subtil einrastet. Darunter (kompakt) **5-Sekunden-Verlaufs-Plot**, damit Trompeter ihre Tonhaltung sehen.
    - *Bottom:* Bei Gitarre: 6 Saiten-Buttons (Auto/Lock). Bei allen: Drone-Button (spielt erkannten oder gewählten Ton als ruhigen Referenzton ab).
- **Mobile/Desktop:** Identischer Kern; Desktop ergänzt seitliche Frequenz-/Oberton- & Intonations-Tendenz-Liste.

### 4. Studio — Projektliste (Home der Aufnahmen)

- **Layout:** Header mit Suchleiste & Filter-Chips, darunter scrollbare Projekt-Karten, unten rechts + Neu-FAB.
- **Sections:** Schnell-Template-Zeile (wenn < 3 Projekte), Projekt-Karten (Titel, Instrumenten-Icons, Stimmenanzahl, Dauer, BPM, Taktart, „Zuletzt bearbeitet“).
- **Interactions:** Tap öffnet Arranger; Long-Press / ⋮-Menü bietet Export, Duplizieren, Archivieren.

### 5. Studio — Multitrack-Arranger (Core Orchester-Screen)

- **Layout:** Header (Projektname, BPM/Taktart, Export-Icon) → Zeitleisten-Ruler + Tempo-Map-Streifen → vertikal scrollbare **Stimmen-Liste** mit synchronem Wellenform-Canvas → Sticky Bottom Transport Bar.
- **Sections:**
    - *Pro Spur (compact card 72 px):* Links Spur-Header (Farbbalken nach Instrument, Name, Instrument-Badge, M / S / R Buttons, Take-Switcher T2/3); rechts horizontal scrollbare Wellenform mit Loop-Highlight & Playhead.
    - *Sticky Bottom Bar:* |< (Start), Play/Pause, großer roter REC-Kreis, Metronom-Quick-Toggle, Live-Input-Meter-Streifen (zeigt Clipping sofort beim Trompeten-Warmup!), Timecode (01:14.2 · Takt 24.3).
- **Mobile/Desktop:** Auf Smartphone zeigt Spur-Header kompakt M/S/R (Fader/Pan über 1-Tap-Expand oder Mixer-Button); Querformat & Desktop zeigen Fader + Pan + Wellenform permanent nebeneinander!

### 6. Mixer & Orchester-Bühne (Bottom Sheet / Modal-Tab im Studio)

- **Layout:** Umschaltbar Fader ↔ Bühne.
- **Sections:** *Fader:* Vertikale Kanalzüge (Gain, Pan-Knob, 3-Band-EQ-Preset, Reverb-Send, Clip-LED) + Master-Fader. *Bühne (V1):* Halbkreis-Konferenz-/Orchester-Ansicht — man zieht Trp 1, Trp 2, Git L, Git R mit dem Finger im Raum (X = Stereo-Pan, Y = Raumtiefe/Reverb-Anteil).

### 7. Übe-Historie & Log

- **Layout:** Zeitraum-Umschalter (7T / 30T / Jahr), 3 kompakte KPI-Kacheln (Gesamtzeit, Trompete, Gitarre).
- **Sections:** Instrumenten-Split-Balken, GitHub-artige Aktivitäts-Heatmap, chronologische Session-Liste (Instrument-Badge, Dauer, verknüpftes Projekt, Notiz), + Manuelle Session-Button & JSON/CSV-Export.

### 8. Einstellungen & Speicher-Manager

- **Layout:** Klar gegliederte Listengruppen (wie Apple/Linear Settings).
- **Sections:** *Instrumente & Stimmton* · *Audio-Engine & Latenz-Kalibrierung* (Ausgabegerät-Erkennung, gemessener ms-Offset, „Kalibrierung starten“-Assistent, Bluetooth-Verhalten) · *Speicher & Backups* (belegter OPFS-Speicher, Balken pro Projekt, „Alles als ZIP sichern“, „Backup einspielen“) · *Darstellung & Haptik* · *App-Info & Updates* (Version, Lizenz, GitHub-Release-Check auf Klick, Obtainium-Hinweis).

# 11. System Architecture

### Architektur-Leitentscheidung: Shared Web-Core (PWA) + Capacitor Android Wrapper (mit optionalem Native Oboe-Audio-Plugin)

**Warum genau diese Architektur und NICHT Pure Kotlin oder Flutter?**

- **Pure Kotlin / Jetpack Compose** kann **keine installierbare Browser-PWA** liefern → bricht eine harte Produktanforderung.
- **Flutter Web** hat historisch große Bundle-Größen, schwachere direkte AudioWorklet-Ergonomie und spürbar schlechtere PWA-Startup-/Canvas-Integration für Browser-Audio-Workflows.
- **React + TypeScript + Vite + Web Audio API (AudioWorklet) + OPFS + Capacitor Android** liefert aus **einer einzigen KI-freundlichen TypeScript-Codebasis**:
    1. Eine blitzschnelle **installierbare PWA** (hosted statisch auf GitHub Pages),
    2. Eine native **Android APK** (Release via GitHub Actions → kompatibel mit **Obtainium**),
    3. Eine saubere Abstraktionsschicht (AudioEnginePort), sodass der Wechsel von Web Audio (MVP) auf **Google Oboe / AAudio C++** (V1) in der APK ohne Umschreiben einer einzigen UI-Zeile funktioniert!

### High-Level Systemdiagramm

```text
+-------------------------------------------------------------------------+
|                    UI Layer (React 19 + TypeScript)                     |
|   Takt/Dirigent | Tuner | Studio Arranger | Mixer | Practice Log        |
|   (Tailwind v4 + Radix Primitives + Canvas 2D imperative Renderer)      |
+------------------------------------+------------------------------------+
                                     | Actions / Selectors
+------------------------------------v------------------------------------+
|           State & Domain Layer (Zustand + Pure TS Use-Cases)            |
|  TransportState · ProjectStore · CalibrationService · PracticeTracker   |
+-----------------+----------------------------------+--------------------+
                  |                                  |
    +-------------v-------------+      +-------------v--------------+
    |     AudioEnginePort       |      |     StorageRepository      |
    |  (Hexagonal Interface)    |      |   (Dexie.js + OPFS API)    |
    +------+-------------+------+      +------+--------------+------+
           |             |                    |              |
+----------v---+   +-----v----------+  +------v------+  +----v-----------+
| WebAudioImpl |   | OboeNativeImpl |  |  IndexedDB  |  |  OPFS Files    |
| AudioWorklet |   | (V1 Capacitor  |  |  Metadata,  |  |  PCM/WAV/FLAC  |
| Pitch Worker |   |  C++ / AAudio) |  |  Presets,   |  |  Streaming I/O |
| Export/OAC   |   +----------------+  |  Sessions   |  |  (Worker Sync) |
+--------------+                       +-------------+  +----------------+
                                     |
                     +---------------v-----------------+
                     |   Packaging & Delivery (CI/CD)  |
                     |  - GitHub Pages (Static PWA)    |
                     |  - GitHub Releases (.apk)       |
                     |    -> Obtainium Auto-Updates    |
                     +---------------------------------+
```

### Komplette Stack-Übersicht & Begründung

| Schicht | Entscheidung | Begründung | Tradeoff |
| --- | --- | --- | --- |
| **Sprache** | TypeScript (strict mode) + optional C++20 (Oboe V1) & Rust/WASM (DSP V1) | Beste Code-Qualität & Testbarkeit bei KI-gestützter Entwicklung | Kein direkter Systemzugriff im Browser |
| **Frontend Framework** | React 19 + Vite | Riesiges Ökosystem, erstklassiger KI-Support, rasend schneller Build | State-Updates von Audio-Loops zwingend fernhalten (Zustand transient/Canvas!) |
| **Styling & UI** | Tailwind CSS v4 + Radix UI / Lucide Icons | Konsistentes Design-System über Tokens, 100 % accessible | Eigene Studio-Slider/Knobs müssen sauber maßgebaut werden |
| **State Management** | Zustand (inkl. transient subscribe) | Minimalistisch, kein Boilerplate, ideal für Audio-Ref-Synchronisation | Disziplin nötig, keine 60 fps Werte in React State zu legen |
| **Audio Runtime (MVP)** | Native **Web Audio API** + AudioWorklet (48 kHz) | Läuft überall identisch, 0 ms JS-Jitter im Click-Prozessor | Android Chrome Round-Trip-Latenz ~40–110 ms (gelöst durch Auto-Offset-Kompensation) |
| **Audio Runtime (V1 APK)** | **Capacitor Native Plugin** + **Google Oboe (AAudio)** | Echte Hardware-Latenz (< 20 ms) + Live-Monitoring + Foreground-Service | Höherer Wartungsaufwand (NDK/CMake) |
| **DSP / Pitch** | TypeScript Float32Array (YIN / MPM) in Worker → optional Rust/WASM | Zero-Server, extrem präzise für Trompete & Gitarre | Erstes Tuning der Fenstergrößen (E2 vs. C6) erfordert automatische Test-WAVs |
| **Datenbank (Metadaten)** | **IndexedDB** via **Dexie.js** | Transaktional, Versionierte Migrationen, Index-Queries | Asynchron; keine SQL-Joins |
| **Dateispeicher (Audio)** | **Origin Private File System (OPFS)** + SyncAccessHandle im Worker (Fallback: Capacitor Filesystem auf Android) | Streaming-Schreiben ohne RAM-Explosion, deutlich schneller als IndexedDB-Blobs | Browser-Quota beachten → storage.persist() Pflicht |
| **ZIP / Export** | fflate im Web Worker + OfflineAudioContext | Leichtgewichtig, streaming-fähig, non-blocking | FLAC-WASM ergänzt ~250–400 KB Bundle (lazy-loaded) |
| **PWA / Offline** | vite-plugin-pwa (Workbox) | Vollständiges Precaching, Update-Prompt, Web Share Target | Cross-Origin-Isolation (COOP/COEP) auf GitHub Pages eingeschränkt (→ Fallback auf MessagePort statt SharedArrayBuffer zwingend vorsehen!) |
| **Mobile Wrapper** | **Capacitor** (Android Target) | Nahtlose Bridge, sauberer Gradle-Build, echte .apk, Permissions, File Intents | WebView-Updates hängen an Android System WebView |
| **Backend / Cloud / API / Auth** | **Keine** | Kernanforderung „kein Backend, keine Server, keine Cloud, kein Account“ | Kein Cross-Device Auto-Sync (bewusst gelöst über .taktwerk.zip) |
| **Realtime / Queue / Cache / CDN** | **Lokal:** MessagePort / RingBuffer, Web Worker Job-Queue (Waveform, Mixdown, FLAC), Service Worker Cache | Statisches GitHub Pages nutzt automatisch Fastly CDN ohne eigene Server-Ops | — |
| **Observability / Logging** | In-App **Local Ring-Buffer Logger** (letzte 500 Events in IndexedDB, exportierbar als .json bei Bug-Reports) | Null Tracking, trotzdem debugbar | Keine automatischen Remote-Crash-Reports (User meldet GitHub Issue + Log) |
| **CI/CD & Signing** | **GitHub Actions** (Playwright E2E, Vitest Audio Unit Tests, Build PWA → Pages, Gradle signed APK → GitHub Release + SHA256SUMS.txt) | 0 € Betriebskosten, perfekt kompatibel mit **Obtainium** | Signing-Keystore sicher als GitHub Secret & lokales Offline-Backup verwahren! |

### Kritischer Architektur-Hinweis zu SharedArrayBuffer & GitHub Pages

GitHub Pages erlaubt keine eigenen COOP/COEP-HTTP-Header. Daher **darf** Taktwerk nicht blind von SharedArrayBuffer abhängen!

- **Lösung:** Der AudioWorklet kommuniziert per **MessagePort mit Transferable Float32Array Chunks** (z. B. 2048 Samples ≈ 42,6 ms pro Transfer, Double-Buffered Pool gegen Garbage Collection). Erst in nativer APK (V1 Oboe) oder auf Header-fähigem Self-Hosting wird optional SharedArrayBuffer genutzt. So funktioniert die PWA auf GitHub Pages zu 100 % stabil!

### Rate Limiting & Security Architecture (Lokal adaptiert)

Kein Netzwerk-Rate-Limiting nötig. Stattdessen **lokaler Ressourcen-Schutz**:

- Maximale Dekompression-Größe bei .taktwerk.zip-Import (Zip-Bomb-Schutz, z. B. 2 GB Hardcap + Ratio-Check).
- Limit für gleichzeitige aktive Audio-Tracks vor Warnung (z. B. 12 parallele Spuren auf Mobile) und Begrenzung des lokalen Diagnostik-Logs (Ring-Buffer).

### Scalability & Analytics Pipeline

- **Speicherskalierung:** Ein 4-Minuten-Projekt mit 6 Monospuren (16-bit PCM, 48 kHz) belegt ca. 138 MB. Mit optionalem FLAC-Archive (V1) sinkt dies auf ca. 65–80 MB. Selbst 50 komplette Arrangements passen problemlos auf moderne Android-Smartphones (128–512 GB).
- **Analytics Pipeline:** Rein lokal in einer eigenen IndexedDB-Tabelle (practice_sessions + local_stats_rollup), vollständig einsehbar und löschbar durch den Nutzer.

# 12. Database Schema Design

Die Persistenz ist zweigeteilt: **Strukturierte Metadaten in IndexedDB (Dexie.js)** und **Binäre Audio-Daten im OPFS** (verknüpft über stabile UUIDs). Kein Remote-Multi-Tenant nötig — stattdessen **Profile-Scope** (profile_id), falls ein Nutzer z. B. Unterrichts-/Privat-Sets trennen möchte.

### Core Entities & Beziehungen

```text
AppSettings (singleton)
InstrumentProfile (1) ──── (n) Track
Project (1) ──── (n) TempoSection
Project (1) ──── (n) Track
Track   (1) ──── (n) Take ──── (1) OPFS Audio Blob (/projects/{projectId}/{takeId}.pcm)
Project (0..1) ── (n) PracticeSession (n) ──── (1) InstrumentProfile
MetronomePreset (standalone)
DiagnosticLogEntry (capped ring buffer)
```

### Schema-Tabellen (IndexedDB / Dexie DDL & TypeScript-Modelle)

```ts
// db/schema.ts — Dexie Schema v1
db.version(1).stores({
  settings: 'id', // Singleton 'global'
  instruments: 'id, family, name, isBuiltIn, updatedAt',
  presets: 'id, name, bpm, updatedAt, isFavorite',
  projects: 'id, title, updatedAt, createdAt, isArchived, *tags',
  tracks: 'id, projectId, instrumentId, sortOrder, activeTakeId',
  takes: 'id, trackId, projectId, createdAt, isArchived, storagePath',
  practiceSessions: 'id, startedAt, instrumentId, projectId, source',
  diagnosticLogs: '++seq, ts, level, scope'
});
```

#### Zentrale Tabellen-Felder (Auszug)

| Tabelle | Wichtige Felder | Datentyp / Bemerkung | Index / Scaling |
| --- | --- | --- | --- |
| **settings** | id, referenceHz, notationSystem ('de' \| 'intl'), theme, defaultInstrumentId, roundTripLatencyMs, btLatencyOverrideMs, audioOutputProfile, visualConductorOffsetMs, storageWarningMb, schemaVersion | Singleton-Objekt | id |
| **instruments** | id (UUID), name (z. B. „B-Trompete“), family ('brass' \| 'guitar' \| 'bass' \| 'vocal' \| 'other'), transpositionSemitones (+2, 0, -3, +7), tuningNotes[] (MIDI-Array für Gitarre), defaultInputGain, colorToken | Built-in + Custom Profile | family, updatedAt |
| **projects** | id (UUID), title, notes, baseBpm, timeSignature ({num, den}), keyRootMidi, keyMode, tempoMap[] (TempoSection[]), loopRange ({startSec, endSec} \| null), tags[], durationSec, masterVolumeDb, masterReverbPreset, createdAt, updatedAt | tempoMap als Embedded JSON für atomares Lesen | Multi-Entry-Index *tags, Sortierung updatedAt |
| **tracks** | id, projectId, name, instrumentId, sortOrder, activeTakeId, volumeDb (-60..+6), pan (-1..+1), stagePos ({x, y} V1), isMuted, isSolo, eqPreset, compressorPreset, reverbSend (0..1), colorToken | Soft-References zu takes | Composite Query über projectId + sortOrder |
| **takes** | id, trackId, projectId, label (Take 1), storagePath (OPFS-Pfad), codec ('pcm_i16' \| 'pcm_f32' \| 'flac'), sampleRate (48000), channels (1), durationFrames, latencyOffsetFrames (angewandte Korrektur!), peakDb, rmsDb, waveformPeaksPath (kompakte Int8-Downsample-Datei für 0 ms List-Render!), status ('complete' \| 'recovered' \| 'archived'), createdAt | Nie überschreiben → History/A-B-Vergleich pro Spur | trackId, projectId |
| **practiceSessions** | id, startedAt (UTC ms), endedAt, durationSec, instrumentId, projectId (optional), bpmAvg, source ('auto_studio' \| 'auto_tuner' \| 'auto_metronome' \| 'manual'), note | Append-only Log; ideal für CSV/JSON Export | startedAt Range-Queries für Heatmap |
| **presets** | id, name, bpm, timeSigNum, timeSigDen, subdivision, swingPct, accentLevels[], soundKit, countInBars, isFavorite | Schnellzugriff im Takt-Tab | updatedAt |

### Audit, History & Recovery-System

- **Undo/Redo-Stack (In-Memory Command Pattern):** Bis zu 30 Schritte für Studio-Parameter (Pan, Volume, Mute, Take-Wechsel, Tempo-Edit).
- **Crash-Safe Recording Journal:** Vor jedem REC schreibt die Engine activeRecording.json in OPFS. Fehlt beim App-Start der saubere complete-Abschluss, liest der Recovery-Scanner die Byte-Länge der unfertigen PCM-Datei aus, rekonstruiert durationFrames und bietet einen 1-Tap-Button: *„Abgebrochene Aufnahme (01:23) wiederherstellen“*.

### Transposition Reference Table (Domänen-Wahrheit für den Tuner)

| Profil | Klingend vs. Notiert | Formel (writtenMidi) | Beispiel (klingend → Anzeige) |
| --- | --- | --- | --- |
| C / Gitarre Std | Konzertstimmung (0) | concertMidi | E2 (40) → E2, A4 (69) → A4 |
| B / Bb (Trompete, Flügelhorn) | klingt gr. Sekunde tiefer | concertMidi + 2 | Bb3/B3 (58) → C4 |
| Es / Eb (Es-Trompete hoch) | klingt kl. Terz höher | concertMidi - 3 | Eb4 (63) → C4 |
| D (D-Trompete) | klingt gr. Sekunde höher | concertMidi - 2 | D4 (62) → C4 |
| F (Waldhorn) | klingt r. Quinte tiefer | concertMidi + 7 | F3 (53) → C4 |

*(Gitarre: Noten werden im Tuner üblicherweise in klingender Oktave E2 A2 D3 G3 B3 E4 angezeigt; deutsche Bezeichnung tauscht Bb → B und B → H.)*

# 13. API Design

**Architekturelle Klarstellung:** Da Taktwerk **keinen Server, keine Cloud und kein Backend** besitzt, gibt es **bewusst keine REST- oder GraphQL-Server-Endpoints**. Stattdessen definieren wir vier strenge **lokale Vertrags-APIs (Contracts)**, gegen die Frontend, AudioWorklet, Capacitor-Native-Plugin und Datei-Exports entkoppelt entwickeln (und per KI präzise generieren!).

### 13.1 Core Service Contract (AudioEnginePort — TS Interface)

```ts
export interface AudioEnginePort {
  readonly backend: 'webaudio' | 'oboe';
  init(sampleRate?: 48000): Promise<{ actualSampleRate: number; baseLatencyMs: number }>;
  
  // Transport & Metronom
  configureMetronome(cfg: MetronomeConfig): void;
  startMetronome(): void;
  stopMetronome(): void;
  setTempo(bpm: number, applyAt: 'immediate' | 'nextBeat'): void;
  
  // Studio Transport
  loadProjectGraph(project: ProjectAudioGraph): Promise<void>;
  play(fromFrame: number, loop?: FrameRange): void;
  pause(): void;
  seek(frame: number): void;
  startRecording(trackId: string, opts: RecordOptions): Promise<ActiveRecordingHandle>;
  stopRecording(): Promise<CompletedRecordingMeta>;
  
  // Realtime Param Updates (lock-free / zero-glitch)
  setTrackParams(trackId: string, params: Partial<TrackMixerParams>): void;
  
  // Tuner
  startPitchStream(opts: PitchOptions): Promise<void>;
  stopPitchStream(): void;
  
  // Calibration
  runLatencyCalibration(): Promise<{ roundTripMs: number; confidence: number }>;
  
  // Events
  subscribeClock(cb: (snap: ClockSnapshot) => void): () => void;
  subscribePitch(cb: (frame: PitchFrame) => void): () => void;
  subscribeMeters(cb: (levels: Record<string, MeterReading>) => void): () => void;
}
```

### 13.2 AudioWorklet ↔ Main Thread Message Protocol (Versioniert v: 1)

- **Main → Worklet (Command):**
    - { v: 1, type: 'CLICK_CFG', bpm, timeSigNum, accents, subdivision, swing }
    - { v: 1, type: 'REC_START', offsetCompensationFrames }
    - { v: 1, type: 'REC_STOP' }
- **Worklet → Main (Event):**
    - { v: 1, type: 'BEAT', bar, beat, subBeat, accentLevel, sampleFrame }
    - { v: 1, type: 'PCM_CHUNK', seq, channelData: Float32Array } *(Transferable — Zero-Copy!)*
    - { v: 1, type: 'REC_ERROR', code: 'RING_OVERRUN' | 'INPUT_DROPPED' }

### 13.3 Capacitor Native Bridge API (TaktwerkNative — Android APK)

- getAudioDeviceProfile() → { route: 'wired' | 'bluetooth' | 'speaker' | 'usb', suggestedLatencyMs, supportsExclusiveMode }
- setKeepScreenOn(enabled: boolean)
- scheduleLocalReminder({ hour, minute, daysOfWeek, title })
- shareExportFile({ path, mimeType, title })
- verifyReleaseChecksum() *(optional Diagnose)*

### 13.4 Einziger optionaler Outbound HTTP Call (User-Initiated Only!)

Ausschließlich wenn der Nutzer explizit auf *Einstellungen → Nach Updates prüfen* tippt:

```http
GET https://api.github.com/repos/{owner}/taktwerk/releases/latest
Accept: application/vnd.github+json
```

- **Auth:** Keine (Public Repo). **Tracking:** Keines. **Antwort-Felder genutzt:** tag_name, html_url, assets[].browser_download_url, body. **Rate Limit:** GitHub unauthenticated limit (60 req/h pro IP) — absolut unkritisch bei manuellem Aufruf.

### 13.5 .taktwerk.zip Bundle Format Spec (schemaVersion: "1.0")

```text
my-arrangement.taktwerk.zip
├── manifest.json            // schemaVersion, appVersion, exportedAt, sha256Checksums
├── project.json             // Project, TempoMap, Tracks, Mixer-Settings, Take-Metadaten
├── audio/
│   ├── {takeId_1}.wav       // 48 kHz Mono 24-bit oder 16-bit PCM (oder .flac in V1)
│   └── {takeId_2}.wav
└── waveforms/
    └── {takeId_1}.peaks     // Optional: vorab berechnete UI-Peaks (Int8 Min/Max Paare)
```

```json
// manifest.json Beispiel
{
  "format": "taktwerk-bundle",
  "schemaVersion": "1.0.0",
  "appVersion": "0.4.0",
  "exportedAt": "2026-12-21T20:15:00Z",
  "audioCodec": "wav_i24_48k",
  "integrity": {
    "audio/8f2b1c.wav": "sha256:9d8a..."
  }
}
```

- **Versioning Strategy:** Semantische Versionierung (major.minor.patch) auf Bundle-Ebene. Neue Minor-Felder sind stets optional mit Defaults; Major-Sprünge liefern deterministische Migrations-Funktionen (migrateV1ToV2(bundle)).
- **SDK / Webhook Considerations:** Entfällt (kein Server); stattdessen optionale **Web Share Target / Android Intent Filter** (application/vnd.taktwerk.bundle+zip, .taktwerk.zip), damit externe Apps Projekte direkt an Taktwerk übergeben können.

# 14. Security & Privacy

- **Authentication & Authorization:** Keine Accounts, keine Passwörter, keine Session-Tokens. Zugriffsschutz entspricht der OS-/Gerätesperre des Smartphones.
- **Encryption & Secrets Management:**
    - *At Rest:* Nutzt die Hardware-gestützte Android-Dateiverschlüsselung (File-Based Encryption). Optional (Future): Passwort-verschlüsselter Export-Container (AES-GCM 256 + PBKDF2/Argon2id via WebCrypto API).
    - *Signing Secrets:* Der **Android Release Keystore** (.jks) liegt **niemals im Git-Repo**, sondern verschlüsselt in GitHub Actions Secrets + zweifach gesichertem Offline-Backup. Verlust des Keystores würde Obtainium-Updates brechen!
- **Data Isolation:** PWA-Origin-Sandbox (github.io — oder besser eigene Domain / Subdomain wegen getrennter Origin-Isolation bei mehreren GitHub-Pages-Apps!). APK läuft in eigener Android App Sandbox.
- **Supply-Chain & Obtainium Integrity:**
    - Deterministischer GitHub Actions Build + veröffentlichte SHA256SUMS.txt pro Release.
    - **Obtainium-Schutz:** Fixer Release-Signer; jeder Manipulationsversuch schlägt durch Android-Signaturprüfung fehl.
    - Strenge **Content Security Policy (CSP)** in index.html: default-src 'self'; connect-src 'self' https://api.github.com; media-src 'self' blob:; worker-src 'self' blob:; (keine Fremdskripte, keine CDNs, keine Analytics-Domains!).
- **Abuse & Fraud Prevention:** Zip-Bomb-Guard beim Import (max. Dekompression 2 GB, max. 500 Einträge, Path-Traversal-Sanitizing ../ verboten). Zod-Schema-Validierung für alle importierten JSON-Dateien.
- **GDPR / DSGVO Compliance:** **Privacy by Non-Collection.** Taktwerk verarbeitet keine personenbezogenen Daten auf eigenen Servern, setzt keine Tracking-Cookies und benötigt kein Cookie-Banner. Ein kurzer transparenter Hinweis in der App erklärt den optionalen manuellen GitHub-Update-Check (Übertragung der IP an GitHub nur bei Klick).
- **Backup Strategy & Disaster Recovery:** Da es keine Cloud gibt, ist das größte Risiko **Geräteverlust oder Browser-Cache-Reset**.
    - Lösung: navigator.storage.persist() bei PWA-Installation + Erinnerungs-Badge alle 30 Tage (*„Letztes Backup vor 32 Tagen – Jetzt sichern?“* → 1-Tap Export auf lokale SD-Karte / eigenen Cloud-Ordner wie Nextcloud/Drive per Android Share Sheet).
- **Incident Response:** Bei kritischem Audio-/Datenverlust-Bug: Sofortiger Patch-Release als Hotfix-Tag (vX.Y.Z+1) via GitHub Actions; Obtainium liefert Update innerhalb von Stunden. Bekannte kritische Bugs werden zusätzlich oben in der README und Release-Notes vermerkt.

# 15. AI/Automation Systems

Dieses Produkt hat **zwei klar getrennte KI-Ebenen**, die sauber auseinandergehalten werden:

### Ebene A: KI-gestützter Entwicklungsworkflow (weil die App „mit KI entwickelt“ wird)

1. **Architektur-Guardrails (AGENTS.md / CLAUDE.md):** Fest hinterlegte Invariants für Coding-Agenten (z. B. *„Nie setInterval für Audio-Timing“, „Nie React-State in 60 fps Loops“, „Keine neuen NPM-Dependencies mit Telemetrie“, „Jede Transpositions-Formel über Unit-Test abdecken“*).
2. **Goldene Test-Fixtures (CI Evaluation):** Synthetische .wav-Dateien mit exakten Frequenzen (Bb3 = 233.08 Hz, E2 = 82.41 Hz, Trompeten-Obertonspektrum inkl. Rauschen) + erwarteten Cent-Werten und Klick-Offsets. KI-generierte DSP-Änderungen dürfen nur gemergt werden, wenn alle Audio-Tests grün sind!
3. **Contract-First Prompting:** Alle Implementierungen laufen streng gegen das AudioEnginePort-Interface und die Dexie-Typen.

### Ebene B: On-Device Signalverarbeitung & Optionale lokale ML-Systeme (ohne Cloud!)

- **Model Choices (Stufenplan):**
    - **MVP (Deterministisches DSP, 0 MB ML-Overhead):** YIN / McLeod Pitch Method für Tuning, RMS/Peak-Envelopes für Gain-Staging & Auto-Silence-Detection (pausiert Übe-Timer nach Stille).
    - **V1 (Leichtgewichtiges On-Device ML, optional nachladbar):** Kleines quantisiertes ONNX-/TFLite-Modell (onnxruntime-web WASM/WebGPU) für **Instrumenten-Auto-Erkennung** (unterscheidet automatisch Trompete vs. Gitarre im Practice-Log, falls der Nutzer vergisst umzuschalten! < 5 MB Modellgröße).
    - **Future (V2):** Quantisiertes Basic-Pitch-Modell (~15–20 MB) für lokale Audio-to-MIDI-Transkription eingespielter Trompeten-Linien.
- **Prompt Pipelines / Agent Architecture:** **Bewusst keine LLM-APIs** im Laufzeit-Produkt (widerspricht Zero-Backend / Offline / Latenz-Anforderung).
- **Memory Systems:** Lokale statistische Aggregations-Tabelle (intonation_profile) speichert laufende Durchschnittswerte (running mean, M2 für Welford-Varianz) pro MIDI-Ton & Instrument — datensparsam, < 50 KB.
- **Hallucination / Error Mitigation:** Pitch-Konfidenz-Schwellwert (z. B. MPM-Clarity ≥ 0.85): unsichere Töne (Anblasgeräusch, Saiten-Scheppern, Raumhall) werden *gar nicht* angezeigt statt falsche Zitter-Noten auszugeben!
- **Human-in-the-Loop:** Auto-erkannte Instrumente im Log und automatische Latenz-Offsets sind jederzeit mit 1 Tap übersteuerbar.
- **Cost & Latency Optimization:** 0 € Inferenzkosten pro Nutzer (lokale CPU/GPU). DSP läuft im dedizierten Web Worker mit **< 5 ms Rechenzeit pro 42 ms Frame** (RTF < 0.12).

# 16. Monetization & Business Model

Da die App **ohne Backend, ohne Account und über GitHub/Obtainium** läuft, liegen die laufenden Infrastrukturkosten bei **0,00 €/Monat** (GitHub Pages + GitHub Actions Free Tier für Public Repos). Das erlaubt ein radikales, hochvertrauenswürdiges Modell:

| Tier | Preis | Zielgruppe | Enthalten / Feature Gating |
| --- | --- | --- | --- |
| **Community (Standard)** | **0 € (FOSS)** | Solo-Musiker, GitHub-/Obtainium- & PWA-Nutzer | **100 % der Core-Funktionen (Metronom, Dirigent, Tuner, Multitrack-Studio, Export, Übe-Historie, Updates).** Keine Werbung, keine künstlichen Track-Limits! |
| **Supporter (Optional)** | **5–25 € einmalig** *(GitHub Sponsors / Ko-fi)* | Zufriedene Power-User | Freiwillige Wertschätzung; optional dezentes „Supporter“-Badge im About-Screen via lokalem Key. Keine funktionale Einschränkung für Nicht-Zahler. |
| **Ensemble / Musikschule Pack** *(Future, B2B/Edu)* | **49–149 € einmalig** (Pro Einrichtung) | Musikvereine, Blasorchester, Musikschulen | Vorinstallierbare Vereins-Branding-Config, gebündelte Arrangement-Vorlagen-Bibliothek, kuratiertes Offline-Installer-Set (MDM/Tablet-Koffer), Prioritäts-Support. |

- **CAC (Customer Acquisition Cost):** ~0 € (rein organisch über GitHub, Obtainium/IzzyOnDroid, Reddit, Musikvereine, kurze Demo-Videos).
- **LTV Considerations:** Bei 0 € Hosting-Grenzkosten ist jeder Supporter-Beitrag > 95 % Deckungsbeitrag (abzgl. Zahlungsanbieter-Gebühren). Alternativ entsteht langfristig Reputations- & Portfolio-Wert für den Gründer.
- **Expansion Revenue / Upsells:** Optionaler Verkauf von **professionell eingespielten Rhythmus-/Playback-Packs** (z. B. echte Drum-/Bass-Grooves als .taktwerk.zip-Starter-Bundles für Trompeter) oder *One-Time Supporter Bundles*.
- **Retention Economics:** Da kein Abo-Churn droht, wird der Erfolg nicht an MRR gemessen, sondern an **nachhaltiger Langzeitnutzung, GitHub-Releases-Adoption und freiwilliger Sponsoring-Konversionsrate** (realistisch 1–3 % bei engagierten FOSS-Communitys).
- *(Alternative falls doch kommerziell geschlossen: Einmalpreis 9,99 € als Play-Store-Release zur Bequemlichkeit, während der Open-Source-Build auf GitHub kostenlos bleibt — bekanntes, erfolgreiches Modell von z. B.* ***AntennaPod / Bitwarden / Syncthing-Fork / Organic Maps-Ökosystem****.)*

# 17. Analytics & KPIs

**Zero-Telemetry-Regel:** Es gibt **keine externen Analytics-Tracker** (kein Firebase, kein PostHog, kein Sentry). Alle Metriken werden aufgeteilt in **(a) persönliche In-App-Produktmetriken lokal** und **(b) anonyme Community-Signale**.

- **North Star Metric:** **„Weekly Completed Multi-Voice Sessions“** — Anzahl der Wochenprojekte/Sessions, in denen ein Nutzer ≥ 2 Stimmen aufgenommen oder aktiv geübt und lokal abgeschlossen hat. *(Persönlicher Indikator für das „eigenes Orchester“-Versprechen.)*
- **Activation Metrics (Lokal / Dogfooding / Beta-Feedback):**
    - Time-to-First-Beep/Tuner-Note: < 3 s nach App-Öffnung.
    - Anteil Nutzer, die innerhalb von 7 Tagen ≥ 1 Overdub (Spur 2 über Spur 1) erfolgreich abschließen.
- **Retention Metrics:**
    - Persönliche wöchentliche Übe-Konsistenz (Sessions/Woche, Trompete vs. Gitarre Ratio).
    - Öffentliche Proxy-Metriken: GitHub Release Download-Delta pro Version, Obtainium-Retention (indirekt über wiederkehrende Releases), GitHub Stars/Issues-Verhältnis.
- **Revenue Metrics:** Sponsoring-Konversion (Sponsors / aktive Release-Downloads), einmalige Edu-/Ensemble-Lizenzen (falls verfolgt).
- **Operational Metrics (Lokal im Diagnostik-Tab / Automated Tests):**
    - Audio-Underrun-Rate (< 0,1 % aller Render-Frames).
    - Durchschnittlicher Latenz-Kalibrierungsfehler (< ±3 ms).
    - Export-Fehlerrate (0 % bei validen Projekten).
- **Lokale Event-Namen (nur lokal im Ring-Buffer / optional für User-Dashboard):**
    - app_boot, tool_switched, tuner_lock_in_tune, metronome_session_stop, take_record_start, take_record_complete, take_recovered, bundle_exported, bundle_imported, backup_reminder_dismissed, audio_xrun_detected.
- **Dashboard-Empfehlungen:**
    1. **User-Facing Dashboard (Log-Tab):** Instrumenten-Verteilung, Wochentrend, längste Session, Tempo-Steigerung pro Projekt.
    2. **Developer Health Dashboard (nur Debug-Build / Settings → Diagnostik):** Letzte Buffer-Underruns, aktuelles sampleRate, baseLatency, outputLatency, OPFS-Quota, aktive Backend-Engine (WebAudio vs. Oboe).

# 18. Performance Requirements

| Metrik | Zielwert (PWA / Android Chrome) | Zielwert (Android APK + Oboe V1) |
| --- | --- | --- |
| **Cold Start bis interaktiv** | < 800 ms (Warm SW Cache) | < 600 ms |
| **Initial JS-Bundle (gzip, Core)** | < 220 KB (ohne lazy WASM) | identisch lokal gebündelt |
| **Metronom-Click Audio-Jitter** | < 1 ms (AudioWorklet Sample-Clock) | < 0,2 ms |
| **Tuner Pitch-Update-Latenz** | < 80 ms (bei E2) / < 40 ms (ab A3) | < 50 ms |
| **UI Framerate (Dirigent / Tuner)** | Konstant 60 fps (LTPO: 120 fps) | Konstant 60/120 fps |
| **Round-Trip Overdub-Latenz (roh)** | 40–110 ms (Kabel) → **< 3 ms korrigiert** | < 20 ms (Kabel) → **< 1 ms korrigiert** |
| **Max. gleichzeitige Mono-Spuren** | 8 Spuren stabil (Mittelklasse-Android) | 16 Spuren stabil |
| **CPU-Last (4 Spuren + Reverb)** | < 30 % eines Performance-Cores | < 15 % |
| **RAM-Verbrauch (10 Min. Record)** | < 180 MB (Streaming in OPFS!) | < 120 MB |
| **Reliability (Crash-Free Sessions)** | > 99,5 % | > 99,5 % |
| **Datenverlust bei Kill/Anruf** | 0 s ab letztem geflushten Chunk (< 1 s) | 0 s |

- **Offline Handling:** 100 % der Features (inkl. aller Fonts, Icons, Impulse-Responses, Worklet-Dateien) sind über den Service Worker precached. Kein einziges Feature wartet auf das Internet.
- **Sync Behavior:** Bewusst kein Hintergrund-Cloud-Sync. Manueller Export/Import erfolgt atomar über temporäre Staging-Ordner in OPFS — ein abgebrochener Import korrumpiert niemals ein bestehendes Projekt.

# 19. SEO & Growth Strategy

- **SEO Strategy (GitHub Pages Landing Page):** Ein schlankes, blitzschnelles statisches Landingpage-Build (taktwerk.app oder GitHub Pages) mit strukturierten Suchbegriffen rund um Schmerzpunkte statt Buzzwords: *„Trompete Stimmgerät 442 Hz B-Trompete Android offline“*, *„Open Source Metronom Dirigent App“*, *„Multitrack Overdub App Android ohne Account / ohne Cloud“*.
- **Content Strategy:** Kurze praxisnahe Leitfäden auf der Docs-Seite:
    - *„B-Trompete richtig stimmen: 442 Hz vs. 440 Hz & Transposition einfach erklärt“*
    - *„Android Audio-Latenz beim Mehrspur-Aufnehmen messen & ausgleichen“*
    - *„Eigene Apps über Obtainium sicher aktuell halten“*
- **Landing Page Structure:**
    1. Hero mit 15-Sekunden-Autoplay-Loop (Smartphone auf Notenständer dirigiert & mischt 3 Trompeten + Gitarre) + 3 klare Buttons: *„Im Browser starten (PWA)“* · *„APK / Obtainium“* · *„GitHub“*.
    2. Trust-Strip: *0 € · Kein Account · Kein Tracking · 100 % Offline*.
    3. 4 Feature-Blöcke mit echten UI-Screenshots (Takt/Dirigent, Tuner, Studio, Historie).
    4. Interaktive Mini-Demo (eingebetteter Live-Taktgeber direkt auf der Seite!).
- **Programmatic SEO Opportunities (Zero-Server, Build-Time generiert!):** Statische Unterseiten pro Instrument & Stimmung (z. B. /tuner/b-trompete-442hz, /tuner/gitarre-drop-d, /metronom/7-8-takt, /dirigent/6-8-schlagfigur).
- **Social Growth Loops & Influencer Strategy:** 20–40 Sekunden Short-Form-Videos (Reels/Shorts/TikTok) im „Self-Ensemble“-Format (*„4 Spuren, 1 Handy, 0 Cloud — so arrangiere ich eine Bigband-Linie im Wohnzimmer“*). Kooperation mit Mikro-Creatorn aus der Brass- & Open-Source-Android-Szene (keine teuren Werbekampagnen!).
- **Referral System:** Kein künstliches Bonus-System; stattdessen natürliches **File-Sharing-Referral** — jede verschickte .taktwerk.zip oder exportierte Playback-Info enthält einen dezenten Verweis, über den Bandkollegen Taktwerk direkt im Browser öffnen können.
- **Community Strategy:** GitHub Discussions für Preset-Tausch (presets/*.json), Taktart-Wünsche & Bugs; Aufnahme in **IzzyOnDroid**, **Obtainium App-Verzeichnis**, awesome-selfhosted/awesome-foss-android und Musiker-Foren (r/trumpet, r/brass, r/guitar, Musiker-Board).
- **Launch Strategy:** *Soft Launch v0.5* (Eigenes Dogfooding + 5–10 befreundete Bläser/Gitarristen im Verein) → *Public v1.0 Launch* gleichzeitig auf GitHub, r/fossdroid, r/trumpet und Hacker News („Show HN: Offline-first Android/PWA brass & guitar ensemble companion with conductor & multitrack overdubs“).

# 20. Development Roadmap

Ausgelegt für **1 Gründer/Entwickler mit KI-Unterstützung** (ca. 10–15 Std./Woche; Vollzeit verkürzt Zeiträume auf ~40 %).

| Phase | Zeitraum | Fokus & Lieferumfang | Produkt- / Tech-Meilenstein |
| --- | --- | --- | --- |
| **Phase 0: Foundation** | Woche 1–2 | Repo-Setup, Vite + React 19 + TS + Tailwind v4, Design Tokens, AGENTS.md, Dexie-Schema, GitHub Actions (PWA Pages + Test-APK Build) | v0.1.0 öffnet offline als PWA & APK (Obtainium-Update-Test erfolgreich!) |
| **Phase 1: Takt & Tuner** | Woche 3–5 | MetronomeProcessor (AudioWorklet), **Visueller Dirigent** (2/4–12/8), **Transponierender Tuner** (B/Es/F/D/C, H/B, 442 Hz, Verlaufsgraph), Goldene DSP-Test-WAVs | v0.3.0 im echten täglichen Trompeten-/Gitarren-Einsatz nutzbar |
| **Phase 2: Studio MVP** | Woche 6–10 | OPFS Streaming-Recorder (MessagePort-Chunks), Latenz-Kalibrierungs-Assistent, Mehrspur-Playback, Pan/Volume/Mute/Solo, Crash-Recovery, Takes, .taktwerk.zip + WAV Export | v0.5.0 („Eigenes Orchester“ komplett funktionsfähig!) |
| **Phase 3: Polish & Soft Launch** | Woche 11–12 | Empty/Error States, Bluetooth-Warnungen, Wake-Lock, Tablet/Landscape-Split-View, Storage-Manager, Backup-Erinnerung, Beta-Test mit 5–10 Musikern | v1.0.0 Public Launch (GitHub + Obtainium + IzzyOnDroid) |
| **Phase 4: V1 Expansion** | Woche 13–20 | Übe-Historie & Dashboard (Log-Tab), Tempo-Map & Taktwechsel, Master-Reverb & Orchester-Bühne, FLAC-Kompression, Intonations-Profil | v1.3.0 (Daten- & Arrangement-Power) |
| **Phase 5: Native Audio** | Woche 21–26 | Optionales **Oboe/AAudio Capacitor-Plugin** für < 20 ms Latenz & Live-Monitoring in der Android-APK | v1.5.0 (Studio-Latenz-Meilenstein) |

- **Empfohlene Team-Konstellation (falls später skaliert):** 1 Product-minded Fullstack/Web-Audio Engineer + 1 Audio/C++ DSP Engineer (Teilzeit für Oboe/WASM) + 1 UX/Motion-Designer (Review der Dirigierfiguren & Instrumenten-Ergonomie).
- **Kritische Abhängigkeiten:** Keystore-Sicherung (Phase 0 vor erstem Release!), reale Audio-Testgeräte (mind. 1 Samsung + 1 Budget-Android + Bluetooth- & Kabelkopfhörer).
- **Hiring Priority (wenn Budget vorhanden):** Als Erstes einen **Audio-DSP-/C++-Spezialisten** für Oboe-Latenz & Brass-Pitch-Feintuning — UI und CRUD baut ein KI-gestützter Produktentwickler extrem schnell selbst.
- **Roadmap-Risiken:** Verzettelung in DAW-Features (Editing/Comping/MIDI) vor Fertigstellung des stabilen Recording-Kerns. *Gegenmaßnahme:* Striktes Einfrieren von Future-Features bis v1.0.0 mindestens 30 Tage selbst fehlerfrei genutzt wurde.

# 21. Risks & Failure Modes

| Kategorie | Risiko / Failure Mode | Schwere | Gegenmaßnahme (Mitigation) |
| --- | --- | --- | --- |
| **Technisch (Audio)** | Starke Android-Audio-Latenz / Jitter variiert massiv zwischen OEMs (Samsung One UI, Xiaomi, Pixel) | **Kritisch** | Manueller + automatischer Loopback-Kalibrierungs-Assistent (ms-Offset-Shift); klarer Hinweis für Kabelkopfhörer; V1 Oboe-Engine |
| **Technisch (Browser)** | Android Chrome aktiviert ungefragt Voice-Processing (AGC/NS/Echo Cancellation), wodurch gehaltene Trompetentöne weggeregelt werden! | **Kritisch** | Strikte getUserMedia Audio-Constraints (false für alle 3 Flags) + Diagnose-Check in Audio-Settings (track.getSettings() anzeigen!) |
| **Technisch (PWA)** | Browser-Cache-Eviction löscht lokale Aufnahmen bei knappem Gerätespeicher | **Kritisch** | navigator.storage.persist() anfordern, APK als primäre Langzeit-Plattform empfehlen, monatliche lokale Backup-Erinnerung |
| **Technisch (Platform)** | SharedArrayBuffer fehlt auf GitHub Pages (fehlende COOP/COEP Header) | Hoch | Von Tag 1 an MessagePort mit Transferable-Buffer-Pool statt zwingendem SharedArrayBuffer entwickeln |
| **Produkt / Scope** | „Feature Creep“ → App mutiert zu einer mittelmäßigen mobilen DAW statt einer herausragenden Begleit-App | Hoch | Harte MVP-Regel: **Keine Piano-Roll, kein komplexes Clip-Cutting, kein Cloud-Feed.** Fokus auf Stimmen-Overdub + Takt/Dirigent + Tuner |
| **UX** | Bluetooth-Headset führt zu unbenutzbarer Rückkopplung oder 250 ms Versatz | Hoch | Automatische Route-Erkennung; Monitoring default OFF bei Bluetooth; einleuchtende Ein-Satz-Erklärung statt kryptischer Fehler |
| **Hardware / Akustik** | Trompete (100+ dB) übersteuert Smartphone-Mikrofon (digitales Clipping unrettbar) | Mittel | Permanentes Live-Peak-Meter vor & während Recording, deutliches rotes Clip-Warn-Overlay + Tipp („1–1,5 m Abstand / seitlich wegspielen“) |
| **Distribution / Security** | Verlust des Android Signing Keystores bricht Obtainium-Updates für alle Nutzer | Hoch | Keystore verschlüsselt in GitHub Secrets **und** doppelt offline (Passwortmanager + verschlüsselter USB-Backup) |
| **KI-Dev Risiko** | KI-Assistent generiert subtile Timing-Bugs (setTimeout, fehlende Disposal, RAM-Leaks bei AudioBuffer) | Mittel | Strenge AGENTS.md-Architekturregeln, Memory-Profil-Test (10 Min. Aufnahme-Loop), automatische Audio-Fixture-Tests in CI |
| **Scaling / Memory** | 8× 5 Min. 32-bit Float PCM sprengt Tab-RAM auf 4-GB-Android-Geräten | Hoch | Streaming-Write direkt in OPFS (FileSystemSyncAccessHandle), Wiedergabe per Chunked Buffering, Export in OfflineAudioContext |
| **Markt** | Niedrige Reichweite ohne App-Store-Präsenz (Play Store) | Mittel | PWA-Direktlink für sofortige Reibungslosigkeit + **IzzyOnDroid**-Listing als seriöser F-Droid-Multiplikator |

# 22. Final Product Evaluation

- **Strengths:**
    - Radikale Klarheit im Nutzenversprechen: Lösen eines echten, persönlich erlebten Musiker-Alltagsproblems (*Trompete + Gitarre + eigenes Orchester*).
    - Glasklarer technischer & produktstrategischer Wettbewerbsvorteil durch **Zero-Backend / Zero-Account / FOSS / Obtainium + PWA** — null laufende Kosten, maximale Langlebigkeit.
    - Ungewöhnlich starke Nischen-Kompetenz (Transposition, 442 Hz, deutsche H/B-Notation, visueller Dirigent mit echtem Iktus).
    - Architektonisch extrem sauber für KI-gestützte Entwicklung schneidbar (strikte Ports & Adapters, deterministische Unit-Testbarkeit).
- **Weaknesses:**
    - Kein automatischer Cross-Device-Sync zwischen Handy, Tablet und PC (bewusster Tradeoff für „kein Server“ — gelöst über ZIP-Export).
    - Auf Android bleibt Web-Audio-Input-Latenz im Browser-Modus geräteabhängig schlechter als native iOS CoreAudio-Apps — verlangt erstklassige UX rund um die Offline-Latenz-Kompensation bis V1 (Oboe).
    - Ohne Play Store ist die Installation für völlig technikfremde Nutzer leicht erklärungsbedürftig (aber durch den One-Click-PWA-Button weitgehend entschärft!).
- **Biggest Execution Challenges:**
    1. **Real-World-Audio-Disziplin auf Android:** echoCancellation: false korrekt durch alle OEM-WebViews zwingen + Clipping-freie Trompetenaufnahme + fühlbar straffe Latenzkompensation.
    2. **Pitch-Tracking-Ruhe:** Ein Tuner für sowohl knallige Trompeten-Obertöne als auch tief ausklingende Gitarrensaiten ohne nerviges Zappeln erfordert echtes Feintuning mit echten Aufnahmen.
    3. **Disziplin beim Scope-Cut:** Schnell zur täglich nutzbaren v0.5 kommen statt monatelang an Orchester-Bühnen-Animationen zu feilen.
- **Probability of Success:**
    - *Als persönlicher Alltags-Companion & starkes FOSS-/Portfolio-Produkt:* **Sehr hoch (85–90 %)**, sofern MVP-Disziplin eingehalten wird.
    - *Als breit genutzte Community-Nischen-App (1.000–25.000 aktive Musiker):* **Mittel–Hoch (55–65 %)**, stark getrieben durch authentische „Self-Ensemble“-Demo-Videos und IzzyOnDroid/Reddit-Seeding.
    - *Als Venture-Scale-Startup:* **Gering (und hier bewusst irrelevant)** — das Design maximiert Produktqualität, Datenhoheit und Rentabilität bei 0 € Burn statt Wachstum auf Kredit.
- **Key Leverage Points:**
    1. **Das erste Overdub-Erlebnis** muss magisch einfach sein: *Gitarre einspielen → sofort REC auf Trompete 1 → passt auf die Millisekunde zusammen.*
    2. **Der visuelle Dirigent** als sofort erkennbares Signature-Feature (macht Screenshots & Videos unverwechselbar).
    3. **Reibungslose GitHub/Obtainium + PWA-Pipeline** ab Tag 1, um auf jedem Probenabend sofort mit der neuesten Version zu testen.
- **What Would Make This Product Exceptional:**
    - Wenn ein Trompeter die App zum ersten Mal öffnet, automatisch **442 Hz / B-Trompete / H-Notation** funktioniert, der Dirigent sich *wirklich* wie ein menschlicher Auftakt anfühlt, und er in 3 Minuten ohne jedes Handbuch ein perfekt ausgerichtetes, warm nach Proberaum klingendes 3-stimmiges Mini-Ensemble auf seinem Handy exportiert.
- **What Would Cause It to Fail:**
    - Unzuverlässige oder asynchron driftende Aufnahmen nach Spur 2 (tötet Vertrauen sofort), verlorene Takes nach eingehendem Anruf, zappeliges Stimmgerät bei lauten Blechtönen oder das vorzeitige Überladen der Oberfläche mit DAW-Komplexität.

### Empfohlener nächster Schritt für die direkte KI-Umsetzung

Erstelle als erstes das Repo mit AGENTS.md, dem AudioEnginePort-Interface, dem GitHub-Actions-Release-Workflow (PWA + signierte APK für Obtainium) und einer **nackten Audio-Testseite** für genau **eine** kritische Hypothese auf deinem eigenen Android-Handy: *10 s Trompete bei echoCancellation: false aufnehmen, Latenz automatisch messen und eine zweite Stimme sample-genau darüber abspielen.* Sobald dieser 1-Spur-auf-2-Spur-Loop felsenfest sitzt, baut der Rest des PRDs sich geradlinig und risikoarm darauf auf.
