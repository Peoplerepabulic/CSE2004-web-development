# A Small Patch — ZenGarden

A quiet, standalone 3D garden for planting, arrangement, and gentle plant care. **ZenGarden Phase 3** adds atmosphere controls, an illustrated plant almanac, and local PNG postcards to the island, watering/growth tools, and autosave.

## Current scope

- One Three.js island with a greenhouse, flowerbeds, nursery, and entrance; six decorative plant forms and up to 24 placed instances.
- Daylight, Sunset, and Night lighting choices, plus Clear skies or Gentle rain. These are local scene settings, not a weather forecast.
- A searchable almanac with all six varieties available, form filters, live garden/stage counts, and Plant this variety. It uses illustrated forms and explicitly simulated growth times.
- Postcard mode hides editing UI while retaining camera orbit/zoom; Save PNG captures the rendered garden locally, with a readiness/error state and a repeat-download link.
- A floating Observe, Seeds, Water, Plants, Undo, and Redo dock. Seeds enables continuous canvas planting; Water lets visitors click a plant to water it.
- A translucent placement preview, spatial validation, selection/camera transitions, and a nonmodal details drawer.
- A keyboard-accessible Water this plant button, labelled growth progress, Seed/Sprout/Mature/Bloom timeline, and moisture text. The plant list also shows each stage.
- Move, numeric positioning, 45° rotation, removal, and up to 30 layout-history snapshots. Find an open spot provides one-shot planting without raycasting.
- Guarded local autosave for position, rotation, growth, and moisture; malformed saves remain untouched until explicit replacement.
- Optional locally synthesized water sounds, muted by default and enabled through a user gesture. No audio downloads, microphone access, or ambient mixer.
- Reduced-motion handling for visual growth effects, camera travel, drawer transitions, and focus scrolling. The growth state still progresses while watered.

These forms and timings are illustrative, not identified species or biological gardening advice. There is no plant death or penalty for returning later. The app requires no application account and collects no email.

## Watering and growth rules

Initial plants and migrated v1 saves start at growth **1** and moisture **0**; newly planted instances start at **0/0**. Stages change at growth **0.2** (Sprout), **0.55** (Mature), and **1** (Bloom). Watering adds **0.22** growth, capped at 1, fills moisture, and has a **1.5-second cooldown per plant**. The first watering therefore moves a new seed into Sprout.

Moist plants also grow gradually at catalog rates based on **60–180 seconds of active watered time**. In clear weather, full moisture drains over 60 active seconds and dry plants pause without dying. Gentle rain adds moisture at 1/45 per active second and allows gradual growth; it does not apply the manual 0.22 boost or trigger watering sounds. One shared one-second clock runs while any plant has moisture, or while rain is selected and the garden contains plants. Hidden tabs pause it, and returning/reloading does not apply time spent away. Each tick is capped at two seconds.

Watering and growth are separate from layout undo. Undoing a move or rotation preserves surviving plants' current growth/moisture; undoing removal restores the removed snapshot. Growth updates do not clear redo history.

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

[`docs/ISLAND-GARDEN.md`](docs/ISLAND-GARDEN.md) describes component boundaries, growth math, clock/audio lifecycle, layout history, model references, and persistence.

The storage key remains `a-small-patch:zen-garden:v1`, while the saved envelope is now **version 3**. Versions 1 and 2 are validated and upgraded in memory with clear weather, preserving their raw save on read; the next real persisted change writes v3. The payload allows placements with growth/moisture, chosen catalog seed, time of day, and weather. Camera, inspected instance, drawer, editing mode, transient watering events, almanac/postcard UI, audio preference, and history are not persisted. Reload starts in Observe with fresh history and no time-away growth.

Saves belong to this browser origin on this device. Clearing browser data removes them; another browser or preview port has separate storage. Save failures leave editing available with an explicit unsaved/recovery notice. The new store does not read or overwrite the earlier planner's `small-patch:plan:v1` key.

## Scope and course requirement

The atmosphere, almanac, and PNG postcard features are implemented locally. There is no full ambient audio mixer, night soundscape, or alternate 2D/list mode. Optional gesture-enabled water sounds remain the only audio. PNG creation does not upload the garden or call an external API.

The active app still does not call an external API. The retained GBIF module and its older successful requests do not fulfill the course requirement. A later species-aware feature needs verified scientific identities; decorative forms must not be presented as species-specific records without that mapping.

## Verification status

The final production build passed TypeScript and Vite compilation, and **95 automated tests passed**. The actual shared GrowthClock component also passed **18 isolated harness checks**, including simulated visibility and rain conditions. A separate postcard-controls harness passed readiness, duplicate-request, error, object-URL cleanup, and pending-unmount checks. These harness conditions are simulated.

Live localhost browser QA verified v2 save migration, planting through the almanac, reload with 11 plants and Night/Rain retained, rain-driven growth from Seed to Bloom, Sunset/Night fireflies, and an actual UI-free [1440×900 PNG postcard](docs/qa/zen-phase3-postcard-night-rain.png). Mobile almanac search/filter/plant/Escape flows passed, including preserving the underlying planting mode and readable selected details at 390px. Full-island postcard framing and controls fit at 390px and 320px, with no horizontal overflow at 320px. Captured console logs contained no errors or warnings. See [the verification record and screenshots](docs/ISLAND-GARDEN.md#current-phase-3-verification) for exact scope.

Real OS reduced motion and physical touch were not tested. Public hosting access was verified; publication of this revision is pending the release result, and deployed-origin persistence was not re-tested. The active external API requirement remains outstanding. Earlier watering and persistence evidence remains scoped to [Phase 2](docs/ISLAND-GARDEN.md#historical-zengarden-phase-2-evidence).

## Earlier implementations

The earlier apothecary/native-plant planner remains unimported, with no legacy route. Its features and checks are archived in [`docs/LEGACY-GARDEN.md`](docs/LEGACY-GARDEN.md), with visual history in [`docs/VISUAL-DIRECTION.md`](docs/VISUAL-DIRECTION.md). Commit `daffee1b6e65c5fe24d8e133ae7ec35aa7bcfe83` is the apothecary rollback reference; its phase numbers refer to that older implementation.
