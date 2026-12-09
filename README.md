# Last Bastion

Ein Tower-Defense-Browserspiel: Verteidige deine Basis Level für Level gegen neue Wellen und
modernisiere sie mit verdienten Coins – von der Steinzeit bis in die Zukunft.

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
