# A Small Patch

An independent 3D native-plant garden studio set beside a hedge witch's apothecary at dusk. This is a playable student final project with an English interface. The application collects no email, requires no application account, and keeps saved gardens in the browser. Hosting access is separate from application accounts and must be verified before classroom submission.

## Current scope

The Missouri collection contains three researched species: purple coneflower, wild bergamot, and butterfly milkweed. Seven editable planting groups open the scene; up to eighteen are supported. Each group contains original procedural 3D stems, leaves and flowers. This is real Three.js geometry, not a flat screenshot or pre-rendered video.

- Rotate the camera in Look around mode; select and move groups in Arrange mode.
- Choose a species and click the bed, or use Add to an open spot.
- Use DOM position sliders and the full plant list as alternatives to precise canvas interaction.
- Undo/redo, rename, delete and turn a planting group.
- Preview April–October and see typical flowering coverage.
- Check light/moisture compatibility without inventing ecological scores.
- Save locally; compare the current design with the saved version; restore it with undo available.
- Download a scene card or attributed text notes.
- Load public species-specific Missouri records from the GBIF external API, with loading, empty, cancellation, timeout and retry/error states.

## Entry flow — Phase 1

Visitors arrive through a short CSS moon-and-title intro, a procedural 3D cottage, and then the existing garden. The intro waits for both the cottage's readiness signal and a 3.5-second minimum before fading out over 600ms. Clicking the overlay or its real Skip button removes the minimum wait; it still waits for readiness. A failed cottage preview or a 12-second loading ceiling leads directly to the garden with a status message.

The cottage door and the real **Enter the garden** button start the same sequence: approximately one second to open the door and brighten its light, a 300ms hold, a 700ms fade, then a 600ms reveal of the garden. Only one 3D Canvas is mounted at a time. Garden code is preloaded during the door animation, while the existing garden state stays in App throughout.

Reduced motion goes directly to the garden. **Enter without animation** sets the shared pause state and also enters directly, leaving garden motion paused until resumed. Focus moves from Skip to Enter and then to the garden heading; covered cottage controls are inert. The entry uses the existing fonts, textures and firefly component, with no new runtime dependencies or visual asset files. Entry-specific browser and build verification is recorded separately below.

## Technology

React 19, TypeScript, Vite, Three.js, React Three Fiber and Drei. IM Fell English supplies worn, book-like titles and botanical names; DM Sans keeps controls and longer text readable. Both are bundled locally through Fontsource, with licenses in [public/licenses](public/licenses/).

Cool dusk light and exponential fog surround a warm window, a lantern, candles, crooked timber and hanging herbs. Original procedural geometry supplies the plants and props. Three genuine Poly Haven CC0 materials add soil, weathered wood and rough masonry: nine locally served WebP maps total **1,852,768 bytes**, with 1024px albedo and 512px normal/ARM maps. The [texture provenance manifest](public/licenses/polyhaven-textures.md) records authors, exact download URLs, transformations, sizes and SHA-256 hashes.

The scene includes 160 shader fireflies on wider screens and 48 at viewport widths of 700px or less. A Three.js compositor adds restrained bloom when supported; direct rendering remains available without it. See [VISUAL-DIRECTION.md](docs/VISUAL-DIRECTION.md) for the composition, rendering paths and asset inventory. Fonts and visual assets are local; no runtime AI service, paid visual API or imported 3D model is required. This project does not modify the earlier Forest Park website.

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

Plant traits and links are documented in [BOTANICAL-SOURCES.md](docs/BOTANICAL-SOURCES.md). The dusk restyle preserves the three species, their researched traits, bloom windows, saved-plan schema and GBIF behavior. Mature spread is a species trait, not a prescribed center-to-center planting distance. Scene proportions, ornamental grasses and seasonal forms are illustrations, not a scale plan or a growth/survival forecast. The initial three species concentrate on summer; expanded spring/autumn coverage is future work. Bottles, dried herbs and fireflies are decorative and add no medicinal claims or ecological predictions.

GBIF requests contain the scientific name and fixed Missouri/US filters, never the visitor's precise location or garden. Normal connection metadata can reach the provider. Occurrence counts include observations and specimens and are not abundance or current sightings. No photo scraping, fabricated records, precise sensitive-species map or hidden geolocation.

## Accessibility and performance

Semantic controls, labelled inputs, native dialogs, status messages and focus indicators accompany the scene. Users can add and position plants without dragging. The motion control and reduced-motion preference freeze the breeze, candle sway and firefly animation and disable camera damping. Offscreen or background-tab scenes stop the shared animation timer. Decorations do not intercept plant placement or dragging.

The canvas renders on demand, with a 24fps invalidation timer while motion is enabled and a device pixel ratio capped at 1.5. Bloom uses a lower pixel ratio, capped at 1 below 700px and 1.25 otherwise. Botanical geometry is merged, stones are instanced, and the plant surface atlas is shared. Individual missing texture maps fall back to flat material properties without suspending the garden. Unsupported or failed HDR compositing falls back to direct rendering. Full WebGL failure retains the editor and text export, but the unavailable 3D image cannot be exported.

## Verification status

Documentation and asset checks on 28 November 2026:

- All nine delivered WebPs were opened and visually inspected; dimensions, byte counts and SHA-256 hashes match the manifest, and their combined size is below 2 MB.
- Source inspection confirms local font imports, the 160/48 firefly budget, FogExp2 shader uniforms, motion gating, texture fallbacks and the compositor's direct-rendering fallback. This does not establish device behavior.

Observed Phase 1 entry-flow checks:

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

The entry adds **46,451 bytes of source** and no new asset files or runtime dependencies. Total built JavaScript is **361,176 gzip bytes**, compared with 350,518 before entry: **+10,658 bytes**. The static entry plus React vendor is **87,361 gzip bytes**, compared with 85,833: **+1,528 bytes**. Both increases are below the approximately 80 KB gzip allowance.

Hook order, transitions, timer cleanup, focus targets and retained garden state were also reviewed in source. Background-tab pause/resume, forced loading/graphics failures, native operating-system reduced-motion behavior, physical touch/camera gestures and operating-system download delivery remain outside the completed Phase 1 checks.

Observed dusk-scene release checks on 28 November 2026, **before the entry-flow change**:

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

Complete the release checks above, then expand the researched collection to roughly twelve species and improve spring/autumn coverage. Further work includes broader browser and accessibility testing and a public no-login submission with genuine GitHub commit history before December 16. Do not backdate commits.

AI assisted implementation, original procedural art, debugging and tests. The user chose the concept, dusk apothecary direction and 3D requirement. Poly Haven contributors supplied the CC0 surface materials. Sources stay visible in the product and in this repository.
