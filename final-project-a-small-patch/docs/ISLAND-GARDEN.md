# ZenGarden implementation

This document covers A Small Patch after the **2026-12-06 real-weather extension** to ZenGarden Phase 3. Open-Meteo now supplies an optional city-based atmosphere alongside the island, plant care, almanac, and local postcard capture. Prior Phase 3/v3 and earlier phase evidence is retained below with its original revision scope.

## Current interaction boundary

One Canvas contains the greenhouse, flowerbeds, nursery, and garden entrance. The dock exposes Observe, Seeds, Water, Plants, Undo, and Redo. Water enables plant-target watering; the drawer also has a keyboard-accessible Water this plant action. Observe cancels a pending edit and restores the overview without changing plants. Seeds opens a compact palette; Plants opens the full modal workbench. The existing plant list, zone buttons, nonmodal details drawer, numeric position fields, rotation, removal, and keyboard camera commands remain available.

Choosing a seed enables continuous canvas planting. Each valid click adds one instance and one history step while preserving the selected seed and camera. A translucent form plus a green/red ring previews the footprint; preview geometry is not selectable, does not cast shadows or load GLBs, and does not enter history or storage. Observe, Cancel, and Escape end the mode. Invalid placement leaves the committed garden intact. Find an open spot is a separate one-shot keyboard path: it adds a plant and opens its details. Moving an existing plant also finishes after a valid commit.

Six initial forms can be cloned up to a 24-plant limit. Their labels, colors, proportions, and clearance radii describe decorative geometry, not species, growth forecasts, or physical planting requirements. No imported GLB is included. Catalog growth durations now drive an illustrative simulation. The drawer displays a labelled native progress element, a four-stage timeline, and textual moisture status; the workbench list shows the stage.

Atmosphere controls offer Manual and Real weather modes. Manual retains Daylight, Sunset, Night, Clear skies, and Gentle rain; Real weather follows a selected city while retaining the manual choices for fallback or an explicit return. The native-dialog almanac contains all six decorative varieties, search/form filters, live counts, and a planting action. Postcard mode removes editing overlays while retaining camera control and local PNG capture.

The garden autosaves locally. Successful saves survive a reload on the same browser origin. Reload restores layout, growth/moisture, and saved preferences, then starts with Observe mode, no selected instance, no drawer/ghost, and fresh undo history. It does not apply elapsed time from the previous visit. Unavailable storage leaves editing usable but unsaved; an unreadable existing save is protected until an explicitly labelled replacement action.

## Active source boundaries

| File or directory                                                                           | Responsibility                                                                                                                      |
| ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `src/main.tsx`                                                                              | React root, local DM Sans, and garden/editor/Zen/audio-control styles                                                               |
| `src/App.tsx`                                                                               | Shared scene, dock/panels, loading/error boundary, Motion configuration, Escape handling, and edit feedback                         |
| `src/components/ui/ToolDock.tsx`                                                            | Six tools including Water, seed tray, and undo/redo                                                                                 |
| `src/components/ui/EnvironmentHUD.tsx`                                                      | Manual/live selection, city search, current condition/time, retry, and provider attribution                                         |
| `src/data/weather.ts`                                                                       | Typed Open-Meteo requests, strict decoding, classification, timeout, and cancellation                                               |
| `src/data/weatherController.ts`, `src/hooks/useRealWeather.ts`                              | One lifecycle controller, visible/online polling, freshness, fallback, and stale-response suppression                               |
| `src/components/canvas/Lighting.tsx`, `scenePalettes.ts`                                    | Effective atmosphere and cloud-cover lighting without treating clouds as rain                                                       |
| `src/components/ui/PlantAlmanac.tsx`                                                        | Native modal, searchable collection, live counts, stage details, and planting                                                       |
| `src/components/ui/PostcardControls.tsx`                                                    | Readiness, capture progress/errors, local download, repeat download, and URL cleanup                                                |
| `src/components/canvas/PostcardCapture.tsx`                                                 | Renderer-backed PNG capture and readiness registration                                                                              |
| `src/components/canvas/WeatherParticles.tsx`, `WeatherClouds.tsx`                            | Animated rain, grass ripples, fireflies, and drifting 3D cloud formations                                                             |
| `src/components/GrowthClock.tsx`                                                            | One shared one-second timer, moisture gating, visibility pause, and cleanup                                                         |
| `src/components/ui/WaterSoundToggle.tsx`                                                    | Gesture-enabled rain and watering sounds with volume control, muted initially                                                        |
| `src/components/ui/SaveStatus.tsx`                                                          | Compact save badge, persistent explanatory notice, retry, and explicit unreadable-save replacement                                  |
| `src/components/ui/GardenWorkbench.tsx`                                                     | Full palette, live plant list, editing history, and save notice                                                                     |
| `src/components/ui/PlantDrawer.tsx`, `PlacementBar.tsx`, `gardenFocus.ts`                   | Nonmodal care/details, labelled growth/moisture, direct watering, numeric drafts, mode instructions, and focus helpers              |
| `src/components/canvas/Scene.tsx`                                                           | One Canvas, scene composition, keyboard entry point, and graphics-failure handling                                                  |
| `src/components/canvas/GardenTerrain.tsx`                                                   | Visible island and validated placement plane                                                                                        |
| `src/components/canvas/PlantInstance.tsx`                                                   | Stage-specific instances, growth/watering visual transitions, reduced-motion handling, selection, and noninteractive ghost geometry |
| `src/components/canvas/GardenInteractions.tsx`                                              | Zone selection, instance collection, pointer guards, and placement preview/commit                                                   |
| `src/components/canvas/CameraRig.tsx`, `cameraTransition.ts`                                | Exclusive camera ownership, orbit/keyboard interruption, motion preference, and pure transition math                                |
| `src/components/canvas/ModelSlot.tsx`                                                       | Optional GLB loading with procedural fallbacks                                                                                      |
| `src/data/gardenTypes.ts`                                                                   | Shared vectors, camera, zone, model, and placed-instance contracts                                                                  |
| `src/data/plantCatalog.ts`                                                                  | Six stable visual definitions, growth durations, and stage thresholds                                                               |
| `src/data/plantGrowth.ts`                                                                   | Pure stage selection, watered-time advancement, cooldown/boost constants, and vitality-preserving layout restoration                |
| `src/data/gardenData.ts`                                                                    | Zones, palette, camera helpers, and compatibility re-exports of catalog/types                                                       |
| `src/data/gardenEditing.ts`                                                                 | Initial placements, footprints, spatial validation, heights, open-spot search, and capacity/history limits                          |
| `src/store/useGardenStore.ts`                                                               | Zustand state/actions, persist configuration, and isolated store factory                                                            |
| `src/store/gardenPersistence.ts`                                                            | Versioned saved-data validation, guarded browser I/O, canonical-write deduplication, and recovery state                             |
| `src/garden.css`, `src/editor.css`, `src/zen.css`, `src/water-sound.css`, `src/almanac.css` | Tailwind foundation, editor/care panel, tool dock, save/audio UI, and responsive almanac                                            |

The apothecary scene, botanical review, prior planner model, and GBIF client remain outside the active App import path. There is no legacy route. The earlier `small-patch:plan:v1` storage key is not read, migrated, or overwritten.

## Typed catalog and instances

`plantCatalog.ts` defines `PlantDefinition`, its six `PlantId` values, visual kind, optional `GardenModel`, and `PlantGrowthConfig`. `GardenPlant` remains a compatibility alias. The shared instance contract in `gardenTypes.ts` is:

```ts
type Vec3 = [number, number, number];

interface GardenPlacement {
  id: string;
  plantId: string;
  position: Vec3;
  rotation: number;
  growth: number;
  moisture: number;
}

interface GardenModel {
  url: string;
  scale?: number;
  rotation?: Vec3;
}
```

Catalog positions are relative to their initial zone. `createInitialPlacements()` converts them to independent world-space instances, including ground/deck height. Each added copy has a unique instance ID and a catalog `plantId`; rotation is a Y-axis angle in radians. `getNodeCameraView(id, placements)` follows the live instance position and rejects missing instances rather than falling back to the catalog's initial coordinates.

Growth configuration declares `kind: "illustrative-simulation"`, an active-watered duration, and Seed/Sprout/Mature/Bloom stages. Shared thresholds are 0, 0.2, 0.55, and 1. Initial and migrated v1 plants have growth 1 and moisture 0; new instances have 0/0. Both values are finite fractions in [0, 1] and are now saved. The durations and stages are simulation design choices, not biological estimates. For example, the stable `nursery-sage` ID still means the decorative Green seedling; it is not a verified sage species.

## Editing and history

`validatePlacement(plantId, x, z, placements, ignoreId?)` rejects unknown forms, non-finite coordinates, capacity overflow, island-edge overflow, greenhouse intrusion, and overlap. Move validation excludes only the moved instance. `getGroundHeight()` accounts for the nursery deck; `findOpenPosition()` searches deterministically without mutating inputs. Pointer planting, automatic placement, and numeric movement share these rules.

The store distinguishes browse, plant-with-catalog-ID, move-with-instance-ID, and water modes. Ground placement is inactive in water mode; successful plant watering preserves camera, selection, drawer, and mode. `placeAt()` in plant mode commits continuously without opening a drawer or moving the camera. `addToOpenSpot()` remains one-shot. Starting/cancelling an edit or failing validation does not mutate committed plants or history. Each successful add, move, rotation, or removal records one snapshot, up to 30 entries. A no-op move records none. New layout edits discard redo; undo/redo restore arrangements, cancel editing, retain a still-valid inspected plant and immediately close removed selections. The resulting garden is persisted rather than the history stacks. Individual watering and automatic growth do not create history entries or clear redo. Water all records one moisture transaction; its Undo preserves subsequent growth and restores only the targeted moisture. JSON import records one full-garden transaction, including saved atmosphere settings. See [UX interaction polish](UX-INTERACTION-POLISH.md). `restoreLayoutWithVitality()` retains current growth/moisture for surviving IDs while restoring their poses; a removed plant restored by undo receives the removed snapshot's growth/moisture.

`selectedPlantId` is the remembered catalog seed. It differs from `selectedNodeId`, the current inspected instance/zone. The former is persisted; the latter is transient. A remembered seed does not resume active planting after reload. Time-of-day and weather controls are now exposed. The alternate-list field remains scaffolding; the workbench list is an editing alternative rather than a separate 2D view.

## Watering and the growth clock

`beginWatering()` enters Water mode with overview framing. `waterPlant(instanceId, nowMs?)` validates a live instance and a finite monotonic clock reading. A successful action adds **0.22** growth (capped at 1), sets moisture to **1**, and records a **1,500ms per-instance cooldown**. Repeated calls during cooldown report a message without growth, sound, or visual-event replay. The first watering moves a new 0-growth seed to 0.22, which is Sprout.

`wateringEvent` is transient: a monotonic sequence, the target instance ID (in the event's `plantId` field), and a copied world position. It is emitted only on successful watering, is not hydrated, and does not replay on reload. Drawer watering and pointer watering use the same action.

`growPlacement()` applies only supplied active time, clamped to **2 seconds**. Wet time is limited by the remaining moisture; growth advances by wet seconds divided by the catalog duration. Catalog durations are **60–180 seconds of active watered time**. In clear weather, moisture decreases by elapsed seconds / 60, so a full watering dries after 60 active seconds unless replenished. Dry plants pause; there is no death or loss of growth. Watering boosts can shorten the effective progression relative to the catalog duration.

`GrowthClock.tsx` mounts once in App. It starts one **1-second interval** while any plant has moisture greater than zero, including fully grown plants drying out, or while rain is selected and at least one plant exists. A hidden document stops the interval. Visibility restoration starts with a fresh `performance.now()` baseline; reload also starts fresh, with no time-away growth. Cleanup removes the interval and visibility listener. Growth updates save their resulting vitality through the same guarded persistence path, without entering layout history.

## Atmosphere and rain

`TimeOfDay` accepts `day`, `dusk`, and `night`; the UI labels these Daylight, Sunset, and Night. `Weather` accepts `clear` or `rain` as scene capabilities. Manual mode chooses them directly. Real weather calls Open-Meteo for the chosen city and derives them from validated model data, preserving the actual condition label rather than calling every non-rain condition clear skies. `liveCloudCover` softens lighting without producing rain. Snow disables the rain effect and carries an unsupported-snow note; fog, hail, and lightning also receive truthful limitation notes. Environment changes preserve the garden arrangement and remain independent of layout undo.

The default city is St. Louis; city search requests no GPS. One controller refreshes every 15 minutes while visible and online, with a 30-second refresh cooldown and a 10-second request timeout. Errors, offline state, and data expiration restore retained manual settings. Switching back to Manual restores those settings immediately. Live reports/effective conditions are not saved. The complete request, freshness, attribution, and state contracts are in [REAL-WEATHER.md](REAL-WEATHER.md).

Rain uses the same bounded `advanceGrowth()` clock. Each active second increases moisture by **1/45**, capped at 1, instead of applying clear-weather drying. Rain supplies wet time for gradual catalog growth even from a dry start, but does not apply the manual 0.22 watering boost, alter the manual cooldown, or emit `wateringEvent`. It therefore does not play manual watering sounds. Hidden time is not caught up; reduced-motion visual settings do not turn off rain's simulated care effect.

Cloud formations drift around the island with density driven by live cloud cover or the selected manual weather. Rain uses shader-animated drops and small ripples on open grass. These decorations do not handle pointer events or alter planting geometry. Small screens reduce effect counts. Reduced motion keeps clouds static and removes rain/ripple particles; offscreen or hidden scenes pause decorative animation. Effects are part of the WebGL scene and therefore appear in postcard captures.

## Plant almanac

`PlantAlmanac` accepts `open` and `onClose` and uses a native `dialog.showModal()` with labelled title/description, initial search focus, close/Escape/backdrop dismissal, and focus return. Escape is stopped before the garden's global tool handler. Only a pointer interaction beginning and ending outside the dialog rectangle dismisses the backdrop; dragging from content is not treated as a backdrop click.

All six catalog varieties are available without unlock conditions. Search matches common labels; form filtering uses Tree, Flowers, or Seedling. Empty results offer a clear-search/filter action. Cards use the existing local `PlantSymbol` SVG and show live in-garden counts. A selected detail shows the decorative description, four labelled growth stages with actual instance counts, and an explicitly illustrative growth duration. There are no invented scientific names, health claims, or external species records.

Plant this variety closes the modal, starts catalog planting, and focuses the garden. It is disabled at the 24-plant limit or during postcard mode. Mobile layout scrolls within the modal, with the close/search region retained and controls at least 44px high. Selecting a card focuses its detail heading and scrolls it to the start of the inner content area. Prior v3 browser QA verified centered layout, search/filter/plant actions, Escape preserving the underlying planting mode, readable selected details at 390px, and no dialog overflow at 320px. Backdrop drag discrimination and a complete keyboard/focus traversal were not manually tested.

## Postcard capture

`enterPostcard()` cancels editing, closes the drawer, and requests the overview. The mode is transient. Editing actions, selection, and watering are blocked in the store while postcard mode is active; camera orbit and zoom remain available. `exitPostcard()` returns to editing without replacing the current camera framing. Growth and simulated rain continue through the shared clock.

`PostcardCapture.tsx` registers a `() => Promise<Blob>` callback while the renderer is ready. It checks renderer/context/dimensions, renders the current scene and camera, and calls `canvas.toBlob(..., "image/png")` in the same task. It does not require permanent `preserveDrawingBuffer`. The image is the WebGL canvas at its current backing resolution; DOM controls and almanac are excluded. No remote screenshot service, image upload, or external API is used.

`PostcardControls` disables Save PNG until ready, rejects duplicate pending captures, displays failures, and creates a local object URL for a named PNG download. A repeat-download link stays available. Replaced URLs and the current URL on unmount are revoked; late completion after unmount does not publish a download. For the prior v3 revision, the browser-generated and downloaded 1440×900 PNG was inspected and contained the rendered garden without DOM UI; readiness and failure paths had separate isolated harness coverage.

## Optional garden sounds

`WaterSoundToggle.tsx` starts muted on every visit. The Garden sounds popover offers an explicit enable/mute control and a labelled volume slider. A deliberate gesture creates/resumes an `AudioContext`; successful watering events retain the synthesized drop chimes. The effective `weather` state drives a separate filtered-noise rain layer, including manual rain and API-derived rain. Switching to clear weather fades rain out. No audio files are downloaded and no microphone permission is requested. Hiding the document suspends audio; returning can resume only previously enabled sound. Cleanup removes listeners and releases audio resources. Playback failure does not block gardening. Neither sound activation nor volume is persisted.

## Persistence contract and failure behavior

The key is **`a-small-patch:zen-garden:v1`**, separate from the old native-plant planner. The key stays stable for older saves, while the envelope now uses schema version **4** and an allowlisted payload:

```ts
{
  version: 4,
  state: {
    placements: GardenPlacement[],
    timeOfDay: "day" | "dusk" | "night",
    weather: "clear" | "rain",
    atmosphereMode: "manual" | "live",
    weatherLocation: WeatherLocation,
    selectedPlantId: string | null
  }
}
```

`timeOfDay` and `weather` in storage are the retained manual preferences, even while live conditions drive the scene. `atmosphereMode` and the explicitly copied city fields are saved; live reports, request state, and `liveCloudCover` are not. Camera pose, selected instance, drawer state, editing mode, ghost preview, watering events/cooldowns, audio preference, almanac/postcard mode, status notices, and undo/redo stacks are omitted. A valid empty placement array stays empty. The pure factory accepts an injected synchronous storage adapter for isolated tests; the app singleton uses guarded browser localStorage access.

Before hydration, validation accepts v1–v4 and checks allowed preferences, capacity, unique/non-zone instance IDs, known catalog IDs, three finite coordinates, matching surface height, normalized rotation, island bounds, greenhouse clearance, and overlap. V2 onward requires finite growth/moisture in [0, 1]; v3 onward validates dusk and clear/rain values. V4 also validates atmosphere mode and the city record. V1 upgrades in memory to growth 1/moisture 0; v1/v2 default to clear weather, while v3 retains its existing weather. All v1–v3 saves gain Manual mode and a copied St. Louis default. Reading/hydrating does not rewrite the older raw payload; the next genuine persisted change writes v4. Only allowed fields are reconstructed, so injected transient keys cannot become active UI state.

`createGardenPersistence()` intercepts persist I/O. Canonical serialized payloads are compared before writing, so camera/UI-only changes do not rewrite storage or change save notices. Notice updates use the original Zustand setter outside the persist wrapper, avoiding recursive save attempts. Choosing a different seed is a persisted preference change even before a plant is committed.

The save states are:

| State         | Meaning and behavior                                                                                                                                               |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ready`       | No saved payload yet; the unchanged initial garden is not written merely because the page renders                                                                  |
| `saved`       | A valid garden was restored or the current payload was written successfully                                                                                        |
| `unavailable` | Reading/writing failed, including blocked storage or quota failure; edits remain in memory and the UI offers Retry saving                                          |
| `recovery`    | Existing malformed, unsupported-version, or invalid data remains byte-for-byte untouched by automatic updates; replacement requires the explicitly labelled action |

After a read failure, retry first rereads the original. If it discovers unreadable data, it changes to recovery without replacing it on that same click. Only the separately labelled replacement can overwrite the unreadable save. Normal write failures preserve the previous stored value. The adapter's automatic remove path is a no-op, protecting data it cannot interpret.

Persistence is local to a browser origin, including port and protocol. It is not account sync or a backup. Clearing browser data removes it; another browser/device/origin has a separate garden. Multi-tab synchronization is not implemented.

## Camera, focus, and motion

Camera transitions use the actual current pose and bounded, frame-rate-independent interpolation while OrbitControls is temporarily disabled. Pointer/wheel or keyboard navigation interrupts the transition. Reduced motion snaps the camera, disables damping, removes drawer translation, and uses immediate focus scrolling. Plant visual growth transitions, bounce, and pointer sway are suppressed or applied immediately under reduced motion; underlying watered growth still advances. The ghost has no independent clock or autonomous animation.

The focused scene supports arrow-key orbit, plus/minus zoom, and Home reset. DOM zone/plant buttons, both palettes, Find an open spot, and labelled numeric drafts with Apply provide alternatives to raycasting and dragging. The details drawer and seed tray are nonmodal; they leave the scene usable. Mobile CSS reduces the drawer to a bottom sheet above the dock. The compact care section sits before decorative art and editing fields. Phase 2 browser checks verified keyboard watering and the six-tool layout at 390px/320px widths; all dock targets measured about 44.66×62px at 320px. Full keyboard/focus flow and virtual-keyboard behavior remain outside that bounded check.

## Optional GLB contract

`GardenModel` is the typed model-file reference. A future local file may be placed in `public/models/` and referenced through the Vite base path:

```ts
model: {
  url: `${import.meta.env.BASE_URL}models/example-plant.glb`,
  scale: 1,
  rotation: [0, 0, 0],
}
```

This is a contract example; `example-plant.glb` is not delivered. Prefer a self-contained static GLB with its base at the local origin and an upright Y axis. Rotation components are radians. Record provenance/license before adding third-party models.

`ModelSlot` uses `useGLTF`, clones the scene, and enables cast/receive shadows. Procedural children remain while loading or when the model boundary fails; absent a reference, they render directly. Model scale is nested inside the catalog form's scale, and seedlings currently receive an additional 1.6 multiplier. There is no model-offset field, animation mixer, or dedicated rigged-model support. This contract and its fallbacks are source-reviewed, not browser-tested with a replacement asset.

## Runtime and deferred scope

The island retains original low-poly geometry and local DM Sans. The earlier IM Fell English and Poly Haven assets remain for the archived apothecary. No new remote visual service or GLB is required. Tailwind CSS 4, React 19, Three.js, React Three Fiber 9, Drei 10, TypeScript, Vite 7, Zustand 5, Framer Motion 12, and React Spring for Three.js support the current implementation. See the [README commands](../README.md#development).

The current implementation includes manual and real-weather atmosphere, animated clouds/rain, optional rain and watering audio, simulated rain care, the almanac, and PNG postcard export. A full ambient audio mixer, night soundscape, and alternate 2D/list mode remain outside scope. Screenshot generation remains local; Open-Meteo supplies the active external-API feature.

The active App calls Open-Meteo through `useRealWeather`; its validation and exact QA scope are recorded in [REAL-WEATHER.md](REAL-WEATHER.md). The retained `src/observations.ts` GBIF client is not called here. A later feature needs an explicit verified mapping from visual forms to scientific identities. GBIF totals describe matching occurrence records, not abundance or this island's biodiversity.

## Current real-weather verification

The real-weather revision is dated **2026-12-06**. All **140 tests pass**: 17 client, 16 controller, and 12 live-weather store/persistence tests plus the existing 95 cases. The final production build, including the attribution text adjustment, passed strict TypeScript and Vite compilation. Localhost browser QA restored the prior 11-plant v3 garden, displayed real St. Louis/Tokyo/London weather, exercised city/empty searches, restored manual Sunset/Rain settings, and retained London live mode after reload. Plant 12 progressed through care stages, and weather-panel interactions preserved a pending move and rotation/undo. Layouts fit at 390px and 320px; the newest tab logged no errors or warnings.

Postcard readiness and a blob download link were observed, but the image and native downloaded file were not inspected in this revision. Offline/stale/race failures are covered by simulated tests only. Publication status is confirmed separately by the Sites deployment result. See [REAL-WEATHER.md](REAL-WEATHER.md#verification--2026-12-06) for exact browser evidence, screenshots, and limits; prior evidence below retains its own scope.

## Historical ZenGarden Phase 3 evidence (v3)

The following results describe the preceding version 3 revision, before real-weather integration.

The final `npm run build` passed strict TypeScript and Vite production compilation, and **95 automated tests passed**. The actual shared GrowthClock component passed **18 isolated harness checks**, including simulated rain/visibility conditions. A separate postcard-controls harness passed readiness, duplicate-request prevention, failure, object-URL revocation, and pending-unmount checks. Those harness conditions are simulated; browser evidence is recorded separately below.

Live localhost production-browser QA verified:

| Check                     | Observed result                                                                                                                                   |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Save migration and reload | An existing v2 save restored 10 plants; planting Golden through the almanac added plant 11. Reload retained all 11 plants and Night/Rain settings |
| Rain-driven growth        | A new plant advanced from Seed/0% to 17% growth with 36% moisture, then Bloom, without manual watering                                            |
| Atmosphere                | Sunset and Night fireflies rendered; changing weather preserved a plant move                                                                      |
| Local PNG                 | The actual downloaded postcard is 1440×900 and 304,467 bytes; inspection confirmed the image is UI-free                                           |
| Mobile almanac            | At 390px, the dialog was centered and search, form filter, planting, and Escape worked. Escape preserved the underlying planting mode             |
| Selected-detail scroll    | At 390px, selecting a variety made its title, description, four-stage counts, growth pace, and planting button readable within the modal          |
| Portrait framing          | The complete island remained visible at 390px and 320×740; postcard controls fit                                                                  |
| Narrow layout             | At 320px, document width and scroll width were both 320px; almanac client width and scroll width were both 294px                                  |
| Console                   | Final captured logs contained zero errors and zero warnings                                                                                       |

Evidence: [Night desktop](qa/zen-phase3-night-desktop-1440.jpg), [390px almanac](qa/zen-phase3-almanac-mobile-390.jpg), [390px postcard view](qa/zen-phase3-postcard-mobile-390.jpg), and the actual [Night/Rain PNG](qa/zen-phase3-postcard-night-rain.png).

Real OS reduced motion and physical touch were not tested. Storage/graphics failure injection and a complete keyboard/focus traversal were not exercised in the live browser; isolated fixtures cover the documented failure paths. Public hosting access was verified. Publication of this revision is pending the release result, and deployed-origin persistence was not re-tested. At that v3 revision, the active external API requirement and full ambient audio mixer remained outside the implementation. Real weather is implemented in the current revision described above.

## Historical ZenGarden Phase 2 evidence

The production build and **83 automated tests pass**, including 9 new growth tests and 4 migration tests alongside the prior 70 cases. They cover stage thresholds, watering/cooldown behavior, active-time growth and dry pause, retained vitality through layout undo/redo, strict v2 fields, v1 hydration, and preservation of invalid raw saves.

A separate jsdom harness passed **8 checks of the actual shared GrowthClock component**. Its timer and visibility conditions are simulated; this is not an operating-system reduced-motion test or a real background-tab lifecycle check.

Live browser QA verified:

| Check                               | Observed result                                                                                                                                             |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Existing v1 save migration          | Eight plants from the prior browser origin restored at Bloom/100%; plant 8 retained Across/Depth 1.9/1.4 and rotation 45°                                   |
| New plant growth                    | A new Golden flower cluster advanced Seed/0% → Sprout/22% → Mature/56% → Bloom/100% through watering and the live clock                                     |
| Layout undo preserves growth        | Moving the new plant by canvas and undoing restored its original position while retaining growth                                                            |
| Reload                              | Nine plants restored with the newly grown plant still at Bloom                                                                                              |
| Mobile canvas and keyboard watering | At 390px width, a canvas click planted Copper seedling 10 at Seed; Enter on Water this plant advanced it to Sprout/22%, and moisture/growth visibly updated |
| Water feedback                      | Blue droplets were captured on screen while watering Copper seedling 10, with a subsequent frame observed                                                   |
| Responsive controls                 | The 390px and 320px layouts had no horizontal overflow; six dock targets measured about 44.66×62px at 320px, and the header fit                             |
| Optional audio control              | The UI changed between muted and enabled states; this does not verify audible playback                                                                      |
| Console                             | Captured logs contained no errors or warnings                                                                                                               |

Phase 2 [desktop](qa/zen-phase2-desktop-1440.jpg) and [mobile](qa/zen-phase2-mobile-390.jpg) screenshots are retained. Native OS reduced motion, directional hover motion, physical touch, full keyboard/focus flow, and real-browser storage/graphics failure injection remain unverified. Unit fixtures cover storage failures. Public hosting access was verified; publication of this revision is pending. Deployed-origin persistence and the active app's external API requirement were outstanding for that Phase 2 revision. Previous evidence below retains its original scope.

## Historical ZenGarden Phase 1 evidence

For that Phase 1 revision, the final `npm run build` passed strict TypeScript and Vite production compilation, and **70 automated tests passed**: 11 new persistence tests and 2 catalog tests alongside the earlier 57 camera/editing/store/legacy cases. New cases cover hydration, empty gardens, transient-state exclusion, write deduplication, invalid saved-data preservation, spatial validation, explicit recovery, quota/blocked reads, unique IDs after restoration, undo/redo persistence, continuous planting, stable catalog identities, and inactive growth metadata. Storage-failure checks use isolated fixtures, not real-browser failure injection.

That revision's live localhost browser QA on port 4196 verified this bounded flow:

| Check                                        | Observed result                                                                                                                                                                     |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Seed tray and continuous planting            | Choosing Golden flower cluster, then clicking the actual canvas twice, increased the count from 6 to 8 while keeping planting mode active and the camera stable                     |
| Existing editing controls                    | After Observe, plant 8 was inspected, rotated 45°, and moved with the position form from Across/Depth 2.4/1.81 to 1.9/1.4                                                           |
| Real reload with an uncommitted preview mode | Starting another seed mode without placing and reloading the page restored eight plants, Observe mode, a closed drawer, disabled Undo/Redo, and the saved-garden restoration notice |
| Exact restored edit                          | Inspecting plant 8 after reload showed Across/Depth 1.9/1.4 and rotation 45°                                                                                                        |
| Undo persistence after restoration           | Against the production build on the same origin, Find an open spot added a ninth instance of the same form; Undo restored eight, and a real reload retained eight                   |
| Mobile layout — 390×844                      | Seed tray and dock were visible; inspecting plant 8 kept the drawer and scene together with Move and Rotate controls visible                                                        |
| Narrow layout — 320×740                      | Document width equalled the 320px viewport with no horizontal overflow                                                                                                              |
| Escape outside the open tray                 | Escape from the scene closed the seed tray and returned focus to Seeds                                                                                                              |
| Final console review                         | No errors or warnings were observed                                                                                                                                                 |

Phase 1 screenshots are retained as [ZenGarden desktop — 1440px](qa/zen-phase1-desktop-1440.jpg) and [ZenGarden mobile — 390px](qa/zen-phase1-mobile-390.jpg). Native operating-system reduced motion, physical touch, real-browser storage-failure injection, and graphics/model failures remain unverified. The checked Escape return does not establish the entire keyboard/focus flow. Localhost checks do not establish deployment-origin persistence or multi-tab behavior. Hosting access and real external API integration were also outstanding for that Phase 1 revision.

## Historical island Phase 2 evidence

Before ZenGarden's dock, persistence, and continuous planting changes, the integrated editor passed 57 tests: 3 camera, 14 editing, 8 island store/data, and 32 legacy cases. A separate temporary jsdom harness passed 9 actual-component checks without a project dependency. Those virtual-DOM checks do not establish real layout or OS behavior.

That preceding revision rendered in live localhost browser QA at 1440×900 and 390×844. The retained [desktop](qa/phase2-desktop-1440.jpg) and [mobile](qa/phase2-mobile-390.jpg) screenshots record that revision. Actual palette-to-canvas planting added a seventh plant; an invalid-edge move preserved it, then a valid move changed Across/Depth from 3.55/1.57 to 2.55/1.83. Rotate 45°, closing to overview, and direct canvas selection of the Coral blossom tree were exercised without observed console errors/warnings.

Those results do not verify the new dock, ghost, continuous mode, autosave, or reload. Real hover, drag discrimination, OS reduced-motion preference, full keyboard/focus flow, physical touch, replacement GLB loading, and injected graphics failures were outside that prior browser pass. Still earlier apothecary API/export/performance records remain in [LEGACY-GARDEN.md](LEGACY-GARDEN.md).
