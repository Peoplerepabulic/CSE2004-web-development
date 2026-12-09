# A Small Patch — ZenGarden

A quiet, standalone 3D garden for planting, arrangement, and gentle plant care. **Real weather from Open-Meteo** shapes its light, moving clouds, and rain. Visitors can keep their own atmosphere or follow a chosen city, with optional rain audio, a plant almanac, and local PNG postcards.

## Current scope

- One Three.js island with a greenhouse, flowerbeds, nursery, and entrance; six decorative plant forms and up to 24 placed instances.
- Manual Daylight, Sunset, Night, Clear skies, and Gentle rain, plus an optional Real weather mode. St. Louis is the initial city; a city search can change it without requesting GPS.
- Real weather shows the provider condition, Celsius temperature, cloud cover, and location-local sample time. Daylight and sunset determine lighting; cloud cover softens it without inventing rain. Unsupported snow/fog/hail are labelled honestly. Failed or expired requests restore the retained manual atmosphere.
- A searchable almanac with all six varieties available, form filters, live garden/stage counts, and Plant this variety. It uses illustrated forms and explicitly simulated growth times.
- Postcard mode hides editing UI while retaining camera orbit/zoom; Save PNG captures the rendered garden locally, with a readiness/error state and a repeat-download link.
- A floating Observe, Seeds, Water, Plants, Undo, and Redo dock. Seeds enables continuous canvas planting; Water lets visitors click a plant to water it.
- A translucent placement preview, spatial validation, selection/camera transitions, and a nonmodal details drawer.
- A keyboard-accessible Water this plant button, labelled growth progress, Seed/Sprout/Mature/Bloom timeline, and moisture text. The plant list also shows each stage.
- Move, numeric positioning, 45° rotation, removal, and up to 30 layout-history snapshots. Find an open spot provides one-shot planting without raycasting.
- Guarded local autosave for position, rotation, growth, and moisture; malformed saves remain untouched until explicit replacement.
- Slowly drifting cloud formations, falling rain, and small ground ripples. Live cloud cover changes cloud density; manual weather remains available. Smaller screens use fewer effects, and reduced-motion mode keeps clouds still and omits rain particles.
- Optional locally synthesized rain and watering sounds, muted by default and enabled through a user gesture. Rain audio follows the effective weather and has a volume control. No audio downloads or microphone access.
- Reduced-motion handling for visual growth effects, camera travel, drawer transitions, and focus scrolling. The growth state still progresses while watered.

These forms and timings are illustrative, not identified species or biological gardening advice. There is no plant death or penalty for returning later. The app requires no application account and collects no email.

## Watering and growth rules

Initial plants and migrated v1 saves start at growth **1** and moisture **0**; newly planted instances start at **0/0**. Stages change at growth **0.2** (Sprout), **0.55** (Mature), and **1** (Bloom). Watering adds **0.22** growth, capped at 1, fills moisture, and has a **1.5-second cooldown per plant**. The first watering therefore moves a new seed into Sprout.

Moist plants also grow gradually at catalog rates based on **60–180 seconds of active watered time**. In clear weather, full moisture drains over 60 active seconds and dry plants pause without dying. Gentle rain adds moisture at 1/45 per active second and allows gradual growth; it does not apply the manual 0.22 boost or trigger watering sounds. One shared one-second clock runs while any plant has moisture, or while rain is selected and the garden contains plants. Hidden tabs pause it, and returning/reloading does not apply time spent away. Each tick is capped at two seconds.

Individual watering and automatic growth are separate from layout undo. Undoing a move or rotation preserves surviving plants' current growth/moisture; undoing removal restores the removed snapshot. Growth updates do not clear redo history. Water all is a single undoable moisture change; importing a garden is a single undoable layout, care and saved-settings change. The workbench provides local JSON export/import with validation. See [UX interaction polish](docs/UX-INTERACTION-POLISH.md) for the seven improvements, changed files and verification steps.

## Development

Use a Node version supported by Vite 7: Node 20.19+ or 22.12+; this workspace currently uses Node 26.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

The build runs TypeScript then Vite. Production output is `dist/`, with relative asset paths (`base: "./"`). Verify the actual hosted URL and access before classroom submission.

The stack includes React 19, TypeScript, Vite 7, Three.js, React Three Fiber 9, Drei 10, Zustand 5, Tailwind CSS 4, Framer Motion, and React Spring for Three.js visual transitions. DM Sans is locally bundled; its [license](public/licenses/dm-sans.txt) is retained locally.

## Source and saved data

[`docs/ISLAND-GARDEN.md`](docs/ISLAND-GARDEN.md) describes component boundaries, growth math, clock/audio lifecycle, layout history, model references, and persistence. [`docs/REAL-WEATHER.md`](docs/REAL-WEATHER.md) records the API contract, attribution, refresh/failure rules, and current verification scope.

The storage key remains `a-small-patch:zen-garden:v1`, while the saved envelope is now **version 4**. Versions 1–3 are validated and upgraded in memory without rewriting their raw save on read. The next genuine persisted change writes v4. The payload retains placements with growth/moisture, chosen catalog seed, manual time/weather, atmosphere source, and an explicitly copied city record. Live reports and effective live lighting/weather are transient; reload must obtain fresh data. Camera, inspected instance, drawer, editing mode, watering events, almanac/postcard UI, audio preference, and history are not persisted. Reload starts in Observe with fresh history and no time-away growth.

Saves belong to this browser origin on this device. Clearing browser data removes them; another browser or preview port has separate storage. Save failures leave editing available with an explicit unsaved/recovery notice. The new store does not read or overwrite the earlier planner's `small-patch:plan:v1` key.

## Scope and course requirement

The island rendering, almanac, weather effects, rain/watering audio, and PNG postcard generation run locally. There is no full ambient audio mixer, night soundscape, or alternate 2D/list mode. PNG creation does not upload the garden or call an external API.

The active app now calls the Open-Meteo geocoding and current-weather APIs when the visitor uses Real weather or searches for a city. This is the implemented external-API feature; its current verification is recorded separately below. The retained GBIF module remains unimported, and decorative forms are not presented as scientifically identified species.

## Verification status

The dynamic cloud/rain and garden-audio extension passes **162 automated tests** and the production TypeScript/Vite build. Desktop/mobile browser checks covered weather switching, real London data, audio enable/mute/zero-volume states, 320px/390px panel layout, retained garden editing, and PNG-blob readiness. Physical listening and native PNG delivery remain unverified. See [DYNAMIC-WEATHER.md](docs/DYNAMIC-WEATHER.md) for implementation boundaries and exact evidence.

For the real-weather revision dated **2026-12-06**, **140 automated tests pass**: 17 weather-client, 16 lifecycle-controller, and 12 live-weather store/persistence cases alongside the existing 95 tests. The final production build, including the attribution text adjustment, passed strict TypeScript and Vite compilation. Localhost browser QA verified real St. Louis, Tokyo, and London responses, city search and empty results, manual restoration, v3 garden restoration, live-city persistence on reload, ongoing plant care/editing, and 390px/320px layouts. The current browser console had no errors or warnings. See [the precise verification record and screenshots](docs/REAL-WEATHER.md#verification--2026-12-06).

The postcard flow displayed readiness and a generated blob download link; this revision did not inspect the PNG image or verify native file delivery. Offline/stale/request-race coverage uses simulated tests, not real-browser failure injection. Publication status is confirmed separately by the Sites deployment result.

The previous v3 Phase 3 revision passed its production build and 95 automated tests, plus the separately described component harnesses and localhost browser flows. Its almanac, rain-growth, mobile framing, and actual PNG evidence remain [historical Phase 3 evidence](docs/ISLAND-GARDEN.md#historical-zengarden-phase-3-evidence-v3). They do not establish the new real-weather UI, v4 migration, or current deployment behavior. Real OS reduced motion, physical touch, and deployed-origin persistence are not claimed for this revision.

## Earlier implementations

The earlier apothecary/native-plant planner remains unimported, with no legacy route. Its features and checks are archived in [`docs/LEGACY-GARDEN.md`](docs/LEGACY-GARDEN.md), with visual history in [`docs/VISUAL-DIRECTION.md`](docs/VISUAL-DIRECTION.md). Commit `daffee1b6e65c5fe24d8e133ae7ec35aa7bcfe83` is the apothecary rollback reference; its phase numbers refer to that older implementation.
