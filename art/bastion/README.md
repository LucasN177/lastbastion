# Bastion – 3D-Modell

`bastion.py` baut die Bastion (Basis im Level) für jedes Zeitalter in Blender, backt die Texturen
und exportiert je Ära eine GLB. Das Spiel rendert sie live mit three.js (`src/ui/bastion3d.ts`).

| Zeitalter | Inhalt |
|---|---|
| Steinzeit | Palisade aus gespitzten Stämmen, Tor mit Mammut-Stoßzähnen und Schädel, zwei Rundhütten mit Strohdach, Wachturm mit Leiter und blauem Wimpel, Feuerstelle, Speere, Fellgestell |
| Bronzezeit | Lehmziegel-Anlage mit Stufenzinnen, Torbau mit blau glasierten Ziegeln und Bronze-Rosetten, Balkenköpfe, Stufentempel mit Treppe und Feuerschalen, Palme, Sonnensegel mit Tonkrügen, blaue Wimpel |
| Mittelalter | Burg mit Ringmauer, runden Ecktürmen (Schieferkegel), Torhaus mit Fallgitter, Fackeln und blauen Bannern, Bergfried mit Ecktürmchen und Fahne, Halle mit Ziegeldach und Fachwerk, Fässer |

## Im Spiel

- Das Tor zeigt dem ankommenden Weg entgegen und sitzt am Wegende; ein Vorplatz in der Wegfarbe läuft ins Gras aus.
- Licht von links oben, weicher Schatten nach rechts unten (DESIGN.md 7.1), eigene Fahnen in `team`-Blau (7.3).
- Fahnen wehen, Feuer flackern und werfen Licht, Rauch und Funken steigen auf.
- Treffer: rotes Aufblitzen, Wackeln, Staub. Unter 60 % Leben raucht die Bastion, unter 30 % brennt sie.
- Bis three.js und die GLB geladen sind (oder ohne WebGL) zeichnet das Spiel `drawBase`.

## Neu erzeugen

Blender 5.2, aus dem Repo-Wurzelverzeichnis:

```sh
blender -b --factory-startup --python-exit-code 1 --python art/bastion/bastion.py -- style=realistic
```

`style` = `realistic` | `lowpoly` | `toon` bestimmt Geometrie-Detail und Texturen; `STYLE` in
`src/ui/bastion3d.ts` muss dazu passen (Schattierung im Spiel). Ein Lauf dauert etwa 10 s und schreibt:

- `public/models/bastion-<era>.glb`: Modell der Ära (0,3–1 MB), wird erst im Level geladen und dann gecacht
- `art/bastion/textures/*.jpg`: prozedurale Texturen (Ziegel, Holz, Stroh, Schiefer, …), in Bilder gebacken
- `art/bastion/bastion.blend`: das Modell, eine Collection pro Zeitalter

Namen, die das Spiel animiert: `flag*`, `pennant*`, `hide*` (Stoff, `uv.x` = Abstand zur Stange),
`fire*`/`flame*` (Flackern, Licht, Rauch). Spätere Zeitalter nutzen das Mittelalter-Modell, bis sie ein
eigenes bekommen: neue Funktion in `bastion.py`, Ära in `ERAS` und `MODEL_ERAS` eintragen.
