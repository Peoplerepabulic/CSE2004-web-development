# First planting and weather discovery — 2026-12-13

This revision makes existing interactions easier to discover. It adds no plant
types, rendering dependencies, network providers or garden schema fields.

## Interaction

- New visitors see one small, dismissible line near the dock: choose a seed,
  plant it, then water the new plant. Successful care completes the guide;
  the completion message leaves after 4.5 seconds. Rain alone does not complete it.
- Existing or unreadable garden storage suppresses automatic guidance. Anyone
  can reopen **Planting tips** from the header or compact **Garden options** menu.
- Dismissal/completion writes only `a-small-patch:first-plant-guide:v1`.
  A blocked preference store never prevents gardening. Incomplete guide progress
  is not persisted and no garden layout is reset by the guide.
- The seed tray filters **All (12)**, **Trees (3)**, **Flowers (4)** and
  **Foliage (5)** using existing catalog kinds. Counts remain in accessible names
  on narrow screens. Filtering is local UI state; selecting, maximum capacity,
  continuous planting, keyboard focus and Escape behavior are retained.
- A header shortcut opens the existing Atmosphere panel directly, including on
  phones. It does not opt into real weather or send a request by itself. Manual,
  connecting, current-city and unavailable states are distinguished; full status
  remains accessible even when a long city name truncates visually.
- Closing Atmosphere restores focus to the button that opened it. Existing
  source attribution, privacy text, city search, retry and manual fallback remain.
- The guide and weather shortcut disappear with all editing chrome in Postcard.
  Pointer/touch instructions use CSS input capability rather than device sniffing.
- Intermediate-width headers use the compact options menu to keep controls away
  from the brand. Floating panels retain safe bounds and internal scrolling.

## Compatibility

The garden remains on storage key `a-small-patch:zen-garden:v1`, envelope version
4. The Zustand store, placement IDs, catalog, migration code, import/export,
Undo/Redo transactions, growth and rendering are unchanged. The guide observes
successful store events without issuing garden mutations. Undo or removing the
tracked seed returns guidance to choosing/placing a seed; Redo and import do not
pretend to be fresh planting events. The no-WebGL path uses Find an open spot
and Water all, with no 3D dependency in the guide itself.

## Validation

- Production TypeScript/Vite build passed.
- `node --import tsx --test tests/*.test.ts`: **241 passed, 0 failed**, including
  11 new guide cases plus existing persistence, weather, history and geometry tests.
- Browser: 1440×900 desktop; 1024×768 intermediate header; 390×844 and 320×640
  narrow layouts. Checked filtered seed counts, readable buttons and panel/dock
  spacing. The intermediate header collision found during QA was corrected and
  verified in the production preview.
- Completed choose → Find an open spot → Water this plant; saw Sprout at 22%,
  guide completion, Undo/Redo and reload with the guide absent and save retained.
- Reopened and dismissed tips; checked filters with all 12 varieties and
  individual 3/4/5 groups. Categories reset to All on reload without affecting saves.
- Opened Atmosphere directly on mobile, confirmed Manual stayed selected until
  explicit opt-in, then received a real St. Louis Open-Meteo response with city,
  temperature, condition, time and source. Checked focus returned to the shortcut.
- A temporary local failure harness disabled WebGL and rejected the weather
  request. Confirmed the unavailable/manual-scene shortcut and completed seed
  planting plus Water all without a renderer. Removed the harness before build.
- Confirmed guide/shortcut hidden in Postcard, and no warnings/errors in the
  final production preview console.

Viewport emulation is not a physical mobile performance or touch benchmark.
Existing source-level reduced-motion handling is retained; no new looping
animation was introduced. Existing full weather-controller tests cover timeout,
staleness and request races; the browser failure harness covers one failed request.

## Files

- `src/App.tsx`: guide wiring, visible weather entry and input-aware hints.
- `src/data/firstPlantGuide.ts`, `src/hooks/useFirstPlantGuide.ts`: independent
  guide preference and successful-action observation.
- `src/components/ui/FirstPlantGuide.tsx`, `InputHint.tsx`: compact guidance/copy.
- `src/components/ui/ToolDock.tsx`, `src/seed-categories.css`: category filters.
- `src/components/ui/EnvironmentHUD.tsx`, `WeatherShortcut.tsx`,
  `src/weather-shortcut.css`: shared weather disclosure and responsive shortcut.
- `src/components/ui/GardenMore.tsx`, `PlacementBar.tsx`, `src/discovery.css`:
  menu behavior, fallback wording and safe layout.
- `tests/firstPlantGuide.test.ts`, `README.md`, this document: coverage and handoff.
