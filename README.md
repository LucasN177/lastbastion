# Last Bastion

## Die Geschichte – Rise of Empires

Die Welt steht vor einer neuen Ära des Krieges. Seit Jahrhunderten kämpfen verschiedene Völker um Macht, Rohstoffe und die Vorherrschaft über die Welt. Nun liegt es an dir, eine kleine, unbedeutende Siedlung in ein mächtiges Imperium zu verwandeln.

Zu Beginn besitzt du nur eine einfache Basis, wenige Soldaten und begrenzte Möglichkeiten. Doch mit jeder gewonnenen Schlacht verdienst du wertvolle Münzen, die du in den Ausbau deiner Basis, die Ausbildung neuer Truppen und die Modernisierung deiner Verteidigungsanlagen investieren kannst.

Durch Forschung entwickelst du neue Technologien, entdeckst stärkere Waffen und schaltest immer mächtigere Einheiten frei. Mit jeder neuen Entwicklungsstufe wächst dein Einfluss und deine Armee wird stärker.

Doch die Welt bleibt nicht stehen: Neue Gegner tauchen auf, feindliche Armeen werden immer gefährlicher und deine Verteidigung wird auf eine harte Probe gestellt.

Steige durch verschiedene Zeitalter auf – von der Steinzeit über das Mittelalter bis hin zur modernen und futuristischen Ära. Jedes Zeitalter bringt neue Gebäude, Truppen, Verteidigungsanlagen und Forschungsmöglichkeiten mit sich.

Dein Ziel ist es, jede Herausforderung zu meistern, dein Imperium weiterzuentwickeln und zur mächtigsten Streitmacht aller Zeiten aufzusteigen.

Baue. Erforsche. Kämpfe. Entwickle dich weiter.

Die Geschichte deines Imperiums beginnt jetzt.

**Spielen:** https://lucasn177.github.io/lastbastion/

## Entwicklung

Voraussetzung: Node.js 22 oder neuer.

```bash
npm install
npm run dev        # Dev-Server auf http://localhost:5173
npm test           # Unit-Tests (Vitest)
npm run lint       # ESLint
npm run build      # Produktions-Build nach dist/
```

## Deployment

Jeder Push auf `main` baut das Spiel und veröffentlicht es über GitHub Actions auf GitHub Pages
(`.github/workflows/deploy.yml`). Pull Requests und andere Branches laufen durch die CI
(`.github/workflows/ci.yml`).

Einmalig im Repository einstellen: **Settings → Pages → Source: GitHub Actions**.

## Plan

Siehe [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md).
