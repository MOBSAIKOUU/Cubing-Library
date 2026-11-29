# Navigation readability refactor

**Goal:** Separate navigation responsibilities, remove verified unused CSS, and use a project-wide HTML title.

**Design:** Keep the existing React/Vite stack, URLs, catalog order, visible content, and responsive layout. Work in the current checkout to include the user's existing formatting edits. Extract catalog data, puzzle-type and Non-WCA pages, WCA breadcrumbs, and WCA content views into focused files. Keep App responsible for application layout and route registration. Use explicit rendering branches rather than nested ternaries. Prefer these focused modules over either retaining the combined file or adding a general component framework.

**Validation:** Run the current build and smoke test before editing. Extend navigation coverage across all events and areas, breadcrumbs, invalid routes, and keyboard access. Capture computed styles across routes at desktop and mobile widths before cleanup, audit selector usage against source and rendered pages, and compare afterward. Retain accessibility and responsive rules even when they require interaction to match. Set the title to `Cubing Library | Speedcubing Algorithms`.

- [ ] Establish browser baseline and selector usage; extend behavioral regression coverage.
- [ ] Extract navigation modules and update App imports without changing routes or content.
- [ ] Remove confirmed unused rules, format retained styles, and update title and README.
- [ ] Run production build, browser checks, style comparison, and independent code review.

No dependency changes, deployment, or commits are needed for this refactor.
