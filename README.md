# Cubing Library

A static React website for browsing puzzle types, WCA events, and their areas. The app uses no database, authentication, or sample algorithms.

## Development

Use Node 22.12 or newer. Run npm.cmd ci, then npm.cmd run dev.

## Checks

Run npm.cmd run check for a production build. With the development server running, run npm.cmd run test:browser. The browser test uses installed Microsoft Edge; set BROWSER_CHANNEL=chrome to use Chrome instead.

## Active files

- src/app/App.jsx: home page, header, and routes.
- src/features/navigation/EventBrowser.jsx: resolves WCA route parameters and selects the appropriate view.
- src/features/navigation/events.js: ordered event catalog and area URL slugs.
- src/features/navigation/PuzzleTypes.jsx and NonWcaHome.jsx: puzzle-type and Non-WCA pages.
- src/features/navigation/EventList.jsx, EventAreas.jsx, and AlgorithmArea.jsx: event cards, area cards, and algorithm-area content.
- src/features/navigation/EventBreadcrumbs.jsx: WCA breadcrumb navigation.
- src/styles/index.css: base typography, keyboard accessibility, application layout, catalog styles, and mobile layout.
- src/main.jsx: React entry point.
- tests/e2e/smoke.js: all event and area routes, breadcrumbs, invalid URLs, keyboard access, mobile layout, and site title.

## Style maintenance

The stylesheet contains rules used by the current public catalog. Before removing a rule, check JSX references, generated class names, and rendered routes. Check hover and keyboard states separately: a selector that does not match an idle page can still be essential. Keep Tailwind's base import and theme configuration, which supply shared defaults.

## Deployment

Run npm.cmd run build to generate dist/. Vercel settings and SPA routing are in vercel.json. No environment variables are required.
