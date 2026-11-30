# Navigation readability refactor

**Goal:** Separate navigation responsibilities, remove verified unused CSS, and use a project-wide HTML title.

**Design:** Keep the existing React/Vite stack, URLs, catalog order, visible content, and responsive layout. Work in the current checkout to include the user's existing formatting edits. Extract catalog data, puzzle-type and Non-WCA pages, WCA breadcrumbs, and WCA content views into focused files. Keep App responsible for application layout and route registration. Use explicit rendering branches rather than nested ternaries. Prefer these focused modules over either retaining the combined file or adding a general component framework.

**Validation:** Run the current build and smoke test before editing. Extend navigation coverage across all events and areas, breadcrumbs, invalid routes, and keyboard access. Capture computed styles across routes at desktop and mobile widths before cleanup, audit selector usage against source and rendered pages, and compare afterward. Retain accessibility and responsive rules even when they require interaction to match. Set the title to `Cubing Library | Speedcubing Algorithms`.

- [x] Establish browser baseline and selector usage; extend behavioral regression coverage.
- [x] Extract navigation modules and update App imports without changing routes or content.
- [x] Remove confirmed unused rules, format retained styles, and update title and README.
- [x] Run production build, browser checks, style comparison, and independent code review.

No dependency changes, deployment, or commits are needed for this refactor.

## CSS audit

Source inspection and a rendered-selector audit covered all event/area pages, puzzle-type selection, Non-WCA, and invalid routes at 390, 600, 800, and 1440 pixels. Removed unreferenced form/button, account/header-action, case-card, player, notice/status, toolbar, and obsolete layout rules, including the unused singular `.breadcrumb` selector. Retained the used plural `.breadcrumbs` styles, base defaults, hover/focus states, skip link, and mobile navigation/card layout. Tailwind's generated base styles remain intact.

The extended smoke test passed against the original app up to the new title assertion, which failed on the old 3×3-specific title as expected. After implementation, the production build and full browser smoke test passed. Production CSS output decreased from 9.58 kB to 6.30 kB.

The final audit found identical computed styles across 264 route/viewport combinations (66 routes at four widths), normalizing only text whitespace introduced by HTML formatting. The temporary audit script and baseline were removed after the comparison. An independent reviewer found no actionable issues and independently reran the browser smoke test successfully.
