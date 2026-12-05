> Historical documentation, archived 5 December 2026. This records the earlier Missouri native-plant planner and its revision-specific checks. It does not describe the active island garden. The former application is recoverable at Git commit `daffee1b6e65c5fe24d8e133ae7ec35aa7bcfe83`; it is not available through a legacy route. See the [current README](../README.md) and [island garden scope](ISLAND-GARDEN.md). Relative documentation links below have been adjusted for this archive location.

# A Small Patch

An independent 3D native-plant garden studio set beside a hedge witch's apothecary at dusk. This is a playable student final project with an English interface. The application collects no email, requires no application account, and keeps saved gardens in the browser. Hosting access is separate from application accounts and must be verified before classroom submission.

## Current scope

The Missouri collection contains six curated, source-linked species: purple coneflower, wild bergamot, butterfly milkweed, eastern red columbine, New England aster and little bluestem. Seven editable planting groups from the original three species still open the scene; up to eighteen groups are supported. Each group contains original procedural 3D stems, leaves and flowers or grass forms. This is real Three.js geometry, not a flat screenshot or pre-rendered video.

- Rotate the camera in Look around mode; select and move groups in Arrange mode.
- Choose a species and click the bed, or use Add to an open spot.
- Use DOM position sliders and the full plant list as alternatives to precise canvas interaction.
- Undo/redo, rename, delete and turn a planting group.
- Preview all twelve months, inspect flowering gaps and choose a compatible plant to extend the plan's season.
- Review light/moisture conflicts with a plain-language cause, affected-group count and botanical source.
- Save locally; compare the current design with the saved version; restore it with undo available.
- Keep the same coverage/conflict summary in the save confirmation, saved-version comparison, PNG scene card and attributed text notes.
- Load public species-specific Missouri records from the GBIF external API, with loading, empty, cancellation, timeout and retry/error states.

## Seasonal workbench — Phase 3

The core loop is **inspect a month → understand its flowers or gap → choose a suitable species → place it → review the changed plan**. Each month button shows which planted species typically flower then. Gap suggestions include only species not already planted that flower in that month and match the selected light and soil moisture. Choosing a suggestion prepares it for placement; it does not add a group automatically. Months with no documented option stay honest gaps.

The planning aim is at least one flowering month in each of spring (March–May), summer (June–August) and autumn (September–November), with zero light or moisture conflicts. This is a design checklist, not an ecological score. **Twelve flowering months is not the target; winter can rest.** Coverage counts the union of typical flowering months, so repeated groups cannot increase the number of covered months. The current six-species collection can represent April–September flowering.

Conflicts count each distinct **species × condition** pair once. Two milkweed groups in part sun create one light conflict affecting two groups; a species with unsuitable light and moisture creates two conflicts. Each explanation names the selected condition and the source-backed requirement, links to the Missouri Botanical Garden profile and offers a way to review an affected group.

The seed-packet library keeps common and scientific names, twelve small bloom marks, mature height and a consistent botanical illustration. The plant journal retains researched traits and source links. The [Phase 3 wireframe](phase3-wireframe.svg) is a self-contained static design proposal, not an exact screenshot of the finished interface.

## Entry flow — retained from Phase 2

Visitors arrive through a short CSS moon-and-title intro, a procedural 3D cottage, and then the existing garden. The intro still waits for both readiness and a 3.5-second minimum before fading out over 600ms. Clicking the cover or its real Skip button removes the minimum wait. A failed preview or a 12-second loading ceiling leads directly to the garden with a status message.

Phase 2 keeps the entry and editable garden in one persistent Canvas. The door and the real **Enter the garden** button start a continuous camera journey through the cottage's actual front opening, a short passage and rear opening, toward the real garden. Door opening, warm light spill and camera travel follow the same motion clock. The cottage is lazy-loaded; the existing garden controls and state remain in App. There is no timed black-screen transition between scenes.

After the camera arrives, the same canvas settles into the editor's preview area over 800ms. The welcome heading fades during travel. The garden interface is hidden until arrival; its planner actions, saved state, exports and GBIF features remain unchanged.

Reduced motion goes directly to the garden, including a preference change during entry. **Enter without animation** sets the shared pause state and enters directly; garden motion stays paused until resumed. Focus moves from Skip to Enter. After animated entry, narrow screens center and focus the preview; larger screens focus the garden heading unless the preview also needs centering. Covered entry controls are inert and the hidden planner is excluded from the accessibility tree. No new runtime dependencies, textures or fonts are added for Phase 2.

## Technology

React 19, TypeScript, Vite, Three.js, React Three Fiber and Drei. IM Fell English supplies worn, book-like titles and botanical names; DM Sans keeps controls and longer text readable. Both are bundled locally through Fontsource, with licenses in [public/licenses](../public/licenses/).

Cool dusk light and exponential fog surround a warm window, a lantern, candles, crooked timber and hanging herbs. Original procedural geometry supplies the plants and props. Three genuine Poly Haven CC0 materials add soil, weathered wood and rough masonry: nine locally served WebP maps total **1,852,768 bytes**, with 1024px albedo and 512px normal/ARM maps. The [texture provenance manifest](../public/licenses/polyhaven-textures.md) records authors, exact download URLs, transformations, sizes and SHA-256 hashes.

The scene includes 160 shader fireflies on wider screens and 48 at viewport widths of 700px or less. A Three.js compositor adds restrained bloom when supported; direct rendering remains available without it. See [VISUAL-DIRECTION.md](VISUAL-DIRECTION.md) for the composition, rendering paths and asset inventory. Fonts and visual assets are local; no runtime AI service, paid visual API or imported 3D model is required. This project does not modify the earlier Forest Park website.

## Development

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

Vite uses relative production asset paths. `dist/` is a static site that can be hosted under a GitHub Pages subdirectory. Verify the actual Pages URL and access before classroom submission. The tracked Sites manifest identifies this independent preview site; do not copy the older Forest Park identity.

## Data and interpretation

Plant traits and links are documented in [BOTANICAL-SOURCES.md](BOTANICAL-SOURCES.md). Phase 3 preserves the original three profiles and adds three researched species without changing the saved-plan fields or the `small-patch:plan:v1` storage key. Existing saved gardens remain readable. GBIF still uses the selected scientific name with the same request, cancellation and error handling.

New England aster uses the cited species profile's August–September flowering window; October dates from named cultivars are not transferred to it. Little bluestem uses August flower onset conservatively and lists seed heads and seasonal structure separately through winter. Those winter forms do not count as flowers or establish nectar availability. All dates describe typical source windows, not a flowering forecast.

Mature spread is a species trait, not a prescribed center-to-center planting distance. Scene proportions, grass forms and seasonal states are illustrations, not a scale plan or a growth/survival forecast. Bottles, dried herbs and fireflies are decorative and add no medicinal claims or ecological predictions.

GBIF requests contain the scientific name and fixed Missouri/US filters, never the visitor's precise location or garden. Normal connection metadata can reach the provider. Occurrence counts include observations and specimens and are not abundance or current sightings. No photo scraping, fabricated records, precise sensitive-species map or hidden geolocation.

## Accessibility and performance

Semantic controls, labelled inputs, native dialogs, status messages and focus indicators accompany the scene. Users can add and position plants without dragging. The motion control and reduced-motion preference freeze the breeze, candle sway and firefly animation and disable camera damping. Offscreen or background-tab scenes stop the shared animation timer. Decorations do not intercept plant placement or dragging.

The canvas renders on demand, with a 24fps invalidation timer while motion is enabled and a device pixel ratio capped at 1.5. Bloom uses a lower pixel ratio, capped at 1 below 700px and 1.25 otherwise. Botanical geometry is merged, stones are instanced, and the plant surface atlas is shared. Individual missing texture maps fall back to flat material properties without suspending the garden. Unsupported or failed HDR compositing falls back to direct rendering. Full WebGL failure retains the editor and text export, but the unavailable 3D image cannot be exported.

## Verification status

### Current Phase 3 revision — 1 December 2026

Final verification limit: a browser-tool timeout prevented a fresh production-preview screenshot after the last two CSS adjustments (a 44px minimum planting-action height and a separate tablet grid position for the bluestem note). Those adjustments passed the final build and source review; the desktop/mobile interaction and image-generation evidence below predates those two small changes. Physical touch and native download delivery remain unverified.

| Check | Observed result |
| --- | --- |
| Build and tests | Production build and TypeScript passed; all **32 tests** passed, including eight new seasonal-review cases alongside the 24 existing model/API and entry-path cases |
| Flowering gap workflow — desktop | At 1440px width, following the spring-gap suggestion and placing columbine increased coverage from 4/12 to 6/12 months; month readings and source links were exercised |
| Explainable conflicts — desktop | Changing soil to dry produced one conflict; changing light to part sun produced two. Undo cleared the changes and their conflicts |
| Expanded collection — desktop | All six species were represented in a ten-group plan; January retained winter structure while counting zero flowers |
| Live GBIF — desktop | Little bluestem returned 563 matching Missouri records and a six-record sample at the time of the check |
| Mobile layout | At 390×844, document width remained 390px with no horizontal overflow. Twelve month buttons formed a 6×2 grid at about 50.3×59.4px each; the six packets used two 157.4px columns with consistent 68×88 illustrations |
| Reduced motion — simulated initial preference | An isolated browser fixture on port 4181 went directly to the garden with no entry sequence and a disabled breeze control |
| PNG generation — intercepted download | A 1400×1200 garden PNG was generated and visually inspected; all six common/scientific names and the 6/12-month, zero-conflict summary fit |

The mobile packet and export-card inspection images are retained in `../a-small-patch-qa/phase3/`. Download interception verifies image generation and appearance, not native operating-system file delivery. The download-listener tool timed out; no application console errors were observed in that check. Physical touch/camera gestures and native operating-system motion preferences were not tested in this Phase 3 pass.

Source review confirms the retained persistent Canvas entry, motion preferences, existing editing controls and v1 save format. Text notes include the seasonal summary, the checklist result, species sources and cited condition causes; automated tests cover these contents. No new runtime dependencies or external visual assets were added. Phase 3 bundle sizes have not been measured here; the Phase 2 measurements below are historical.

### Prior Phase 2 revision — 30 November 2026

The following observations and bundle sizes describe the Phase 2 revision, before the six-species seasonal workbench:

| Check | Observed result |
| --- | --- |
| Build and tests | Production build and TypeScript passed; all **24 tests** passed: 17 existing model/API cases and seven entry-path cases |
| Desktop journey | At 1440×1000, the actual 3D door click started continuous camera travel; keyframe screenshots showed the approach, passage and arrival in the real garden |
| Mobile keyboard entry | At 390×844, keyboard Enter completed the journey; document width remained 390px, and the preview was centered, focused and fully visible at approximately y=211.8–631.8px |
| Persistent Canvas — browser fixture | A MutationObserver on the isolated port-4181 preview recorded exactly one Canvas mount throughout the full flight |
| Pause/resume — simulated visibility | A fixture changed `document.hidden` during flight. Screenshot bytes remained identical for approximately 15 seconds; restoring visibility resumed and completed the journey with the same single Canvas |
| Enter without animation | Invoked during flight, the real button entered the garden immediately with shared motion paused and one Canvas |
| Reduced motion — simulated preference | Fixture overrides of `matchMedia` verified both a reduced-motion initial load and a preference change during flight; both went directly to the garden |
| Existing garden behavior | Add and undo changed 7 groups to 8 and back to 7; GBIF returned 1,033 matching records and a six-record sample; normal entry checks reported no console errors or warnings |
| Local save/restore | A named plan was saved using keyboard activation of Save and restored after refreshing the isolated preview origin |
| PNG generation — intercepted download | An actual 1400×1100 garden PNG was generated, captured and visually inspected; operating-system file delivery was not verified |
| Forced WebGL context loss | The browser's `WEBGL_lose_context` extension unmounted the Canvas and showed a readable fallback. Image export reported unavailability and produced no PNG; text-note download handoff still generated successfully |

At that revision, JavaScript totaled **361,948 gzip bytes**, compared with **361,176** for Phase 1: **+772 bytes**. The static entry plus React vendor totaled **87,624 bytes**, compared with **87,361**: **+263 bytes**. The lazy cottage chunk was **7,871 bytes**. These measurements use gzip level 6 on genuine JavaScript files, excluding macOS `._` metadata files. Phase 2 added no asset files or runtime dependencies.

Visibility and reduced-motion checks used explicit browser fixtures. They verify the application's branches, not actual background-tab lifecycle or native operating-system preferences. Physical touch/camera gestures and operating-system download delivery remained unverified in that pass. All revision-specific results below are also historical evidence.

### Earlier asset inspection — 28 November 2026

Documentation and asset checks:

- All nine delivered WebPs were opened and visually inspected; dimensions, byte counts and SHA-256 hashes match the manifest, and their combined size is below 2 MB.
- Source inspection confirms local font imports, the 160/48 firefly budget, FogExp2 shader uniforms, motion gating, texture fallbacks and the compositor's direct-rendering fallback. This does not establish device behavior.

### Prior Phase 1 revision — 30 November 2026 (`c15cebf`)

The following checks and sizes describe the earlier two-scene, timed-fade implementation:

| Check | Result |
| --- | --- |
| Build and tests | Production build passed, including TypeScript; all 17 existing tests passed |
| Desktop and mobile presentation | Screenshots captured and inspected at 1440×1000 and 390×844 |
| Intro and entry | Automatic intro completion, Skip, a click on the actual 3D door and keyboard entry were exercised; door hover showed “Open the door” and a pointer cursor |
| Scene ownership and focus | One Canvas after each scene loaded; entry transferred focus to `garden-title` |
| Enter without animation | The real button removed the entry shell, focused the garden heading and left shared motion paused; one Canvas after lazy loading and no errors or warnings in that check |
| Garden features | Add and undo worked after entry; GBIF returned 1,033 matching records |
| Reduced-motion branch — simulated | A browser fixture overrode `matchMedia` to request reduced motion and verified direct garden entry; the operating-system setting was not changed |
| Local save/restore | A named plan was saved and restored on an isolated preview origin using port 4181 |
| PNG generation — intercepted download | The application generated an actual 1400×1100 garden PNG, which was captured and visually inspected using fixture download interception; operating-system file delivery was not verified |

That Phase 1 revision added **46,451 bytes of source** and no new asset files or runtime dependencies. Total built JavaScript was **361,176 gzip bytes**, compared with 350,518 before entry: **+10,658 bytes**. The static entry plus React vendor was **87,361 gzip bytes**, compared with 85,833: **+1,528 bytes**. Both increases were below the approximately 80 KB gzip allowance.

Hook order, transitions, timer cleanup, focus targets and retained garden state were also reviewed in source. Background-tab pause/resume, forced loading/graphics failures, native operating-system reduced-motion behavior, physical touch/camera gestures and operating-system download delivery remain outside the completed Phase 1 checks.

### Prior dusk-scene release — 28 November 2026

Observed checks **before either entry-flow change**:

| Check | Status |
| --- | --- |
| TypeScript, production build and model/API tests after the dusk changes | Passed; 17 tests, 0 failures |
| Desktop framing and materials | Live 3D scene inspected at 1440×1050; full-page screenshot saved |
| Planting and seasons | Add-to-open-spot increased 7 groups to 8; undo restored 7; September showed 2 flowering groups; July restored 7; pause/resume control and field-notes dialog verified |
| Mobile layout | Live 3D scene and labels inspected at 390×844; document width equals 390px; no horizontal overflow; full-page screenshot saved. Physical touch/camera dragging is not yet tested |
| GBIF | Live mobile dialog loaded 1,033 matching records and a six-record sample; no errors or warnings in the fresh preview tab |
| Local storage | Model tests cover round-trip and blocked/corrupt storage; browser save/restore was not repeated during this visual change |
| PNG/text exports | Export dialog opened. The browser download-event tool timed out; the downloaded file and appearance remain unverified |
| Reduced motion, missing-map, HDR and WebGL fallbacks | Implemented and source-reviewed; forced-failure/device tests remain outstanding |
| Content preservation | AST comparison found unchanged interface text, links and accessibility attributes; plant data, model, API and SEO files are unchanged |
| Hosting access | Existing owner-private preview audience is preserved. Public no-login grader access is a separate release task |

Screenshots are retained beside the project in `../a-small-patch-qa/`. A stale Vite transform cache initially served an interim component; restarting the preview server resolved it. The final inspected scene rendered normally.

## Next iterations

Strengthen the six-species planning loop through broader browser and accessibility testing, including physical touch and native download delivery. The release still needs verified public no-login access and genuine GitHub commit history before December 16. Keep any future species expansion source-led; more plants or longer bloom claims are not substitutes for a clear, working prototype. Do not backdate commits.

AI assisted implementation, original procedural art, debugging and tests. The user chose the concept, dusk apothecary direction and 3D requirement. Poly Haven contributors supplied the CC0 surface materials. Sources stay visible in the product and in this repository.
