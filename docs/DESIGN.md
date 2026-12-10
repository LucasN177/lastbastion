# Last Bastion – Design

Verbindliche Regeln für Bedienoberfläche und Grafikstil. Neue Szenen, Türme, Gegner und
Zeitalter halten sich daran; Abweichungen werden hier ergänzt, nicht still im Code getroffen.

**Grundentscheidungen**

1. **Jedes Zeitalter hat ein eigenes UI-Theme.** Panels, Knöpfe, Rahmen, Titelschrift und
   Ornamente wechseln mit der Ära: von Fels und Leder bis zum Hologramm.
2. **Struktur und Spielsignale bleiben gleich.** Layout, Größen, Positionen und die
   Bedeutungsfarben (Gefahr, Erfolg, Coins, Schadensarten, eigene Truppen) sind in allen
   Zeitaltern identisch. Wer ein Zeitalter gelernt hat, findet sich in jedem anderen zurecht.
3. **Code-Grafik ist Platzhalter für Sprites.** Heute wird alles per `Graphics` gezeichnet.
   Später ersetzen Sprites diese Zeichnungen 1:1. Die Regeln für Perspektive, Größe, Ankerpunkt
   und Farbrollen gelten schon jetzt, damit der Wechsel ohne Umbau der Szenen geht.

Abschnitt 11 listet, wo der Code heute davon abweicht.

---

## 1. Prinzipien

- **Lesbar auf dem Handy.** Das Spiel muss auf einem 6"-Phone im Querformat gut bedienbar sein.
  Alles wird zuerst für diesen Fall entschieden, der Desktop bekommt nur mehr Rand.
- **Silhouette vor Detail.** Gegner und Türme müssen in 1 s und auf 30 px Größe erkennbar sein.
- **Jede Aktion gibt Rückmeldung.** Bild und Ton, sofort, ohne Text lesen zu müssen.
- **Die Karte gehört dem Spiel.** UI verdeckt nie Wege, Bauplätze oder die Basis.
- **Farbe ist nie das einzige Signal.** Immer zusätzlich Form, Symbol oder Zahl.

## 2. Raster, Fläche und Ebenen

**Designfläche:** 1280 × 720 Spielpixel (`GAME_WIDTH`/`GAME_HEIGHT`). Sie ist auf jedem Gerät
vollständig sichtbar. Breitere oder höhere Bildschirme zeigen zusätzlichen Rand
(`View` in `src/ui/viewport.ts`). Alle Maße in diesem Dokument sind Spielpixel; auf einem
Phone entspricht 1 Spielpixel etwa 0,55 CSS-Pixel.

**Randverankerung:** UI am Rand wird am sichtbaren Rand (`view.left/top/right/bottom`)
ausgerichtet, nicht an der Designfläche. Inhalte (Karten, Karten-Raster) bleiben in der
Designfläche zentriert.

**Abstände:** 8er-Raster. Erlaubte Werte: 4, 8, 12, 16, 24, 32, 48, 64.

| Zone | Maße | Inhalt |
|---|---|---|
| Kopfzeile (Menüs) | Mitte bei y = top + 60 | links Zurück, Mitte Titel, rechts Coins |
| HUD (Level) | Höhe 72, ganze Breite | siehe Abschnitt 6 |
| Inhalt (Menüs) | y 140 – 560 | Karten, Bäume, Listen |
| Aktionsleiste (Menüs) | Mitte bei y 625, Höhe 110–116 | Hauptaktion des Bildschirms |
| Rand der Karte | 24 px | keine Bauplätze, keine UI über Wegen |

**Ebenen** (`DEPTH` in `GameScene`): Karte 0 · Bauplätze 3 · Türme 4 · Einheiten 5 ·
Reichweite 6 · Effekte 7 · HUD 10 · Popups 20 · Overlays 100. Neue Elemente reihen sich ein,
statt eigene Zahlen zu erfinden.

## 3. Farben

Farben sind **Tokens** aus `src/ui/theme.ts`, nie Hex-Werte in Szenen. Es gibt drei Gruppen:
Theme-Tokens (`UI`), Signalfarben (`SIGNAL`) und die Kunst-Palette in `src/ui/draw.ts`
(`ART`, `IMPACT_COLORS` und die Materialfarben der Zeichnungen). Text braucht CSS-Notation:
`css(UI.accent)`, `css(SCRIM, 0.67)`.

### 3.1 Theme-Tokens (wechseln je Zeitalter)

| Token | Rolle |
|---|---|
| `bg` | Hintergrund der Menüs |
| `panel` | Fläche von Karten, Popups, HUD |
| `panelRaised` | gedrückter Knopf, Hover, Auswahl |
| `border` | Linien, Verbindungen, inaktive Rahmen |
| `accent` | Rahmen aktiver Elemente, Fokus |
| `accentDim` | Rahmen von Elementen, die noch nicht bereit sind |
| `textAccent` | Titel, hervorgehobene Werte |
| `text` | Fließtext |
| `textMuted` | Erklärungen, Nebeninfos |
| `fontTitle` | Titelschrift der Ära |

Kontrast: `text` auf `panel` mindestens 7:1, `textMuted` und `textAccent` auf `panel`
mindestens 4,5:1. Jedes neue Theme wird darauf geprüft.

### 3.2 Signalfarben (in allen Zeitaltern gleich)

| Token | Wert | Bedeutung |
|---|---|---|
| `danger` | `#e57373` | Fehler, Leben verloren, „geht nicht“ |
| `success` | `#81c784` | erledigt, erforscht, gewonnen |
| `coin` | `#f0c674` | Coins, Belohnungen |
| `coinEdge` | `#b8862b` | Rand der Münze |
| `hp` | `#e57373` | Herz, Treffer auf die Basis |
| `bossBar` | `#c62828` | Lebensbalken des Bosses |
| `team` | `#64b5f6` | eigene Truppen, Sammelpunkt; **Gegner tragen nie Blau** |
| `fire` | `#f28c28` | Brand |
| `stun` | `#ffd54f` | betäubt |
| `target` | `#f28c28` | Wirkradius beim Zielen einer Fähigkeit |
| `resisted` / `weak` / `neutral` | `#9e9e9e` / `#ffb74d` / `#ffffff` | Schadenszahl bei Resistenz / Schwäche / normal |
| `highlight` | `#ffffff` | Auswahl und Reichweite auf der Karte |
| `shadow` | `#000000` | Schatten, Konturen von Text |
| `SCRIM` | `#000000` | Abdunkeln hinter Hinweisen und Overlays (mit Deckkraft) |

Die Schadensarten selbst zeigen sich über Symbole und die Partikelfarben in `IMPACT_COLORS`
(Wucht Steingrau, Stich Holz/Knochen, Feuer Gelb–Orange–Rot).

`index.html` (Ladebildschirm, PWA-Farbe) nutzt `bg` der Steinzeit als festen Wert, weil er vor
dem Spielcode geladen wird.

### 3.3 UI-Themes je Zeitalter

Alle Zeitalter sind umgesetzt (`STONE_UI`, `BRONZE_UI`, `MEDIEVAL_UI`, `GUNPOWDER_UI`,
`INDUSTRIAL_UI`, `MODERN_UI`, `FUTURE_UI` in `theme.ts`). Eine neue Ära ohne eigenes Theme nutzt
das Theme der letzten früheren Ära. `theme.test.ts` prüft jedes Theme auf die
Kontrastregeln aus 3.1.

| Zeitalter | Material und Motiv | `bg` | `panel` | `accent` | `textAccent` | Titelschrift |
|---|---|---|---|---|---|---|
| Steinzeit | Fels, Leder, Knochen; Kerben statt Ornamente | `#14110f` | `#2a221c` | `#c8a165` | `#f0c674` | kräftige Serif |
| Bronzezeit | Sandstein, gegossene Bronze; Mäander-Bordüre | `#1a140c` | `#33261a` | `#cd7f32` | `#f2b66d` | Serif mit Versalien |
| Mittelalter | Pergament auf Eichenholz, Eisenbeschläge; Wappenformen | `#16130f` | `#2e2a24` | `#9aa3ad` | `#e8c872` | Buchschrift-Serif |
| Schwarzpulver | dunkles Holz, Messing, Seekarten | `#141210` | `#2b241b` | `#b08d57` | `#e6c27a` | klassizistische Serif |
| Industrialisierung | genietetes Stahlblech, Ruß, Messinganzeigen | `#121212` | `#262626` | `#b87333` | `#e0a060` | Grotesk, schmal |
| Moderne | Graphit, Oliv, klare Kanten; Schablonenschrift | `#101310` | `#1f2620` | `#8fbf6a` | `#cfe8b0` | Grotesk, fett |
| Zukunft | Glas, Hologramm, Leuchtkanten | `#070d16` | `#0f1c2b` | `#2ad4ff` | `#9ff0ff` | geometrische Sans |

Im Theme hinterlegt sind außerdem der Rahmenstil (`frame`) und der Eckenradius (`radius`).
Alle Karten, Popups und Knöpfe sind ein `Panel` (`src/ui/Panel.ts`), das den Rahmen danach
zeichnet:

| Zeitalter | `frame` | Rahmen | `radius` |
|---|---|---|---|
| Steinzeit | `notched` | eingeritzte Kerben nahe den Ecken | 0 |
| Bronzezeit | `double` | zweite, feine Linie innen | 6 |
| Mittelalter | `riveted` | Eisenwinkel mit Niete an jeder Ecke | 0 |
| Schwarzpulver | `double` | Messinglinie innen, Marineblau | 2 |
| Industrialisierung | `riveted` | Kupferwinkel mit Nieten auf Ruß | 0 |
| Moderne | `double` | feine Olivlinie innen, harte Ecken | 0 |
| Zukunft | `bevel` | abgeschrägte Ecken, zweite Leuchtkante innen | 0 |

Kleine Elemente (unter 70 px) bekommen eine leichtere Form des Rahmens, die Kerben fallen dort
weg. Spätere Ären ergänzen eigene Stile (Industrialisierung genietet, Zukunft abgeschrägt).
Zusammen mit `EraTheme` (Gras, Weg) bildet das ein vollständiges Ära-Theme.

**Welches Theme gilt wann:** Im Level gilt das Theme der **Ära des Levels**. In Menü, Karte,
Bastion und Forschung gilt das Theme der **erreichten Ära**, auf den Seiten der Levelauswahl
und Forschung jeweils das Theme der angezeigten Ära. Jede Szene ruft dazu am Anfang von
`create()` `useEraTheme(scene, era)` auf. Nach dem Aufstieg in eine neue Ära baut sich die
Bastion nach dem Jubel im neuen Look neu auf.

## 4. Typografie

- **Text:** immer `FONT_SANS` (Systemschrift). Lesbarkeit geht vor Stimmung.
- **Titel, Banner, Kartennamen:** die Titelschrift des Ära-Themes (`FONT_SERIF` in der
  Steinzeit). Web-Fonts nur als WOFF2-Teilmenge unter 50 KB pro Ära, offline im PWA-Cache.

Schriftgrade, nur diese sieben:

| Stufe | Größe | Schrift | Verwendung |
|---|---|---|---|
| `display` | 80 | Titel | Spielname im Hauptmenü |
| `h1` | 52 | Titel | Bildschirmtitel, Sieg/Niederlage |
| `h2` | 36 | Titel | Banner, Panel-Überschriften, große Pfeile |
| `h3` | 28 | Titel | Kartennamen, HUD-Werte |
| `body` | 22 | Sans | Knopftexte, normaler Text |
| `small` | 18 | Sans | Erklärungen, Zusatzinfos (Untergrenze für Lesetext) |
| `caption` | 15 | Sans | nur kurze Zahlen und Labels auf der Karte |

Zeilen: höchstens 2 Zeilen in Knöpfen, 3 in Karten. Längerer Text gehört nicht ins Spiel-UI.

## 5. Komponenten

### Knöpfe (`Button`)

| Größe | Höhe | Verwendung |
|---|---|---|
| L | 84 | Hauptaktionen, Kauf-Knöpfe, Pausenmenü |
| M | 64 | Navigation in der Kopfzeile, Seitenpfeile, Knöpfe in kleinen Karten (Forschung) |
| S | 56 | nur im HUD |
| Panel-Knopf | Höhe des Panels | Großer Einstieg neben einem Panel (z. B. „Forschung ›“) |

- Trefferfläche immer mindestens 84 × 84 (`MIN_TOUCH`), auch bei S.
- Zustände: normal · gedrückt (`panelRaised`) · deaktiviert (ganzer Knopf 40 % Deckkraft, Ton „deny“ beim
  Antippen) · aktiv/ausgewählt (Rahmen weiß, 5 px).
- Beschriftung: **Verb · Kosten** („Ausbauen · 320“). Gesperrt: „Ab Bronzezeit“. Voraussetzung
  fehlt: „Erst Bronzespitzen“. Erledigt: „Erforscht ✓“ / „Max. Stufe“.

### Runde Knöpfe (Fähigkeiten)

Durchmesser 58, Symbol in der Mitte, Abklingzeit als dunkler Kreissektor (62 % Schwarz) mit
Sekundenzahl. Rahmen: `accent` = bereit, `border` = nicht bereit, weiß = zielt gerade.

### Karten und Panels

- Fläche `panel` mit 96 % Deckkraft, Rahmen 3 px `accent`.
- Gesperrt: ganze Karte 55 % Deckkraft. Erledigt: Rahmen `success`.
- Aufbau von oben: Symbol → Name (`h3`) → Wert (`body`) → Erklärung (`small`) → Knopf (L).
- Verbindungen im Forschungsbaum: 6 px in `border`.

### Popups im Level

Baumenü und Turm-Panel öffnen neben dem Bauplatz, nie über ihm, und bleiben in der
sichtbaren Fläche. Tippen außerhalb schließt. Höchstens ein Popup gleichzeitig.

### Weitere Bausteine

- **Hinweis:** unten mittig, schwarz 67 %, `body`. Höchstens einer, verschwindet bei der
  nächsten passenden Aktion.
- **Banner:** Mitte oben, `h2`, für Welle, Boss, Zeitalter. Etwa 1,3 s sichtbar.
- **Schwebende Zahl:** Schaden, Coins, Ablehnungen; steigt 36 px in 0,7 s.
- **Stufen-Punkte:** unter Türmen und auf Gebäudekarten; gefüllt `coin`, leer `border`.
- **Sterne:** ★ gefüllt `coin`, leer `·` in `textMuted`.

## 6. Bildschirm-Layouts

Alle Menübildschirme folgen demselben Gerüst: **Kopfzeile** (Zurück · Titel · Coins),
**Inhalt**, **Aktionsleiste** unten.

| Bildschirm | Inhalt | Aktionsleiste |
|---|---|---|
| Hauptmenü | Spielname, Untertitel „by Lucas Nagelsmann & Leander Mihm“ | „Spielen“ bzw. „Weiterspielen“ |
| Levelauswahl | eine Seite je Ära, ‹ › neben dem Titel, Levelkarten | „Bastion ausbauen“ |
| Bastion | eine Karte je Gebäude | Zeitalter-Panel + „Forschung ›“ |
| Forschung | Baum mit 2 Reihen × 3 Spalten | aktuelle Fähigkeit der Ära |

**HUD im Level**, von links: Coins · Leben · Fähigkeiten · Wellenanzeige (füllt die Mitte) ·
Pause · Tempo · Auto · Nächste Welle. Alles im HUD, nichts schwebt über der Karte. Neue Elemente
kommen in die HUD-Leiste, nicht an die Kartenränder: Dort liegen je nach Level Wege, Bauplätze
oder die Basis.

## 7. Grafikstil

### 7.1 Perspektive und Aufbau

- **Karte:** Draufsicht. Boden flächig mit wenigen Tupfen, Wege mit dunklerer Kante. Was flach auf
  dem Boden liegt (Boden, Weg), wird von oben gezeigt; was auf der Karte steht (Bauplätze, Büsche,
  Steine, Sammelpunkt-Fahne), in derselben Schrägsicht wie Türme und Einheiten.
- **Türme, Gebäude, Einheiten:** leichte Schrägsicht von vorn (etwa 3/4), damit Silhouetten
  erkennbar sind. Einheiten schauen nach links oder rechts (gespiegelt), nicht in 8 Richtungen.
- **Licht** kommt von links oben; Schatten fallen nach rechts unten, weich, 25 % Schwarz.
- **Flach mit wenig Schattierung:** pro Objekt eine Grundfarbe, ein Schatten- und ein Lichtton.
  Keine Verläufe auf Einheiten.

### 7.2 Größen und Anker

| Objekt | Größe (Spielpixel) | Anker |
|---|---|---|
| Bauplatz | Radius 30 | Mitte |
| Turm | passt in 64 × 64, darf 16 px über den Platz nach oben ragen | Mitte des Bauplatzes |
| Gegner klein (Schwarm) | Radius 8–12 | Fußpunkt |
| Gegner normal | Radius 14–16 | Fußpunkt |
| Gegner schwer | Radius 18–24 | Fußpunkt |
| Boss | Radius 32–38, immer mit Lebensbalken und Banner | Fußpunkt |
| Soldat | Radius 9–11 | Fußpunkt |
| Basis | ca. 110 × 90 | Wegende + 40 px |

Der Radius in der Spiellogik (`EnemyType.radius`) ist auch die Grafikgröße. Treffer und Bild
passen so immer zusammen.

### 7.3 Farbrollen in der Grafik

- **Gegner:** erdige, warme Töne der jeweiligen Ära; Bosse dunkler und größer.
- **Eigene Seite:** Akzent in `team`-Blau (Fahnen, Schilde, Wimpel), sonst Materialfarben der Ära.
- **Umriss:** Einheiten haben eine 2 px dunkle Kontur (`OUTLINED`), damit sie auf jedem Boden
  lesbar sind.
- **Schadensart sichtbar am Turm:** Wucht = Stein/Gewicht, Stich = Spitze/Pfeil, Feuer =
  Flamme. Dieselben Symbole stehen im Baumenü.

### 7.4 Materialien je Zeitalter

Steinzeit: Holz, Fell, Stein · Bronzezeit: Lehm, Bronze, Leinen · Mittelalter: Stein, Eisen,
Wappen · Schwarzpulver: Holz, Messing, Pulverrauch · Industrialisierung: Stahl, Ziegel,
Dampf · Moderne: Beton, Tarnfarben, Stahl · Zukunft: Legierung, Energie, Licht.

Die Bastion (Basis im Level und Gebäudekarten) wechselt mit der Ära ihr Aussehen. Gebäude
bekommen je Ära ein eigenes Bild, so wie sie schon je Ära einen eigenen Namen haben.

### 7.5 Sprites

- **Schnittstelle:** Die Funktionen in `src/ui/draw.ts` (`drawTower`, `drawEnemy`,
  `drawSoldier`, `drawAbilityIcon`, `drawBase`, `drawBuilding`, `drawRallyFlag`) und die
  Code-Grafik für Karte, Bauplätze, Coin, Herz und Sterne sind die Austauschstelle. Ein Sprite
  ersetzt genau eine Zeichnung, mit demselben Anker und derselben Größe.
- **Auflösung:** in doppelter Spielpixel-Größe zeichnen (Turm 128 × 128 für 64 × 64), damit es
  auf hochauflösenden Displays scharf bleibt.
- **Format:** WebP mit Alpha in einem Texture-Atlas **pro Ära**. Er wird erst geladen, wenn die
  Ära erreicht ist, und im PWA-Cache gehalten. Ziel unter 1,5 MB pro Ära.
- **Benennung:** `era/kategorie/id_zustand_frame`, z. B. `bronze/enemy/chariot_walk_2`.
- **Animation:** Gegner Laufen 4–6 Bilder, Sterben 3. Türme Ruhe 1, Angriff 3–4. Soldaten
  Laufen 4, Kampf 3. 10–12 Bilder pro Sekunde.
- **Bis dahin** bleiben Code-Grafiken der Maßstab: Neue Inhalte werden zuerst als
  Code-Grafik nach diesen Regeln gebaut.

**Umsetzung (`src/ui/sprites.ts`, `src/ui/spriteFrames.ts`).** Die Bilder entstehen aus kleinen
Low-Poly-Modellen in Blender (`art/`, siehe `art/README.md`): ein gemeinsames Rig für Kamera, Licht,
Kontur und Schatten, ein Skript je Objekt. So kommt ein Atlas ins Spiel:

1. `public/sprites/<era>.webp` und `public/sprites/<era>.json` (Phaser JSON-Hash) ablegen,
   Bildnamen nach dem Schema oben. `art/common/pack_atlas.py` erzeugt beides aus den gerenderten
   Bildern.
2. Die Ära in `public/sprites/index.json` unter `eras` eintragen (macht der Packer mit).

Die Bilder sind beschnitten; jeder Frame trägt seinen Ankerpunkt als `pivot` (Anteil an der
unbeschnittenen Bildgröße). Mit `pivot` setzt das Spiel den Frame genau auf den Anker aus der
Tabelle, ohne `pivot` gelten die Ursprünge aus der Tabelle (Mitte bzw. Unterkante).

Geladen werden alle Atlanten bis zur erreichten Ära beim Start, die nächste beim Aufstieg.
Der Service Worker cached sie erst beim ersten Laden. Wo ein Bild fehlt, zeichnet das Spiel
die Code-Grafik. Man kann also Bild für Bild austauschen.

| Kategorie | `id` | Zustände | Anker |
|---|---|---|---|
| `tower` | Turm-ID, z. B. `slingshot` | `idle` | Mitte des Bauplatzes |
| `enemy` | Gegner-ID | `walk`, `idle` (betäubt) | Unterkante = Fußpunkt (y + Radius) |
| `soldier` | ID des Truppenturms, z. B. `camp` | `idle`, `walk`, `fight` | Unterkante = y + 10 |
| `base` | `bastion` | `idle` | Mitte |
| `building` | Gebäude-ID | `idle` | Mitte |
| `ability` | Fähigkeits-ID | `idle` | Mitte |
| `map` | `ground`, `laneH`, `laneV`, `cornerNE/NW/SE/SW`, `slot`, `decoSmall`, `decoLarge` | `idle` | siehe unten |
| `icon` | `coin`, `heart`, `star`, `starEmpty`, `blunt`, `pierce`, `fire`, `troops`, `rally` | `idle` | Mitte; `rally` Fußpunkt |

- Ein Bild wird in der Ära seines Inhalts gesucht und dann rückwärts in früheren Ären. Eine
  spätere Ära kann so ältere Inhalte neu einkleiden (`medieval/tower/slingshot_idle_0`).
- Gebäude sind die Ausnahme: Ihr Bild gilt nur in seiner eigenen Ära, sonst zeichnet das Spiel die
  Code-Grafik der Ära (sie wechselt mit jedem Zeitalter).
- Fehlt ein Zustand, gilt `idle`. Einheiten werden nach rechts schauend gezeichnet und beim
  Laufen nach links gespiegelt.
- Noch nicht angebunden: Angriffsbilder der Türme und Sterbebilder (die Spiellogik meldet beides
  noch nicht als Zustand).
- **Symbole** (`icon`) tragen Signalfarben und sehen in jeder Ära gleich aus. Sie liegen nur im
  Atlas der Steinzeit, der immer geladen ist (`findIcon`). Gebaut in Anzeigegröße: Coin 26 px
  (bei `h3`, andere Schriftgrößen skalieren), Herz 30, Sterne 32, Schadensarten 22.

**Karte (`map`).** Boden und Weg werden von oben gerendert (gleiche Sonne, Schatten nach rechts
unten), Bauplätze und Deko in der Schrägsicht. `src/ui/mapLayout.ts` legt fest, wohin welches Teil
kommt; `GameScene` zeichnet es.

- `ground`: eine Kachel 256 × 256, deckend und nahtlos, wird ab Weltpunkt (0, 0) wiederholt. Ihr
  Mittelwert trifft `EraTheme.grass`, damit der Kontrast zu den Einheiten bleibt.
- Weg: alle Wege laufen waagrecht und senkrecht. Das Band ist 72 px breit: Rand 6 · Kante 6 ·
  Lauffläche 48 · Kante 6 · Rand 6 (Lauffläche ≈ `path`, Kante ≈ `pathEdge`, der Rand liegt mit
  Alpha auf dem Boden). `laneH` (64 × 72) und `laneV` (72 × 64) wiederholen sich alle 64 px ab
  Weltpunkt 0 und laufen von Wegpunkt zu Wegpunkt. An jeder Kurve liegt darüber eine Ecke 72 × 72,
  benannt nach ihren offenen Seiten (`cornerSW`: Weg kommt von Westen, geht nach Süden). Ein
  schräges Wegstück lässt das Spiel für den ganzen Weg auf die Code-Grafik zurückfallen.
- `slot`: Sockel je Ära, höchstens 64 px breit, Anker = Mitte des Bauplatzes. Der Turm steht darauf.
  Maus darüber hebt ihn leicht an (Skalierung 1,08), der weiße Auswahlring kommt aus dem Code.
- `decoSmall` (Grasbüschel, Blumen, Kiesel, ≤ 20 px) und `decoLarge` (Busch, Fels, Ära-Requisite,
  ≤ 44 px): mehrere Varianten als Bilder eines Objekts, Fußpunkt als Anker. Fest gestreut je Level,
  kleine mindestens 44 px vom Weg und 40 px von Bauplätzen, große 80 und 64 px. Ruhiger und
  blasser als Einheiten, ohne Signalfarben.
- Kartenteile kommen nur aus dem Atlas der eigenen Ära, nie aus einer früheren: Ihre Farben
  gehören zum `EraTheme` ihrer Ära. Ären ohne eigene Kartenteile (Moderne, Zukunft) zeichnen die
  Code-Grafik in ihren eigenen Farben.
- Fehlt ein Teil im Atlas, zeichnet das Spiel dafür die Code-Grafik (Boden mit Tupfen, Weg als
  Linie, Bauplatz als Ring). Kommt ein Atlas erst während des Levels an, wird die Karte neu gezeichnet.

## 8. Effekte, Bewegung und Ton

| Ereignis | Bild | Ton |
|---|---|---|
| Bauen / Ausbauen / Verkaufen | Partikel in Material- bzw. `coin`-Farbe | build / upgrade / sell |
| Schuss / Treffer | Projektil je Schadensart, Schadenszahl | je Turm, hit |
| Gegner besiegt | Partikel in Gegnerfarbe, Coin-Zahl | kill |
| Basis getroffen | rote Partikel, Herz zuckt | baseHit |
| Fähigkeit | Ring im Wirkradius, Partikel, kurzes Wackeln | je Fähigkeit |
| Nicht erlaubt | schwebender Text in `danger` | deny |

- Partikel: höchstens 300 gleichzeitig, Lebensdauer 0,3–0,9 s.
- Bildschirm-Wackeln nur bei Fähigkeiten, Boss-Auftritt und Basis-Treffer, Stärke höchstens
  0,004, Dauer höchstens 200 ms. Eine spätere Option „Weniger Bewegung“ schaltet es ab.
- UI-Bewegung: Drücken 100 ms, Popups 150–250 ms, Banner etwa 1,3 s. Nichts blockiert die Eingabe.
- Gleiche Töne haben einen Mindestabstand (`MIN_GAP`), damit große Wellen nicht dröhnen.

## 9. Texte und Tonfall

- Deutsch, Du-Form, kurz und direkt: „Tippe auf den Weg, um den Sammelpunkt zu setzen“.
- Trenner ist der Mittelpunkt mit Leerzeichen: „Schaden 12 · Reichweite 170“.
- Prozent mit Leerzeichen: „+15 %“. Sekunden als „35 s“. Keine Tausenderpunkte unter 10 000.
- Pfeile für Navigation: „‹ Karte“, „Forschung ›“, „Erste Welle ▶“.
- Keine Ausrufezeichen in der Bedienung; Banner dürfen eines haben („Gewonnen!“).
- Spielbegriffe einheitlich: Turm, Kaserne, Bauplatz, Welle, Basis (im Level),
  Bastion (Meta-Ebene), Zeitalter, Fähigkeit, Forschung, Coins.

## 10. Barrierefreiheit

- Trefferflächen mindestens 84 Spielpixel (etwa 44 CSS-Pixel auf dem Phone).
- Schadensarten unterscheiden sich durch Symbol und Form, nicht nur durch Farbe.
- Resistenz und Schwäche zeigen eine Zahl, die Farbe ist nur Zusatz.
- Alles ist ohne Hover bedienbar; Hover (Reichweiten-Vorschau) ist reine Hilfe am PC.
- Ton ist abschaltbar, nichts Wichtiges ist nur hörbar.

## 11. Ist-Stand und Abweichungen

Stand: Meilenstein M6. Diese Punkte gleichen Code und Dokument an.

| Thema | Heute | Ziel |
|---|---|---|
| UI-Theme | alle Ären | Theme je Ära (3.3) |
| Sprites ab Schwarzpulver | nur Karte, Bauplätze und Fähigkeits-Symbol; Türme, Gegner, Soldaten, Gebäude sind Code-Grafik | Sprites je Ära |
| Vorschau in der Levelauswahl | Code-Grafik (Fläche und Linie) | darf so bleiben, sie ist nur ein Schema |
| Gebäudebilder | alle Ären (2D); die 3D-Bastion nutzt ab Mittelalter dessen Modell | Bild je Ära |
| Karten | eigenes `EraTheme` je Ära; Kartenteile als Sprites bis Industrialisierung, Moderne und Zukunft als Code-Grafik | Kartenteile je Ära |
| Titelschrift | Systemschriften je Ära (Georgia, Palatino, Constantia) | eigene WOFF2-Schrift je Ära |

**Erledigt (Schritt 1):** Tokens, Schriftstufen und Knopfgrößen in `theme.ts`; alle Szenen nutzen
sie, Szenen enthalten keine Hex-Werte und keine eigenen Schriftgrößen mehr. Zeichnungen der
Basis, Gebäude, Geschosse und Statussymbole liegen in `draw.ts`. Sichtbar geändert haben sich
nur die angeglichenen Schriftgrößen (z. B. Lesetext 16–17 → 18, Ergebnistitel 64/44 → 52) und
die etwas breiteren Karten im Baumenü.

**Erledigt (Schritt 2):** UI-Themes für Bronzezeit und Mittelalter mit Rahmenstil und
Titelschrift, Theme-Wahl nach 3.3. Die Titelschriften sind vorerst Systemschriften. Wo eine
fehlt, fällt sie auf Georgia zurück.

**Erledigt (Schritt 3):** `drawBuilding(g, id, era, x, y)` zeichnet die vier Bastionsgebäude je Ära.
Steinzeit: Holzpfähle, Fellzelte, Strohdach. Bronzezeit: Lehmziegel, Gießofen, Leinenmarkise mit
Amphoren. Mittelalter: Steinmauer mit Tor, Fachwerk-Schmiede, Turm mit Kegeldach, Handelshaus.

**Erledigt (Schritt 4, Grundlage):** Sprite-Pipeline nach 7.5. Sie wurde mit einem Test-Atlas im
Browser geprüft. Es fehlen die eigentlichen Bilder je Ära sowie die Zustände Angriff und
Sterben.

**Erledigt (Schritt 5): Sprites für Steinzeit bis Mittelalter.** Alle 10 Türme, 14 Gegner (mit den
drei Bossen), die 3 Soldatentypen, die 4 Bastionsgebäude je Ära und die 3 Fähigkeits-Symbole sind
Low-Poly-Modelle (`art/`), gerendert im Stil der Low-Poly-Basis: 3/4-Ansicht, Licht von links oben,
2 px Kontur, weicher Schatten, eigene Seite in `team`-Blau. Gegner laufen mit 6 Bildern (Fahrzeuge 4)
und haben ein Bild für „betäubt“, Soldaten Ruhe 1, Laufen 4, Kampf 3. Die Atlanten sind 140–200 KB
groß. Einheiten füllen ihren Trefferkreis (Menschen etwa 2,4–2,8 × Radius hoch). Lebensbalken über
Sprite-Gegnern zeichnet `drawEnemyHealth`. Noch Code-Grafik: Geschosse (4–8 px, lesbar genug) und
alles ab Schwarzpulver.

**Abweichung (Basis):** Die Basis im Level ist kein Sprite, sondern ein 3D-Modell, das live
gerendert wird (`src/ui/bastion3d.ts`, Modelle aus `art/bastion/`, je Ära eine GLB in
`public/models/`). Dafür wehen Fahnen, Feuer flackern und rauchen, die Basis blinkt und wackelt
bei Treffern, raucht unter 60 % und brennt unter 30 % Leben. Sie ist mit ca. 150 × 130 Spielpixeln
größer als 7.2 vorsieht, ihr Tor sitzt am Wegende. Licht, Schatten und `team`-Blau folgen 7.1 und 7.3.
Bis three.js und das Modell geladen sind (oder ohne WebGL) zeichnet das Spiel weiter `drawBase`.

**Erledigt (Schritt 6): Karte und UI-Symbole.** Boden, Weg mit Kurven, Bauplatz-Sockel und Deko je
Ära (Steinzeit bis Industrialisierung), dazu Coin, Herz, Sterne, Symbole der Schadensarten im
Baumenü, die Sammelpunkt-Fahne und die Fähigkeits-Symbole Pulverfass und Schrapnell. Alles aus
demselben Rig wie Schritt 5. Die Fahne ist jetzt `team`-Blau wie in 3.2 (vorher die Farbe der
Truppe). Noch Code-Grafik: Stufen-Punkte, Status-Symbole über Gegnern, Bossbalken, Reichweiten
und die Knöpfe mit Text. Die Atlanten wachsen dadurch auf 190–245 KB (Steinzeit bis Mittelalter)
und 50 KB (Schwarzpulver, Industrialisierung, bisher nur Karte und Fähigkeit), alle 2048 px breit.
