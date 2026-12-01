# A hedge witch's apothecary at dusk

A Small Patch keeps its native-plant garden planner inside a quiet outdoor apothecary setting. The editable bed remains the center of attention. A low stone boundary, crooked timber, tied herb bundles and one warm window sit behind it; a lantern and candles bring small pools of amber light to the foreground. Cool moonlight separates the plant silhouettes from the blue-green dusk.

The scene is a botanical illustration with working controls. Its magic comes from material, light and composition. The props do not supply medicinal guidance, change plant requirements or forecast wildlife visits.

## Seasonal workbench — Phase 3

The workbench turns the apothecary setting into a clear planning activity: inspect a month, identify a flowering gap or a site conflict, choose a suitable plant, place it and read the changed plan. Six curated Missouri-native profiles now supply both the original procedural plants and the seed-packet library: purple coneflower, wild bergamot, butterfly milkweed, eastern red columbine, New England aster and little bluestem. The original seven-group default is retained.

`GardenReview.tsx` puts a twelve-month flowering strip and monthly reading beneath the same editable 3D preview. Colored marks identify planted species in their typical flowering window; dashes identify gaps. Gap actions only suggest an absent species that flowers then and matches both selected site conditions. The action selects the packet for placement, leaving the user in control of adding the group. A month without a documented option remains a gap.

Coverage is the union of flowering months, not the number of groups, and **12/12 is not a win target**. The checklist requires at least one flowering month in spring (March–May), summer (June–August) and autumn (September–November), with zero light or moisture conflicts. It is a design checklist, not a habitat or ecological score. Winter can rest.

The condition review counts distinct species × condition pairs. Duplicate groups increase the affected-group count without inflating the conflict total. Each cause compares a source-backed plant requirement with the selected setting, links to its Missouri Botanical Garden profile and opens an affected group for review. The save confirmation, saved-version comparison, export dialog, PNG card and text notes share the same coverage/conflict summary. Text notes also retain sources and the individual condition explanations.

`workbench.css` applies a dark seed-packet treatment to the library, with IM Fell English common names, italic scientific names, 68×88 botanical illustrations, twelve bloom marks and mature height. Six packets stay in the document flow; narrow screens use two columns. The journal keeps its readable source-backed facts and the special grass note. `garden-review.css` keeps the seasonal controls distinct from the decorative packet styling. Existing focus indicators, motion controls and reduced-motion behavior remain available.

New England aster uses August–September flowering from the cited species profile. Little bluestem uses August flower onset, while later seed heads and winter structure remain separate from flower coverage; winter stems do not imply flowers or nectar. The six-species collection consequently represents April–September flowering without inventing October–March coverage. See [BOTANICAL-SOURCES.md](BOTANICAL-SOURCES.md) for the research decisions.

The [Phase 3 wireframe](phase3-wireframe.svg) is a self-contained static proposal used to discuss the desktop layout, decision loop and narrow-screen stacking. Its exact arrangement and example counts are illustrative, not a pixel-for-pixel record of the implemented interface. Phase 3 adds procedural plant/icon code and CSS rather than external visual assets or runtime dependencies.

## Entry flow — retained from Phase 2

The arrival sequence remains `intro → cottage → garden`. `IntroOverlay.tsx` uses CSS for a rising moon, printed title and drifting dots. The cover waits for scene readiness plus a 3,500ms minimum display time. Skip, a click on the cover, or Escape removes that minimum wait. Once ready, only the intro cover fades for 600ms. A failed entry preview or a 12-second loading ceiling opens the garden directly with a status message.

`GardenScene.tsx` owns one persistent Canvas, render timer and compositor for the cottage, camera journey and editable garden. The lazy `CottageScene.tsx` module supplies the cottage world and readiness signal, rather than another Canvas. `Cottage.tsx` supplies original procedural walls, roof, chimney, windows, hinged door, path and fence using the existing texture maps. The walls have actual front and rear openings with a short passage between them; camera travel does not pass through a closed facade or substitute a screenshot for the garden.

The door's pointer cue and label complement a real DOM **Enter the garden** button. A shared 5.7-second motion timeline in `entryJourney.ts` drives the door angle, warm light spill and camera pose. The camera approaches the front opening, passes through the cottage and emerges toward the real garden. Motion-off frames preserve elapsed progress, and each resumed frame advances by at most 100ms to avoid catching up a suspended tab in one jump. The welcome heading fades during travel; no DOM black-screen fade covers the change of scene. At arrival, camera, garden and light-rig coordinates are rebased together to retain their relative positions and the planner's existing coordinate system. App receives the completion callback after the arrival frame has rendered.

App then uses an 800ms Web Animations layout transition to settle that same canvas into the editor preview. The fixed entry canvas remains visible while the rest of the garden interface is hidden. Narrow screens center and focus the preview; larger screens focus the garden heading unless the preview also needs centering. Canvas measurement uses untransformed layout dimensions during this transition, and scroll anchoring is disabled during entry and settling to prevent a document-position jump. The entry controls sit above the canvas and retain a keyboard/touch fallback to the door.

The reduced-motion path is **direct entry to the garden**, including a preference change during entry. **Enter without animation** sets the shared pause state and takes the same direct path, leaving garden motion paused until resumed. Hidden entry controls are inert and the hidden garden interface is excluded from the accessibility tree. A fresh reduced-motion load keeps ordinary page focus.

Phase 2 adds no runtime dependencies, texture files or font files. It preserves the plant data, local saves, exports and GBIF behavior. The passage is a minimal route through the cottage; a furnished interior, sound and other garden features are outside this phase.

## Palette and typography

| Role | Current color |
| --- | --- |
| Page background | `#0A1415` |
| Panels | `#13201B`, `#101B19` |
| Primary text | `#E3D4AE` |
| Secondary text | `#AFB6A4` |
| Actions and focus | `#CFB16F`, hover `#E2C58B` |
| Dividers and old brass | `#3C483C`, `#81704D` |
| Scene background and fog | `#101B21` |

IM Fell English, regular and italic, supplies the irregular printed character of headings, botanical names and the exported card. DM Sans, weights 400/500/600, supplies controls and body text. Both are served locally through Fontsource. Their notices are in [IM Fell English's license](../public/licenses/im-fell-english.txt) and [DM Sans's license](../public/licenses/dm-sans.txt).

## Asset inventory

| Asset | Source and implementation |
| --- | --- |
| Moon-and-sprig crest, compact mark, dried-herb and bottle ornaments | Original SVG in `src/WorkshopOrnaments.tsx` |
| Plant forms and illustrated icons | Original procedural geometry and SVG; species identity retained |
| Leaf veins, petal fibers, stem grain and seed stipple | Shared original 256px data-texture atlas in `src/scene/BotanicalSurface.ts` |
| Growing vessel, stand, bottles, candles and lantern | Original Three.js geometry in `src/scene/WorkshopProps.tsx` |
| Low masonry, uneven battens, herb rail and lit window | Original Three.js geometry in `src/scene/HedgeBackdrop.tsx` |
| Cottage, traversable doorways and short passage | Original procedural geometry in `src/scene/Cottage.tsx`; shared camera/door timeline in `src/scene/entryJourney.ts` |
| Soil surface | [Forest Ground 04](https://polyhaven.com/a/forest_ground_04), Rob Tuytel and Rico Cilliers, CC0 |
| Weathered timber surface | [Wood Planks Grey](https://polyhaven.com/a/wood_planks_grey), Rob Tuytel, CC0 |
| Rough masonry surface | [Old Stone Wall](https://polyhaven.com/a/old_stone_wall), Charlotte Baglioni, CC0 |
| Fireflies and restrained bloom | Original shader points and Three.js postprocessing in `src/scene/DuskEffects.tsx` |
| Moon-and-sprig favicon | Original `public/favicon.svg` |

The three Poly Haven sets comprise nine WebPs in `public/textures`: `{soil,wood,stone}-{albedo,normal,arm}.webp`. Albedo maps are 1024×1024; normal and ARM maps are 512×512. Their combined delivered size is **1,852,768 bytes**. The [provenance manifest](../public/licenses/polyhaven-textures.md) records the official metadata and download URLs, authors, CC0 license, source and output hashes, dimensions, byte counts and conversion settings.

Albedo is sRGB. OpenGL normal maps and ARM maps are non-color data; ARM stores ambient occlusion in red, roughness in green and metallic in blue. The material loader uses a separate AO coordinate channel and caps anisotropy at four. Surface tint, tiling and normal strength are scene choices; the delivered maps have no painted lighting or hue changes. Each map loads independently, leaving a flat material available if an optional file fails.

No external GLB models, generated raster artwork or remotely loaded environment map is used. The supplied Witch Cottage and Apothecary pack informed asset research, but its geometry was not imported; the crooked props and lantern remain original geometry.

## Light, fog and motion

The renderer uses ACES filmic tone mapping and sRGB output. A cool directional light provides the main silhouette and shadows, while warm window, lantern and candle lights add local accents. `FogExp2` uses color `#101B21` and density `0.047` to soften distance without replacing the editable scene with a background image.

Fireflies use one points geometry with 160 particles above 700px viewport width and 48 at 700px or below. Seeded positions keep their arrangement stable. The shader animates drift and glow through `uTime`; its uniforms also clone `THREE.UniformsLib.fog`, paired with Three.js fog shader chunks so the custom material participates in exponential fog. The particles do not receive pointer events.

On compatible devices, `DuskCompositor` runs a render pass, restrained `UnrealBloomPass` and an output pass. Bloom strength is `0.32`, radius `0.58` and threshold `1.05`. It checks for renderable floating-point targets and framebuffer completeness; initialization or rendering failure switches to direct scene rendering. This keeps bloom optional. The canvas pixel ratio is capped at 1.5, while the compositor is capped at 1 below 700px and 1.25 otherwise.

The existing demand-rendered loop invalidates at 24fps while motion is enabled. Pause, reduced motion, an offscreen scene or a hidden browser tab stops that animation timer. Firefly time and candle/plant movement stop; camera damping is disabled. Plant changes and direct camera interactions can still request frames. These are implemented behaviors, with device-level verification tracked below.

## Preserved behavior and interpretation

Phase 3 preserves the original profiles and adds three source-linked species, while retaining editing controls, GBIF request behavior, the persistent entry Canvas and the `small-patch:plan:v1` saved-plan fields. The added seasonal-interest and bloom-note fields belong to species metadata, not new required save fields. Existing saved gardens remain readable. Month changes illustrate typical flowering periods rather than real-time growth. Scene dimensions and mature spread values remain distinct from a planting-distance guarantee.

Decorations are excluded from raycasting so they do not intercept placement or dragging. DOM controls continue to provide alternatives to precise canvas interaction. Missing texture maps, unavailable bloom and a full WebGL failure have separate fallback paths; without WebGL, the plant list, editing, seasons, saving and text export remain available, while a 3D image export is unavailable.

## Verification status

### Current Phase 3 revision — 1 December 2026

Final verification limit: a browser-tool timeout prevented a fresh production-preview screenshot after the last two CSS adjustments (a 44px minimum planting-action height and a separate tablet grid position for the bluestem note). Those adjustments passed the final build and source review; the desktop/mobile interaction and image-generation evidence below predates those two small changes. Physical touch and native download delivery remain unverified.

The production build and TypeScript passed, along with all **32 tests**. Eight new seasonal-review cases cover duplicate placements, source-linked condition causes, empty plans, the three-season aim, seed heads versus flowers, condition-compatible gap suggestions, old/new saves and text-note summaries. The 24 existing model/API and entry-path cases remain included.

Desktop functional checks at 1440px width increased flowering coverage from 4/12 to 6/12 months by following the spring-gap workflow; month readings and source links were exercised. Dry soil produced one condition conflict, then part sun produced two; undo cleared the changes and their warnings. A ten-group plan contained all six species. January displayed seasonal structure but counted zero flowers. A live little bluestem GBIF request returned 563 Missouri records and a six-record sample at the time of testing; those counts are observations of that response, not fixed application data.

At 390×844, the document remained 390px wide with no horizontal overflow. The twelve month buttons formed a 6×2 grid, each approximately 50.3×59.4px. All six packets used two 157.4px columns and 68×88 botanical illustrations. An isolated port-4181 fixture simulated an initial reduced-motion preference and verified direct garden entry, no entry sequence and a disabled breeze control. This verifies the preference branch, not a native operating-system setting or physical touch interaction.

Intercepting the native download anchor captured an actual 1400×1200 PNG for visual inspection. All six common and scientific names fit alongside the 6/12-month, zero-conflict summary. Inspection images are retained in `../a-small-patch-qa/phase3/`, including `export-card-verified.jpg` and the mobile packet capture. Native operating-system file delivery is not verified: the download-listener tool timed out, with no application console errors observed in that check. Automated tests also cover the text-note summary, species sources and cited condition causes.

No new runtime dependencies or external visual assets were added. Current bundle sizes have not been measured here. The Phase 2 performance and browser results below are dated historical evidence, not measurements of this new revision.

### Prior Phase 2 revision — 30 November 2026

These checks describe the persistent-entry revision before the Phase 3 seasonal workbench:

The production build and TypeScript passed, along with all **24 tests**: the 17 existing model/API cases and seven entry-path cases. Those new cases cover the captured starting pose, clearance through both door openings, continuous finite travel, coordinate rebasing, pause/resume, invalid deltas and terminal completion.

At 1440×1000, clicking the actual 3D door produced a continuous flight through the passage into the real garden; keyframe screenshots documented the route. At 390×844, keyboard Enter completed the same journey with a 390px document width and no horizontal overflow. After centering, the preview was focused and fully visible at approximately y=211.8–631.8px. Add/undo changed 7 groups to 8 and back to 7; GBIF returned 1,033 matching records and a six-record sample. Normal entry checks reported no console errors or warnings.

An isolated browser fixture on port 4181 used a MutationObserver to verify exactly one Canvas mount across the full journey. Simulating `document.hidden` midflight preserved identical screenshot bytes for approximately 15 seconds; restoring visibility resumed and completed the journey with that same Canvas. **Enter without animation**, invoked midflight, entered immediately with shared motion paused. Simulated `matchMedia` preferences verified both an initially reduced-motion visit and a preference change during flight. These are explicit fixture checks, not native operating-system or actual background-tab tests.

A named plan was saved with keyboard activation and restored after refresh on the isolated origin. Download interception captured an actual 1400×1100 garden PNG, which was visually inspected. The browser's `WEBGL_lose_context` extension then forced context loss: the Canvas unmounted, a readable fallback appeared, image export showed its unavailable warning without producing a PNG, and text-note download handoff still generated. Operating-system file delivery was not verified.

Measured with gzip level 6, genuine built JavaScript totals **361,948 bytes** versus Phase 1's **361,176** (+772). Static entry plus React vendor totals **87,624 bytes** versus **87,361** (+263); the lazy cottage chunk is **7,871 bytes**. macOS `._` metadata files are excluded. No runtime dependencies or asset files were added. Physical touch/camera gestures, native motion settings, real background-tab behavior and operating-system download delivery remain outside the completed checks.

### Earlier dusk-scene and asset checks — 28 November 2026

The nine converted textures have been visually inspected and checked against the recorded dimensions, sizes and hashes. The local font imports and rendering paths above have been inspected in source. These checks do not establish browser performance, touch behavior or export appearance.

Before the entry-flow change, the dusk garden was inspected in the browser at 1440×1050 and 390×844 on 28 November 2026. Moonlit plants, warm light pools, local surface textures and the mobile framing rendered correctly, with no horizontal mobile overflow. Adding a planting group, undoing it, changing months, pausing motion, opening field notes and loading real GBIF records were exercised. A fresh mobile preview tab reported no console errors or warnings. Screenshots are saved in `../a-small-patch-qa/` beside the project.

For that dusk-scene revision, TypeScript, the production build and all 17 model/API tests passed. Physical touch/camera gestures, reduced-motion device behavior, forced graphics/texture failures and PNG appearance were not verified in that pass. Its download-event automation timed out. The [README verification tables](../README.md#verification-status) distinguish that earlier scope from the Phase 1 results below and retain the hosting-access limitation.

### Prior Phase 1 revision — 30 November 2026 (`c15cebf`)

Phase 1 entry passed the production build, TypeScript and all 17 existing tests. Desktop 1440×1000 and mobile 390×844 screenshots were captured and inspected. Automatic intro completion, Skip, the actual 3D door click and keyboard entry were exercised. Door hover displayed “Open the door” with a pointer cursor. Checks found one Canvas after scene loading and focus on `garden-title` after entry. The real **Enter without animation** button also reached the garden with shared motion paused, one loaded Canvas and no errors or warnings in that check. Add/undo worked, and GBIF loaded 1,033 matching records.

Two checks used explicit browser fixtures: overriding `matchMedia` verified the reduced-motion direct-entry branch, and intercepting the download captured an actual 1400×1100 garden PNG for visual inspection. These establish branch behavior and image generation; they do not verify the operating-system motion setting or delivery to the user's downloads folder. A named plan was also saved and restored on an isolated preview origin using port 4181.

That earlier entry revision added 46,451 source bytes, with no new assets or dependencies. Total JavaScript grew from 350,518 to 361,176 gzip bytes (+10,658); static entry plus React vendor grew from 85,833 to 87,361 (+1,528). The increase remains within the approximately 80 KB gzip allowance.

In Phase 1, App tracked visible elapsed time so door-transition timers could pause in a hidden tab and resume their remaining delays on return. That earlier timer path was source-reviewed, but was not exercised in a background-tab browser check; Phase 2 replaces it with the shared camera/door timeline. At that revision, forced loading/graphics failures, native reduced-motion settings, physical touch/camera gestures and operating-system download delivery remained unverified. The historical Phase 2 checks above superseded only the cases explicitly exercised again.
