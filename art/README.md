# Sprites – Low-Poly-Modelle

Türme, Gegner, Soldaten, Bastionsgebäude, Fähigkeits-Symbole, die Karte (Boden, Weg, Bauplätze, Deko) und die
UI-Symbole (Coin, Herz, Sterne, Schadensarten) sind kleine Low-Poly-Modelle in
Blender. Sie werden zu Sprite-Bildern gerendert und je Zeitalter in einen WebP-Atlas gepackt
(DESIGN.md 7.5). Die Basis im Level bleibt ein Live-3D-Modell (`art/bastion/`).

| Ordner | Inhalt |
|---|---|
| `common/lowpoly.py` | gemeinsames Rig: Kamera, Licht, Palette, Kontur, Schatten, `render()`, `contact_sheet()` |
| `common/pack_atlas.py` | packt die Bilder in `public/sprites/<ära>.webp` + `.json` und trägt die Ären in `index.json` ein |
| `common/map_preview.py` | setzt je Ära ein echtes Level aus den Karten-Bildern zusammen, in Spielgröße (`preview/map/<ära>.png`) |
| `tower/`, `enemy/`, `soldier/`, `building/`, `ability/` | ein Skript je Objekt, Name = ID aus `src/config` |
| `map/` | `ground.py`, `lane.py`, `slot.py`, `deco.py`: je ein Skript für alle Ären (`-- era=<id>` für eine) |
| `icon/` | UI-Symbole, nur in der Steinzeit gerendert (gleich in allen Ären) |
| `preview/<kategorie>.jpg` | Übersicht je Kategorie: alle Bilder aller Objekte in Sprite-Größe |
| `preview/<kategorie>/<id>.png` | Kontaktbogen je Objekt: alle Bilder in 2× und in Spielgröße auf Gras und Weg (nicht im Repo, entsteht beim Rendern) |
| `sprites/` | gerenderte Einzelbilder (nicht im Repo, entstehen beim Rendern) |

## Regeln des Rigs

- 1 Blender-Einheit = 16 Spielpixel = 32 Sprite-Pixel. Gerendert wird in doppelter Größe.
- Ankerpunkt ist der Weltursprung, Boden ist z = 0: Mitte des Bauplatzes (Turm), Fußpunkt (Gegner,
  Soldat), Mitte (Gebäude, Symbol). Der Packer schreibt ihn als `pivot` in den Atlas, das Spiel
  setzt die Bilder damit genau wie die Code-Grafik.
- Orthografische 3/4-Ansicht von vorn (45°), Licht von links oben, weicher Schatten nach rechts
  unten (25 % Schwarz), flache Flächen mit einer Farbe je Material, 2 px dunkle Kontur.
- Boden und Weg: `render_tile()` von oben, ohne Kontur, nahtlos über `periodic()` (Teile und Schatten
  über der Kachelkante kommen auf der Gegenseite wieder herein). `tile_sheet()` zeigt die Kachel
  wiederholt, um Nähte zu finden. Der Packer schneidet Kacheln nicht zu.
- UI-Symbole: `elevation=ICON_ELEVATION` (20°), gebaut in der Kameraebene (`screen_axes()`), ohne Schatten.
- Einheiten schauen nach rechts (+X); das Spiel spiegelt sie beim Laufen nach links.
- Eigene Seite mit `team`-Blau, Gegner nie blau (DESIGN.md 7.3).
- Einheiten füllen ihren Trefferkreis: Menschen etwa 2,4–2,8 × Radius hoch.

## Neu erzeugen

Blender 5.2 (CPU, ein Bild dauert etwa 0,3 s) und Pillow, aus dem Repo-Wurzelverzeichnis:

```sh
for f in art/{tower,enemy,soldier,building,ability,map,icon}/*.py; do
  blender -b --factory-startup --python-exit-code 1 --python "$f" || break
done
uv run --with pillow python art/common/pack_atlas.py
uv run --with pillow python art/common/overview.py .   # Übersichten in art/preview/
uv run --with pillow python art/common/map_preview.py   # Level je Ära in art/preview/map/
```

Ein einzelnes Objekt: nur sein Skript laufen lassen, dann packen. Der Packer bricht ab, wenn ein
Atlas 1,5 MB überschreitet. Jedes Skript gibt eine JSON-Zeile mit der Größe in Spielpixeln aus;
`clipped: true` heißt, etwas stößt an den Bildrand.

## Neues Objekt

Skript `art/<kategorie>/<id>.py` nach dem Muster der vorhandenen: `lp.setup()`, Teile mit `part()`
und den bmesh-Helfern bauen, `lp.render(ära, kategorie, id, {"zustand": bilder}, pose, ...)`,
dann `lp.contact_sheet(...)`. Zustände und Bildzahlen nach DESIGN.md 7.5. Vor dem Packen den
Kontaktbogen in Spielgröße ansehen: in 1 s auf 30 px erkennbar, Silhouette vor Detail.
