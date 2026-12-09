# Garden polish, December 2026

Each completed feature is committed separately to the existing course repository. Production assets are refreshed in a final release commit; the deployed Sites version is published from the same source.

## Compact mobile layout

- Secondary controls move into a keyboard-accessible Garden options menu on narrow screens; desktop controls remain inline.
- A nonempty garden gets a compact one-line introduction. Undoing the first new planting does not reopen the introduction during the session.
- The mobile camera uses the clear rectangle between instructions and the dock, retaining normal full-frame postcard capture.
- Status messages get a readable surface and a separate row above the save indicator.
- Checked 390 × 844, 390 × 654 and 1440 × 900 layouts, seed selection, atmosphere panel and Escape dismissal. Production build passed; no browser errors observed.

## Planting and watering feedback

New placements have a short spring entrance and a single instanced soil puff (6 particles on small canvases, 10 on desktop). The transient event is excluded from saves and cleared by Undo, Redo and import. Existing/restored plants do not replay it. Water droplets, the optional chime and the spring response share a 320 ms impact timing; chimes replace pending voices and hover velocity is bounded. Reduced-motion mode suppresses the decorative feedback.

Validation: production build; 185 unit tests, including transient history/export and delayed/cancelled audio; browser planting through Find an open spot, watering and Undo with a cleanly removed drawer; no browser warnings/errors.

## Individual plants

A stable hash of each existing placement ID gives slightly different proportions, orientation and sway phases, staying within the existing planting footprint. No random values or new save fields are introduced. The three potted forms are now named Sage coinleaf, Copper sprig and Golden rosette; their descriptions and almanac category match their established silhouettes and shared SVG illustrations. Catalog IDs remain unchanged.

Validation: build and 187 unit tests, including deterministic bounds and export/import preservation. Existing four growth stages and geometry remain shared across the garden, preview and palette.

## Root contact and greenhouse details

A single instanced draw adds soft contact shading beneath living plants, without extra lights or shadow maps. Glass is less opaque and more matte; the greenhouse table has three subtly different wooden boards, and a small low-poly watering can rests inside the non-plantable room. Existing lamp behavior is retained.

Validation: build; desktop 1440 × 900 inspection in clear daylight, gentle rain, sunset and night. Glass reveals the interior, the night lamp warms the table/floor, and the browser reports no warnings or shader errors.

## Personal postcards

Postcards now support a garden name, local date and current scene atmosphere, with landscape (1200 × 800) and square (1000 × 1000) presets. A temporary render target uses the garden's responsive camera framing for the chosen image proportions, then releases its GPU resources and restores the live renderer. The actual composed PNG is shown before download; changing the name/format clears the stale preview. Back to framing and Return to garden remain available.

Validation: build; 189 tests, including caption/layout bounds. Both PNG formats generated and downloaded through the browser; inspected the actual landscape file for color, readable metadata, correct orientation, full island and absence of UI. Mobile 390 × 844 preview, edit and return flow checked. The browser's download-event listener timed out; downloading the already-generated image link succeeded for both formats.

## Recoverable 3D preview

The fallback now offers Retry 3D preview beside the workbench and watering controls. Retrying recreates the lazy scene and error boundary while keeping the editor store mounted, including selection, plants, weather and Undo/Redo. Successful recovery returns keyboard focus to the garden. A failed retry keeps the same usable fallback; it never loops automatically or clears storage.

Validation: build and 190 tests, including graphics loss → retry → recovery → loss with unchanged layout, selection, weather, export and history, followed by a successful Undo.

## Quiet butterfly visits

The existing one-or-two butterflies now approach a living bloom, rest for a few seconds with slower wing movement, and drift away. Landing follows the flower tip, instance proportions, rotation and wind rather than a generic height. Rain, night and reduced motion still suppress these visitors. No new models, lights or particles were added.

Validation: build and 191 tests, including continuous bounded approach/rest/departure timing. Final browser checks covered plant names across the workbench/almanac, short-screen layout, rain audio running state, and return to gardening. After a transient preview-unavailable state during viewport changes, the scene returned without a page reload and the workbench retained all six plants. No browser warnings/errors were reported.

## Release verification

Final production build and all 191 tests pass after correcting the butterfly tip's TypeScript tuple conversion. No framework, dependency, save-schema, API-provider, or hosting-audience changes. Production assets are refreshed together in the release commit. Browser checks are functional/visual checks on this machine, not a claim of measured FPS or physical-device testing. Reduced motion and hidden-tab policies remain in place.

## Scenery composition and inspection — December 9

Broad shallow mounds rise at most 0.33 units above the original lawn. Vertex colors, a curved stone path, a low rock cluster and instanced meadow cover break up the open areas. The closed turf skirt and overlapping rock rim remain watertight. Plants, ghosts, water bursts, rain rings, contact shadows and butterfly visits use the rendered triangles' barycentric height. Saved coordinates remain canonical; no migration or new save fields. Decorations yield to occupied planting spots.

Instanced grass, flowers, roots, edge leaves and small crystals complement three planted satellite rocks. The backdrop uses batched near/far clouds, Points stars, a procedural crescent and two static fog-tinted islands. No new assets, dependencies, dynamic lights or shadow maps. Small canvases reduce instance counts. Reduced motion and hidden-page policies still apply.

The explicit idle threshold is 120 seconds, followed by a 2.4-second smooth return. Pointer, wheel and keyboard input restart the timer. Selecting a plant, editing or framing a postcard prevents automatic return; growth never retargets the camera. Visual-only seed markers disappear at sprout. Separate invisible trunk/canopy volumes improve picking. Live weather disables manual shortcuts with an accessible explanation. Initial HTML and the lazy scene display a loading title. The sign has a leaf on its back.

Canvas no longer mounts a fallback child. WebGL2 creation is checked before scene mounting, and the temporary probe context is released. Actual failure/context loss retains the existing retry and workbench fallback.

Validation:

- Production build and 195 tests, including terrain/raycast agreement, 360-degree seam checks, unchanged legacy coordinates, camera eligibility and duration, growth without camera retargeting, and blocked/thrown context creation.
- Desktop 1440 × 900 and mobile viewports 390 × 844 / 390 × 654; daylight, rain, sunset, night and low-angle inspection. First-click canopy selection and several minutes of uninterrupted plant inspection.
- Surface planting, visible seed marker then sprout, Water all, move, remove, Undo/Redo, almanac, JSON export/import and import Undo. Actual Open-Meteo response and disabled quick-weather controls in live mode.
- Downloaded a real 1200 × 800 landscape PNG. A local-only harness blocked WebGL: fallback, Water all and workbench remained usable. Healthy accessibility tree contains no unavailable-preview message.
- A non-shipping sampler observed approximately 60 browser frames/second with rain at desktop and mobile sizes; p95 frame intervals approximately 16.8–17.7 ms. PNG generation briefly slowed the sample window. These are measurements on this machine, not GPU timings or physical-phone benchmarks.

The temporary QA harness lives outside the repository and is not deployed. Gameplay, save version, weather provider, audio, Undo/Redo and postcard formats are preserved.

Final checks: after keyboard orbiting to a low view, the idle test returned to the overview without input (observed after 463 seconds; the transition implementation is fixed at 2.4 seconds). In the separate reduced-motion harness, daylight rain rendered a static scene without rain particles, floating motion or daytime moon/stars. No console warnings/errors were reported. Temporary viewport overrides were reset.

## Weather-responsive island waterfall — December 9

A narrow spring between Flowerbeds and Garden entrance curls over the front rim and falls below the rock into a fading veil and fine droplets. The stream has an oval cross-section, so it remains visible while orbiting. Muted blue-green water follows daylight, sunset and night palettes. Four small bank stones frame the source; rim grass and one hanging root yield to the mouth. The existing watertight turf and rock geometry are unchanged.

Both manual and live rain use the existing effective weather state: width increases by 55%, flow speed by 42%, and spray becomes fuller, with a damped transition back to normal flow. UV ripples travel downstream; the shared garden clock pauses motion for reduced motion and inactive scenes. The waterfall moves with the island, appears in postcards and never intercepts planting clicks. There are no new save fields, dependencies, assets, lights, audio behaviors or shadow maps. The effect adds three draw batches, 720 water triangles, four low-poly stones and at most 30 instanced drops (14 on small canvases).

Validation: production build and all 197 tests pass. New checks cover downhill geometry, placement outside the planting area, grounded stream origin, outward-facing sides, triangle budget and rain flow parameters. Desktop 1440 × 900 and mobile 390 × 844 visual checks covered clear skies, rain, night and orbiting. A temporary local harness observed the actual shader values: clear flow advanced 1.000 unit/second at width 1.000, rain 1.420 at width 1.550, and reduced-motion rain held flow at 0.000 with width 1.550. Blocked WebGL still offered the workbench and Water all; watering remained a single undoable action. No browser warnings or shader errors were observed. The QA harness is outside the repository and is not published; these checks are not physical-device FPS benchmarks.

## Waterfall soundscape, sky birds and raised moon — December 9

The existing sound switch and master volume now control soft waterfall noise, occasional original synthesized bird calls, rain and watering chimes together. Waterfall gain rises by 55% in rain, using the same effective weather state as the visible stream, with a gentle fade. Dusk and night keep a quieter waterfall; birds rest outside clear daylight. Two short stereo phrases have shaped envelopes and pitch bends, separated by 10–17-second gaps. At most one bird source is scheduled. Rain, night, mute, zero volume, hidden tabs and disposal cancel pending calls; watering/Undo cancel only watering chimes. Audio still requires an explicit enable gesture and keeps the existing retry/error flow. No downloaded recordings, new dependencies or media assets are used.

Two or three small low-poly bird silhouettes cross the distant daytime sky for about 11 seconds every 38 seconds, alternating direction. A single instanced draw uses 18 triangles at most, with subtle wing motion and entry/exit fades. Birds are absent during rain, dusk/night and reduced motion. Their clock follows the existing scene visibility policy. The moon is centered above the greenhouse ridge in the default desktop and portrait views, with its existing weather fade and crescent material retained.

Validation: production build and 202 tests pass. Added coverage checks sparse audio scheduling, stale ended events, rain/night/visibility/mute cleanup, separate watering cancellation, weather volume ramps, flight timing and projected moon placement. Desktop 1440 × 900 and mobile 390 × 844 checks confirmed the raised moon and readable controls; the flight path was lowered to clear the desktop toolbar. A local-only harness measured actual Web Audio output (approximately 0.0046 RMS in clear daylight and 0.0136 with rain at 40% master volume), observed the waterfall bus transition from 0.800 to 1.240, and confirmed the context closed on mute. Clear-day bird draw calls occurred, stopped during rain, and stayed at zero with reduced motion. No console warnings/errors were observed. These signal checks do not measure perceived loudness or physical-device performance. Garden editing, saves, Undo/Redo, fallback and postcard behavior are unchanged.
