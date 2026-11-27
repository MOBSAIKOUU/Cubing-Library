# Cubing Library

A static React website for browsing puzzle types, WCA events, and their areas. The running app uses no database, authentication, or sample algorithms. Disconnected backend and feature files remain pending deletion approval.

## Development

Use Node 22.12 or newer. Run npm.cmd ci, then npm.cmd run dev.

## Checks

Run npm.cmd run check for a production build. With the development server running, run npm.cmd run test:browser. The browser test uses installed Microsoft Edge; set BROWSER_CHANNEL=chrome to use Chrome instead.

## Active files

- src/app/App.jsx: home page, header, and routes.
- src/features/navigation/EventBrowser.jsx: puzzle types, event cards, area cards, and breadcrumbs.
- src/styles/index.css: styling and responsive layout.
- src/main.jsx: React entry point.
- tests/e2e/smoke.js: navigation and layout checks.

## Deployment

Run npm.cmd run build to generate dist/. Vercel settings and SPA routing are in vercel.json. No environment variables are required. The legacy firebase.json is not used to build or host the static app.
