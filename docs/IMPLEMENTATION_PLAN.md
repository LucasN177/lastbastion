# Last Bastion – Implementierungsplan

## Spielidee

Last Bastion ist ein Tower-Defense-Browserspiel. Pro Level verteidigt der Spieler seine Basis gegen
mehrere Gegnerwellen. Besiegte Gegner und überstandene Wellen bringen **Coins**. Mit diesen Coins
baut der Spieler zwischen den Leveln seine Basis aus und **modernisiert sie durch die Zeitalter**:
von Steinschleudern und Holzpalisaden in der Steinzeit bis zu Lasergeschützen, Drohnen und
Mech-Truppen in der Zukunft. Auch die Gegner entwickeln sich mit – wer zu lange in einem Zeitalter
bleibt, wird überrannt.

### Kern-Loop

```
Level wählen ─► Bauphase (Türme/Truppen platzieren) ─► Wellen abwehren ─► Belohnung (Coins, Sterne)
      ▲                                                                            │
      └──────────── Basis ausbauen / Forschung / Zeitalter-Aufstieg ◄───────────────┘
```

### Zeitalter (vorläufig)

| # | Zeitalter          | Beispiel-Türme                    | Beispiel-Truppen         | Gegner-Beispiele             |
|---|--------------------|-----------------------------------|--------------------------|------------------------------|
| 1 | Steinzeit          | Steinschleuder, Speerwerfer       | Keulenkrieger            | Wölfe, Stammeskrieger        |
| 2 | Bronzezeit         | Bogenschützen-Turm, Kohlebecken   | Speerträger              | Streitwagen                  |
| 3 | Mittelalter        | Armbrust, Katapult, Ölkessel      | Ritter, Pikeniere        | Belagerungsramme, Reiterei   |
| 4 | Schwarzpulver      | Kanone, Musketenturm, Mörser      | Musketiere               | Grenadiere                   |
| 5 | Industrialisierung | MG-Nest, Artillerie, Teslaspule   | Infanterie               | Panzerzüge, Zeppeline        |
| 6 | Moderne            | Raketenwerfer, Flak, Scharfschütze| Spezialkräfte, Panzer    | Helikopter, Kampfpanzer      |
| 7 | Zukunft            | Laser, Railgun, Schildgenerator   | Drohnen, Mechs           | Roboter, Tarnkappen-Einheiten|

Die Daten liegen in [`src/config/eras.ts`](../src/config/eras.ts) und werden später um Türme,
Truppen und Gegner pro Zeitalter erweitert.

## Technik

| Bereich        | Entscheidung                                                         |
|----------------|----------------------------------------------------------------------|
| Engine         | **Phaser 4** (2D, WebGL/Canvas, Szenen, Tweens, Input)               |
| Sprache        | **TypeScript** (strict)                                              |
| Build          | **Vite**                                                             |
| Tests          | **Vitest** für die reine Spiellogik                                  |
| Linting        | ESLint + typescript-eslint                                           |
| Hosting        | **GitHub Pages**, Deployment per GitHub Actions bei jedem Push auf `main` |
| Speicherstand  | `localStorage` (versioniertes JSON, mit Migration)                   |
| Assets         | Anfangs Platzhalter-Grafik (Formen/Farben), später Sprite-Atlanten   |
| Zielgeräte     | Desktop, **Tablet und Smartphone** (Touch), installierbar als **PWA** |
| PWA            | `vite-plugin-pwa` (Web-App-Manifest, Service Worker, Offline-Cache)  |

### Architektur-Grundsätze

- **Logik und Darstellung trennen.** Spielregeln (Wellen, Schaden, Ökonomie, Pfadfindung, Speicherstand)
  liegen als reines TypeScript in `src/core/` und sind ohne Phaser testbar. Phaser-Szenen in
  `src/scenes/` lesen den Zustand und zeichnen ihn.
- **Datengetrieben.** Türme, Gegner, Wellen, Level und Upgrades sind Konfigurationsobjekte in
  `src/config/` – neues Inhaltsmaterial braucht keinen neuen Code.
- **Feste Simulationsschritte.** Die Simulation läuft in festen Ticks (z. B. 60 Hz) unabhängig von
  der Framerate; das ermöglicht Spielgeschwindigkeit 1×/2×/3× und deterministische Tests.
- **Mobile von Anfang an.** Jedes Feature muss auf Tablet und Handy bedienbar sein – nicht erst
  am Ende nachgerüstet (siehe nächster Abschnitt).

## Tablets, Smartphones und PWA

Das Spiel soll auf Desktop, Tablet und Smartphone gleichwertig laufen und sich als **Progressive
Web App** installieren lassen (Icon auf dem Startbildschirm, Vollbild, offline spielbar).

**Bedienung**
- Nur Pointer-Events (Maus und Touch einheitlich); nichts darf ausschließlich per Hover oder
  Rechtsklick erreichbar sein. Tooltips öffnen per Tippen bzw. langem Drücken.
- Touch-Ziele mindestens ca. 44 × 44 CSS-Pixel; Bauplätze und Buttons entsprechend groß.
- Bauen in zwei Schritten (Bauplatz antippen → Turm im Radialmenü wählen), Drag & Drop nie als Pflicht.
- Pinch-Zoom und Wischen zum Verschieben der Karte, falls Karten größer als der Bildschirm werden.
- Browser-Gesten im Spielfeld unterdrücken (`touch-action: none`, kein Doppeltipp-Zoom, kein Pull-to-Refresh).

**Layout**
- Spielauflösung 1280 × 720 mit `Scale.FIT`; das HUD sitzt an den Rändern und skaliert mit.
- Primär **Querformat**; im Hochformat erscheint ein Hinweis „Gerät drehen“ (Orientation-Lock im
  Manifest, wo der Browser ihn unterstützt).
- Safe Areas (Notch, Home-Indikator) über `env(safe-area-inset-*)` berücksichtigen.
- Schriftgrößen so wählen, dass Text auch auf einem ~6"-Handy in FIT-Skalierung lesbar bleibt.

**PWA**
- Web-App-Manifest: Name, Icons (192/512 px, maskable), `display: fullscreen`/`standalone`,
  `orientation: landscape`, Theme-Farbe; `start_url`/`scope` auf `/lastbastion/`.
- Service Worker (Workbox über `vite-plugin-pwa`) cached App-Shell und Assets → offline spielbar.
- Update-Hinweis „Neue Version verfügbar – neu laden“, damit Deploys auch installierte Apps erreichen.
- Apple-spezifische Angaben (`apple-touch-icon`, Statusleisten-Meta-Tags) für iOS.
- Speicherstand bleibt lokal; `navigator.storage.persist()` anfragen, damit iOS/Android den
  Spielstand nicht automatisch löschen.

**Leistung**
- Ziel: stabile 60 FPS auf aktuellen Mittelklasse-Handys; Objekt-Pools ab M2, Partikel und
  Effekte drosselbar (Grafikstufe „niedrig“).
- Automatische Pause bei `visibilitychange` (App im Hintergrund, Anruf).
- Asset-Budget im Blick behalten (Sprite-Atlanten, komprimierte Audioformate).

**Testen**
- Chrome DevTools Device-Mode bei jedem Feature; regelmäßig auf echten Geräten (Android Chrome,
  iOS Safari) über die GitHub-Pages-URL.
- Lighthouse-Prüfung (PWA, Performance) als Teil der Abnahme von M1.

### Geplante Ordnerstruktur

```
src/
  config/      Daten: eras, towers, enemies, waves, levels, upgrades
  core/        Reine Logik: GameState, WaveSpawner, Combat, Economy, Pathfinding, SaveGame
  entities/    Phaser-Objekte für Türme, Gegner, Projektile, Truppen
  scenes/      Boot, Menu, LevelSelect, Game, HUD, Base (Ausbau), GameOver
  ui/          Buttons, Panels, Tooltips
  main.ts
```

## Meilensteine

Jeder Meilenstein endet mit einer spielbaren, auf GitHub Pages deployten Version.

### M0 – Projekt-Setup ✅
- Vite + TypeScript + Phaser, ESLint, Vitest
- CI-Workflow (Lint, Typecheck, Tests, Build) für Branches und PRs
- Deploy-Workflow auf GitHub Pages für `main`
- Platzhalter-Titelbildschirm

### M1 – Spielbarer Prototyp (ein Level, ein Zeitalter) ✅
- PWA-Grundgerüst: Manifest, Icons (aus `public/icon.svg` generiert), Service Worker, Update-Hinweis,
  Querformat-Hinweis
- Touch-taugliche Bedienung (Bauplatz antippen → Turmauswahl), im Browser in Handy-Größe geprüft;
  **offen:** Test auf echten Geräten und Lighthouse-Prüfung
- Karte mit festem Pfad (Start → Basis), 10 Bauplätze neben dem Pfad
- Gegner laufen den Pfad entlang (Wegpunkte), Basis hat Lebenspunkte
- 2 Türme der Steinzeit (Steinschleuder: schnell, kurze Reichweite; Speerwerfer: stark, weite Reichweite),
  Zielauswahl „erster Gegner“
- 3 Gegner: Stammeskrieger, Wolf (schnell), Keulenträger (zäh)
- Projektile, Schaden, Tod von Gegnern, Coins pro Kill und Bonus pro überstandener Welle
- 6 Wellen aus Konfiguration, Button „Nächste Welle“
- HUD: Coins, Lebenspunkte, Wellenzähler; Sieg/Niederlage-Bildschirm mit „Nochmal“/„Menü“
- Tests: Pfad, Wellen-Spawner, Bauen, Kampf, Belohnungen, Sieg/Niederlage sowie ein
  Balancing-Test, der Level 1 automatisch durchspielt (ohne Türme und mit 4 Türmen verloren,
  mit vollem Ausbau gewonnen)

### M2 – Turm-Ausbau und Spielgefühl ✅
- Türme verbessern (Stufe 1–3) und verkaufen (70 % Erstattung) über ein Turm-Panel
- Zielprioritäten (erster, letzter, stärkster, nächster), pro Turm umschaltbar
- Dritter Steinzeit-Turm: Feuerkorb mit Flächenschaden
- Gegnertypen: Wolf (schnell), Schildträger (gepanzert), Ratten (Schwarm), Mammut (Boss mit Lebensbalken)
- Schadensarten Stich/Wucht/Feuer mit Resistenzen je Gegner (z. B. Schild: Stich ×0,4, Wucht ×1,25);
  Schadenszahlen grau = abgeschwächt, orange = Schwachstelle
- Level 1 auf 8 Wellen erweitert (Rüstung, Schwarm, Bosswelle)
- Spielgeschwindigkeit 1×/2×, Pause-Menü (Weiter, Ton an/aus, Neustart, Menü),
  automatische Pause, wenn die App in den Hintergrund geht
- Effekte: Partikel, Einschlagringe, Schadenszahlen (Objekt-Pool)
- Synthetisierte Soundeffekte per Web Audio (keine Audiodateien, Ton-Einstellung bleibt gespeichert)
- Tests: Ausbau, Verkauf, Resistenzen, Flächenschaden, alle vier Zielprioritäten; Balancing-Test
  prüft, dass sechs Türme ohne Ausbau verlieren und ein gemischter Ausbau gewinnt

### M3 – Kampagne, Basis-Ausbau und Speicherstand ✅
- Scharfes, randloses Rendering: Leinwand in echter Gerätepixel-Auflösung, die Kamera skaliert
  die 1280×720-Spielfläche; breitere oder höhere Bildschirme sehen mehr Landschaft statt
  schwarzer Balken, das HUD hängt an den sichtbaren Rändern (`src/ui/viewport.ts`)
- Levelauswahl „Steinzeit“ mit drei Karten (Das Tal, Am Fluss, Die Höhlen), Freischaltung
  nacheinander, Sterne nach verbleibenden Basis-Leben (≥ 90 % ★★★, ≥ 50 % ★★, sonst ★)
- Kampagnen-Coins: erster Sieg zahlt die Level-Belohnung × Sterne-Faktor (100/125/150 %),
  Wiederholungen 30 % plus Sterne-Verbesserung, Niederlagen 5 Coins pro überstandener Welle
- Bastion: Palisade (+Basis-Leben), Werkstatt (+Turmschaden), Tauschplatz (+Start-Coins),
  je drei Stufen; Kaserne/Truppen folgen in M5
- Speicherstand `lastbastion.save` mit Versionsnummer, Migration und `navigator.storage.persist()`
- Tests: Sterne, Belohnungen, Freischaltung, Gebäude, Migration; Balancing-Tests mit
  automatischen Spielern prüfen, dass Level 2/3 ohne bzw. mit Basis-Ausbau schaffbar sind

### M4 – Zeitalter-System ✅ (Steinzeit → Mittelalter)
- Aufstieg in der Bastion: alle Level des aktuellen Zeitalters gewonnen + Kampagnen-Coins
  (Bronzezeit 400, Mittelalter 900); Zeitalter ohne Level zeigen „folgen bald“
- Levelauswahl mit einer Seite pro Zeitalter; das erste Level eines Zeitalters öffnet sich erst
  nach dem Aufstieg
- Neue Türme: Bronzezeit Bogenschützen (Stich, schnell) und Katapult (Wucht, Fläche, weit);
  Mittelalter Armbrustturm (schwerer Stich) und Tribok (Wucht, Fläche, sehr weit).
  Das Baumenü zeigt alle Türme bis zum erreichten Zeitalter in einem Raster
- Neue Gegner: Bronzekrieger, Streitwagen, Kriegselefant (Boss); Fußsoldat, Reiter, Ritter,
  Rammbock, Belagerungsturm (Boss)
- Je drei neue Karten für Bronzezeit und Mittelalter mit eigenem Farbthema und eigener Basis
- Gebäude bekommen pro Zeitalter zwei neue Stufen und neue Namen
  (Palisade → Lehmmauer → Steinmauer, Werkstatt → Bronzegießerei → Schmiede, Tauschplatz → Markt → Handelshaus)
- Balancing-Tests: Jedes neue Level ist mit den Türmen des eigenen Zeitalters und einem
  plausiblen Basis-Ausbau schaffbar, mit Türmen des vorherigen Zeitalters dagegen nicht
- Offen: Schwarzpulver bis Zukunft folgen schrittweise mit eigenen Inhalten

### M5 – Truppen ✅ (Steinzeit → Mittelalter)
- Kasernen werden wie Türme auf Bauplätzen gebaut; ihre Soldaten stellen sich an einem
  Sammelpunkt auf dem Weg auf, halten je einen Gegner im Nahkampf fest und kehren nach
  ihrem Tod nach einer Wartezeit zurück; untätige Soldaten heilen sich
- Sammelpunkt: im Kasernen-Panel „Sammelpunkt“ antippen, dann auf den Weg in Reichweite tippen
- Truppen je Zeitalter: Kriegerlager (Keulenkrieger), Speerkämpfer, Ritterhalle (Ritter);
  das Baumenü zeigt nur die neueste Kaserne des erreichten Zeitalters
- Neues Bastion-Gebäude Kriegerhütte → Kaserne → Garnison: Stufe 1 schaltet Truppen frei,
  weitere Stufen geben mehr Leben für Soldaten
- Tests: Aufstellen, Blockieren, Tod und Rückkehr, Sammelpunkt-Regeln, Verkaufen, Upgrades;
  Balancing-Tests stellen sicher, dass eine Kaserne im Mix hilft, aber den Basis-Ausbau
  nicht ersetzt
- Offen: Heldeneinheit (steuerbar, mit Fähigkeit und Abklingzeit); Truppen für spätere Zeitalter

### M6 – Fähigkeiten, Forschung, Balancing ✅ (Steinzeit → Mittelalter)
- Aktive Fähigkeiten in der HUD-Leiste: Steinhagel (Steinzeit, Wucht + kurzes Taumeln),
  Brandpfeile (Bronzezeit, Feuer + Brand), Fallgitter (Mittelalter, hält Gegner fest);
  antippen, dann aufs Ziel tippen; Abklingzeit als Kreissektor; Bosse nur kurz betäubt
- Forschungsbaum: fünf Knoten je Zeitalter (Schaden je Schadensart, Reichweite,
  Truppen, Fähigkeiten), eigener Bildschirm aus der Bastion, Seiten je Zeitalter
- Speicherstand v2 (Forschung), v1-Stände werden migriert
- Kampagnen-Simulator (`src/config/campaignSim.ts`, `npm run balance`): ein Bot spielt die
  ganze Kampagne, kauft Gebäude und Forschung, steigt auf und nutzt Fähigkeiten. Tests prüfen:
  Kampagne in ≤ 20 Versuchen, kein Level braucht mehr als 3 Versuche, Ära-Einstiege nicht
  mit 3 Sternen, auch ohne Forschung schaffbar
- Erkenntnis aus dem Simulator: Die Mittelalter-Presets der Balancing-Tests waren mit dem
  Coin-Fluss der Kampagne nicht erreichbar; Presets angepasst, Bronzezeit 1 etwas schwerer
- Fähigkeiten für spätere Zeitalter: Artillerieschlag (Moderne) und Orbitallaser (Zukunft) sind
  mit ihren Zeitaltern umgesetzt

### M7 – Politur und Veröffentlichung (in Arbeit)
Erledigt:
- Laufendes Level wird zwischen den Wellen gespeichert (`Game.snapshot`/`Game.restore`, eigener
  Speicherplatz `lastbastion.run`). Fortsetzen geht aus dem Menü oder über die Levelkarte. Sieg,
  Niederlage und Neustart löschen den Stand. Der Kampagnen-Fortschritt wurde schon vorher gespeichert.
- Einstellungen: Soundeffekte, Musik, Vibration, reduzierte Effekte (weniger Partikel, keine
  Schadenszahlen, kein Wackeln), Fortschritt löschen mit Bestätigung
- Musik je Zeitalter, live erzeugt mit Web Audio (Trommel, Bordun, Melodie in der Tonleiter der
  Ära), pausiert im Hintergrund
- Vibration (`navigator.vibrate`) bei Bau, Treffern auf die Basis, Fähigkeiten, Sieg und Niederlage
- Statistik (Gegner, Bosse, Wellen, Level, Türme, Fähigkeiten, Spielzeit). Sie bleibt beim
  Zurücksetzen erhalten.
- Sprite-Pipeline mit Atlanten je Ära, Ladebalken beim Start
- Auto-Modus: Schalter „Auto“ in der HUD-Leiste. Ist er an, startet nach jeder besiegten Welle
  die nächste von selbst, 2 Sekunden Spielzeit nachdem das Feld leer ist. Die erste Welle
  startet weiter der Spieler. Die Wahl bleibt in den Einstellungen gespeichert; im Tutorial gibt
  es den Schalter nicht.
- Tutorial-Level „Übungsplatz“ (3 Wellen, eigene Karte, `src/config/tutorial.ts`). Schritte führen
  durch Bauen, Welle starten, Verbessern, Fähigkeit und Tempo, ein pulsierender Ring zeigt das Ziel.
  Wer vorgreift, überspringt Schritte (`TutorialProgress`). Neue Spieler landen über „Spielen“
  direkt darin, in den Einstellungen lässt es sich wiederholen. Keine Belohnung, kein Spielstand.
- Endlos-Modus je Ära auf der Karte ihres letzten Levels, frei sobald dieses gewonnen ist
  (`src/core/endless.ts`). Er beginnt mit den Wellen des Levels und wiederholt dann dessen letzte
  drei mit mehr Gegnern und mehr Leben; alle 10 Wellen kommt der Boss des Levels dazu. Rekord je Ära
  (`lastbastion.endless`), Coins nur für Wellen über dem Rekord. Fortsetzen wie bei Leveln.
- Weniger Speichermüll pro Tick gegen Ruckler auf Mobilgeräten: Projektile und Partikel kommen
  aus einem `Pool` (`src/core/pool.ts`), Gegnerpositionen werden in place geschrieben
  (`Path.placeAt`), Zielsuche und Schleifen ohne Listenkopien, Blickrichtung ohne neue Keys pro
  Frame. Gleicher Spielablauf, in einer Medieval-Simulation rund 30 % weniger GC-Läufe.

### Zeitalter Schwarzpulver und Industrialisierung ✅

- Je drei Level: Schwarzpulver „Die Schanze“, „Der Hafen“, „Die Zitadelle“; Industrialisierung
  „Die Fabrik“, „Die Eisenbahn“, „Das Stahlwerk“.
- Türme: Musketenturm (Stich), Kanone (Wucht, Fläche), Landsknechte (Truppen); Gatling (Stich,
  schnell), Haubitze (Wucht, Fläche, weit), Schützengraben (Truppen).
- Gegner: Musketier, Pikenier, Kürassier, Boss Bombarde; Infanterie, Dragoner, Dampfpanzer, Boss
  Zeppelin. Fähigkeiten Pulverfass (Feuer + Brand) und Schrapnell (Stich + Betäubung), je fünf
  Forschungen, zwei Gebäudestufen je Ära mit neuen Namen, Karten-, Musik- und UI-Themes.
- Das Baumenü zeigt ab neun Türmen zwei Reihen à sechs, die Wellenanzeige rutscht ab vier
  Fähigkeiten unter den Wellenknopf.
- Die 3D-Bastion nutzt für beide Ären das Mittelalter-Modell, bis eigene Modelle mit Blender
  gebaut sind (`art/bastion/bastion.py`). Die 2D-Gebäude haben eigene Zeichnungen.
- Balancing-Erkenntnis: Bosse und Panzer mit starker Stich-Resistenz machten die Stich-Türme der
  eigenen Ära wertlos und das Spiel ohne Forschung unschaffbar; die Resistenzen sind abgeschwächt.
  Der Simulator kauft im Modus „ohne Forschung“ keine Forschung mehr.

### Zeitalter Moderne ✅

- Drei Level: „Der Stützpunkt“, „Die Autobahn“, „Der Flughafen“. Aufstieg kostet 5500 Coins
  (vorher 8000: der Simulator musste dafür Industrie 1 zwölfmal wiederholen).
- Türme: Scharfschützen (Stich, sehr weit), Raketenwerfer (Feuer, Fläche), Kommandoposten
  (Truppen: Spezialkräfte). Gegner: Sturmsoldat, Geländewagen, Kampfpanzer, Boss Kampfhubschrauber.
- Fähigkeit Artillerieschlag (Wucht + Betäubung), fünf Forschungen, zwei Gebäudestufen mit neuen
  Namen (Betonbunker, Rüstungswerk, Handelszentrum, Militärbasis), Karten-, Musik- und UI-Theme.
- Grafik: noch keine Low-Poly-Sprites, alles ist Code-Grafik in `draw.ts`. Kartenteile werden nicht
  mehr aus früheren Ären geliehen, damit die Karte das eigene Farbthema zeigt.
- Ab sechs Fähigkeiten werden die Knöpfe in der HUD-Leiste kleiner und rücken zusammen, Pause wird
  schmaler. Das Baumenü hat drei Reihen à sechs.
- Forschung für Fähigkeiten verkürzt ab hier keine Abklingzeit mehr (fünf Stufen à 15 % haben sie
  schon auf ein Viertel gebracht), sie erhöht nur noch die Wirkung.
- Balancing-Erkenntnis: Spieler erreichen die Moderne mit Gebäudestufe 4–6, nicht 9. Forschung
  verdoppelt etwa den Schaden, deshalb gewinnt der Simulator mit Forschung fast fehlerfrei und
  ohne Forschung nur knapp. Ein früher Vorstoß schneller Geländewagen kostet beide ein paar Leben,
  bevor genug Türme stehen; so bleiben die Level mit Forschung bei zwei Sternen und sind ohne
  Forschung schaffbar. „Die Autobahn“ hat nur acht Bauplätze, weil dort jeder Platz zwei
  Straßen deckt und die alten Türme sonst mithalten.

### Zeitalter Zukunft ✅

- Drei Level: „Die Megastadt“, „Der Reaktor“, „Das letzte Bollwerk“. Damit ist die Kampagne
  vollständig (21 Level). Aufstieg kostet 7000 Coins (vorher 15000).
- Türme: Laserturm (Feuer, sehr schnell), Railgun (Wucht, Fläche, sehr weit), Mech-Hangar
  (Truppen: Mechs). Gegner: Kampfroboter, Kampfdrohne, Schwebepanzer, Boss Mutterschiff.
- Fähigkeit Orbitallaser (Feuer + Brand), fünf Forschungen, zwei Gebäudestufen (Schildwall,
  Nanofabrik, Handelsnetz, Kommandozentrale), Karten-, Musik- und UI-Theme mit dem neuen
  Rahmenstil `bevel` (abgeschrägte Ecken).
- Grafik wie bei der Moderne als Code-Grafik, bis Low-Poly-Sprites folgen.
- In der Bastion steht im letzten Zeitalter „Die Bastion hat das letzte Zeitalter erreicht“.
- Sieben Fähigkeiten und 16 Turmkarten passen ohne weitere Layout-Änderung (kompakte HUD-Leiste,
  drei Reihen im Baumenü).
- Simulator: mit Forschung 39 Versuche, alle Zukunft-Level beim ersten Sieg ★★; ohne Forschung
  71 Versuche.

Offen:
- Echte Grafik (Bilder für die Atlanten), Tests auf mehreren Geräten
- Low-Poly-Sprites für Moderne und Zukunft (Türme, Gegner, Soldaten, Gebäude, Karte, Fähigkeiten)
  und 3D-Modelle der Bastion ab Schwarzpulver

## Arbeitsweise

- Kleine Commits; `main` ist immer deploybar, jeder Push auf `main` geht live.
- Spiellogik in `src/core/` bekommt Unit-Tests, bevor Inhalte darauf aufbauen.
- Balancing-Werte ausschließlich in `src/config/`, nie im Szenencode.

## Offene Fragen

- Kartenformat: handgebaute Pfade im Code oder Editor wie [Tiled](https://www.mapeditor.org/) (JSON-Export)?
- Freies Bauen (Labyrinth bauen) oder feste Bauplätze? Plan geht von festen Bauplätzen aus.
- Grafikstil: Pixel-Art oder Vektor/Flat? Bestimmt die Asset-Pipeline ab M7.
- Nur Querformat, oder zusätzlich ein Hochformat-Layout fürs Handy?
- Monetarisierung/Online-Features sind nicht geplant; alles läuft lokal im Browser.
