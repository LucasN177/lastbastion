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

### Architektur-Grundsätze

- **Logik und Darstellung trennen.** Spielregeln (Wellen, Schaden, Ökonomie, Pfadfindung, Speicherstand)
  liegen als reines TypeScript in `src/core/` und sind ohne Phaser testbar. Phaser-Szenen in
  `src/scenes/` lesen den Zustand und zeichnen ihn.
- **Datengetrieben.** Türme, Gegner, Wellen, Level und Upgrades sind Konfigurationsobjekte in
  `src/config/` – neues Inhaltsmaterial braucht keinen neuen Code.
- **Feste Simulationsschritte.** Die Simulation läuft in festen Ticks (z. B. 60 Hz) unabhängig von
  der Framerate; das ermöglicht Spielgeschwindigkeit 1×/2×/3× und deterministische Tests.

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

### M1 – Spielbarer Prototyp (ein Level, ein Zeitalter)
- Kachelkarte mit festem Pfad (Start → Basis), Bauplätze neben dem Pfad
- Gegner laufen den Pfad entlang (Wegpunkte), Basis hat Lebenspunkte
- 2 Türme der Steinzeit (Steinschleuder: Einzelziel; Speerwerfer: Reichweite), Zielauswahl „erster Gegner“
- Projektile, Schaden, Tod von Gegnern, Coins pro Kill
- Wellen-Spawner aus Konfiguration, Button „Nächste Welle“
- HUD: Coins, Lebenspunkte, Wellenzähler; Sieg/Niederlage-Bildschirm
- Tests: Wellen-Spawner, Schadensberechnung, Coin-Vergabe

### M2 – Turm-Ausbau und Spielgefühl
- Türme verbessern (Stufe 1–3) und verkaufen (Teil-Erstattung)
- Zielprioritäten (erster, letzter, stärkster, nächster)
- Gegnertypen: schnell, gepanzert, Schwarm, Boss
- Rüstung/Resistenzen und Schadensarten (Stich, Wucht, Feuer, später Explosion/Energie)
- Spielgeschwindigkeit 1×/2×, Pause
- Einfache Effekte (Treffer-Partikel, Schadenszahlen), erste Soundeffekte

### M3 – Kampagne, Basis-Ausbau und Speicherstand
- Level-Auswahl mit mehreren Karten, Sterne-Bewertung (Basis-HP am Ende)
- Meta-Währung: Coins aus Leveln fließen in die **Basis**
- Basis-Bildschirm: Gebäude ausbauen (z. B. Mauer = mehr Basis-HP, Schmiede = Turmschaden,
  Markt = mehr Coins, Kaserne = Truppen)
- Speicherstand in `localStorage` mit Versionsnummer und Migration
- Tests: Ökonomie, Freischaltungen, Speichern/Laden

### M4 – Zeitalter-System
- Zeitalter-Aufstieg in der Basis (Kosten + Mindest-Level), siehe `ERAS`
- Pro Zeitalter neue Türme, Gebäude-Stufen, Gegner und optische Themes (Farben, Karten-Tileset)
- Ältere Türme bleiben nutzbar, werden aber relativ schwächer → Anreiz zur Modernisierung
- Gegner-Skalierung je Level, sodass Rückstand im Zeitalter spürbar wird
- Inhalte zuerst für Steinzeit → Mittelalter, danach schrittweise bis Zukunft

### M5 – Truppen
- Kaserne erzeugt Einheiten, die sich auf dem Pfad aufstellen und Gegner blockieren
- Sammelpunkt per Klick verschiebbar
- Truppentypen je Zeitalter (Keulenkrieger → Ritter → Infanterie → Mechs)
- Heldeneinheit (optional): steuerbar, mit Fähigkeit und Abklingzeit

### M6 – Fähigkeiten, Forschung, Balancing
- Aktive Fähigkeiten (Steinhagel, Brandpfeile, Artillerieschlag, Orbitallaser)
- Forschungsbaum innerhalb eines Zeitalters
- Balancing-Tabellen und ein Headless-Simulator (Vitest/Node), der Level automatisch durchspielt
  und Schwierigkeit/Coin-Kurven prüft

### M7 – Politur und Veröffentlichung
- Echte Grafik (Sprite-Atlanten je Zeitalter), Musik, Soundeinstellungen
- Touch-Steuerung und responsive Layout für Mobilgeräte
- Tutorial-Level, Einstellungen, Statistiken
- Endlos-Modus als Langzeitziel
- Performance: Objekt-Pools für Projektile/Gegner, Asset-Preloading mit Ladebalken

## Arbeitsweise

- Kleine Commits; `main` ist immer deploybar, jeder Push auf `main` geht live.
- Spiellogik in `src/core/` bekommt Unit-Tests, bevor Inhalte darauf aufbauen.
- Balancing-Werte ausschließlich in `src/config/`, nie im Szenencode.

## Offene Fragen

- Kartenformat: handgebaute Pfade im Code oder Editor wie [Tiled](https://www.mapeditor.org/) (JSON-Export)?
- Freies Bauen (Labyrinth bauen) oder feste Bauplätze? Plan geht von festen Bauplätzen aus.
- Grafikstil: Pixel-Art oder Vektor/Flat? Bestimmt die Asset-Pipeline ab M7.
- Monetarisierung/Online-Features sind nicht geplant; alles läuft lokal im Browser.
