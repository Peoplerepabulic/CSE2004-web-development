# A Small Patch — A little garden in the sky

A quiet, interactive 3D garden: plant something, give it water, and make a small place your own. A floating island, gentle soundscape and optional real-world weather turn a planting sandbox into a place to spend a few unhurried minutes.

**[Visit the garden](https://a-small-patch-qw.liqiwei152.chatgpt.site/)** · **[GitHub source](https://github.com/Peoplerepabulic/CSE2004-web-development/tree/main/final-project-a-small-patch)**

No account, email address or GPS permission is required. The interface is in English.

## Try it in a minute

1. Open **Seeds**. Browse **All**, **Trees**, **Flowers** or **Foliage**, then choose a plant.
2. Select a clear patch of grass, or use **Find an open spot**. A translucent preview shows where planting is allowed.
3. Choose **Water** and select your new seed. Its first watering turns it into a sprout; moist plants keep growing while the garden is open.
4. Use the time-and-weather button to open **Atmosphere**, then choose **Real weather** to follow a city. The adjacent rain button toggles manual rain without opening the panel.
5. Explore **Plants** for precise editing and JSON export/import, or **Postcard** to frame and download a PNG.

A small, dismissible first-use guide sits near the tool dock and keeps the center of the scene clear. Reopen it with **Garden options → Planting tips**. The same menu contains **Reset view** and, on smaller screens, **Almanac** and **Postcard**. Its local preference is separate from garden saves; existing saved gardens are not reset or automatically taken through a tutorial.

## What you can make

The garden supports up to **24 placed plants**, chosen from **12 decorative varieties**:

| Trees | Flowers | Potted foliage |
| --- | --- | --- |
| Coral blossom tree | Golden flower cluster | Sage coinleaf |
| Mist willow | Violet flower spires | Copper sprig |
| Mist pine | Ivory bells | Golden rosette |
| | Dusk hydrangea | Feather fern |
| | | Splitleaf |

- Plant continuously, inspect a plant with a smooth camera focus, move it, rotate it, or remove it. The workbench offers numeric position fields; the separate almanac supports search and form filters.
- Follow four growth stages: **Seed → Sprout → Mature → Bloom** (or **Flourish** for the newer non-flowering forms). Water individual plants or use **Water all**.
- Undo and Redo layout changes, including a single reversible **Water all** or garden import. Up to 30 history snapshots are kept during the session.
- Choose Daylight, Sunset or Night, with Clear skies or Gentle rain. Clouds drift, rain falls, the waterfall swells in rain, and the greenhouse glows after dark.
- Enable sound for waterfall ambience, occasional daytime birds, night owl calls, rain and watering effects. All are synthesized locally with Web Audio, controlled by the same mute/volume controls, and paused in hidden tabs. Sound starts muted and requires a user gesture.
- Try **Magic Mode** for a cobalt-and-gold garden beneath a gently flowing, credited *Starry Night* sky. Turn it off to return to the normal low-saturation palette.
- Make a named landscape or square postcard. Preview the actual generated image before downloading; UI controls are omitted from the PNG.

Plant shapes and growth times are illustrative, not botanical identifications or gardening advice. Plants never die, and there is no penalty for returning later.

## External API: weather that changes the garden

The app calls **Open-Meteo's current-weather and geocoding APIs**. A selected city's daylight and sunset, cloud cover and precipitation drive the scene's lighting, clouds and rain. Rain gradually replenishes plant moisture. This integration changes the garden itself rather than merely displaying a weather widget.

St. Louis is the initial city; visitors can search for another city without sharing a device location. The panel displays provider conditions, Celsius temperature, cloud cover, location-local sample time, and Open-Meteo/GeoNames attribution. Snow, fog and hail are labelled without claiming a matching simulation.

Requests have timeout and cancellation handling, a short refresh cooldown, and automatic refresh every 15 minutes while the page is visible. Failed, offline or expired results fall back to the retained manual atmosphere; manual controls remain available. Live reports are not persisted as current weather. See [the API contract and failure handling](docs/REAL-WEATHER.md).

The garden layout, plant simulation, audio and PNG generation run locally. Only city searches and weather requests require the external data services; neither garden files nor postcards are uploaded.

## Saving, compatibility and accessibility

Garden state uses the unchanged `a-small-patch:zen-garden:v1` LocalStorage key and **version 4** envelope. Versions 1–3 are validated and migrated in memory. Newly added varieties do not get inserted into existing saves, and the original six-plant starter is unchanged.

Saved fields include placements, rotation, growth, moisture, selected seed, manual time/weather, atmosphere mode and chosen city. Reload starts in Observe with fresh Undo/Redo history; camera position, transient panels, live reports, Magic Mode and audio preferences are not restored. The first-use guide preference is stored separately and does not modify this schema.

Use **Export garden** for a portable JSON backup. **Import garden** validates the file and creates one undoable change. Storage failures leave editing available with an unsaved/recovery notice; malformed saves remain untouched until explicit replacement. Saves belong to this browser origin and device, so another browser or clearing browser data does not retain them.

The workbench supports keyboard planting, watering and arrangement. If WebGL or the 3D bundle is unavailable, it remains usable with **Find an open spot**, numeric positions and **Water all**, plus a preview retry action. PNG postcards require a working renderer. Reduced-motion preferences stop continuous scenery effects and shorten camera/UI transitions; the care simulation still progresses. Smaller viewports use fewer visual effects, and renderer DPR is capped at 1.5.

Watering adds 0.22 growth and fills moisture, with a 1.5-second per-plant cooldown. Moist plants also grow over 60–180 active seconds depending on the variety. Dry plants pause; hidden tabs and time away do not advance growth. Layout Undo preserves surviving plants' current care state. See [growth and persistence details](docs/ISLAND-GARDEN.md) and [interaction guarantees](docs/UX-INTERACTION-POLISH.md).

## Run locally

Use Node 20.19+ or 22.12+ with npm.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

The build runs TypeScript and Vite, producing `dist/` with relative asset paths. The stack is React 19, TypeScript, Vite 7, Three.js, React Three Fiber 9, Drei 10, Zustand 5, Tailwind CSS 4, Framer Motion and React Spring for Three.js.

Plant and island meshes are procedural. The current UI uses locally bundled [DM Sans](public/licenses/dm-sans.txt). The painted sky's public-domain source, crop and attribution are documented in [its license note](public/licenses/starry-night.md). The approved plant concept study and geometry budgets are recorded in [the latest plant revision](docs/SECOND-PLANT-VARIETIES.md).

## Verification

### December 15, 2026 · Framing and tools

The overview fits the greenhouse and floating rock around the controls. Portrait phones retain the original horizontal field of view. Postcards use their own projection, independent of the dock. The seed tray adapts to short screens with compact horizontal cards and hides the first-use prompt while open. The changes use the existing save format.

Two small floating gardens flank the overview. A pine, stones, rosettes and trailing leaves share one 384-triangle mesh, with no added lights, textures or shadows. They follow the sky color and drift on separate 19- and 27-second cycles. Reduced motion stops the drift. They are scenery only and never accept plants or intercept taps.

All **250 tests** passed after the framing changes. The scenery update adds four checks for the geometry budget, independent movement, moon clearance and framing inside the landscape and square postcard borders. Both passes use the same storage keys and plant identifiers.

### December 14, 2026 · Pre-submission checks

The production build and **247 tests** pass. Six new tests cover touch release order, interrupted taps, pinches, drags, non-primary input, and losing the 3D preview during postcard mode. To run the same suite without the tsx command-line server, use `node --import tsx --test tests/*.test.ts`.

- **Mobile editing** • Short landscape screens place the controls beside the garden. At 568 × 320 the planting canvas now measures 374 × 188 pixels. The seed tray, weather and workbench scroll within their available space. Keyboard focus returns to a visible control when panels close.
- **Compatibility** • An isolated Chromium session loaded a seven-plant garden created by the previous release. Plant IDs, varieties, positions and rotations matched. Undo and Redo worked with WebGL enabled and disabled. The storage key, schema and migration code are unchanged.
- **Browser checks** • Tested ten viewport sizes from 320 × 568 to 1440 × 900, including three short landscape sizes. Checked HTML with html-validate and ran axe-core against the main interaction states. Verified real weather, simulated a network failure, tested a lost WebGL context and generated a 1200 × 800 postcard preview. No app errors or warnings were captured during the final production-bundle checks.
- **Scope** • The browser checks used the production assets in a separate local session. The touch sequences were simulated. Physical phones, Firefox and Safari still need independent device checks. Automated accessibility scans cover only part of WCAG.

### Earlier checks

The **2026-12-13 discovery polish** passes the production TypeScript/Vite build and **241 automated tests**. Eleven new guide tests cover existing/blocked storage, save isolation, successful planting and watering, Water all, Undo/removal and false progression from rain, import or Redo. The existing suite covers legacy-save migration, mixed-variety import/export, growth, history, weather lifecycle, placement validation and geometry budgets.

Browser checks covered 1440×900, 1024×768, 390×844 and 320×640 layouts, all category counts, the complete guide, dismiss/replay/reload, Undo/Redo, a real St. Louis weather response, focus restoration and postcard UI hiding. A temporary local harness verified the unavailable-weather label and no-WebGL planting/Water all; it was removed before the final build. The final production preview had no console errors or warnings. See [discovery behavior and validation](docs/DISCOVERY-POLISH.md).

Earlier [plant validation](docs/SECOND-PLANT-VARIETIES.md#rendering-budget-and-validation), [weather tests](docs/REAL-WEATHER.md#verification--2026-12-06) and [painted-sky/postcard checks](docs/FLOWING-STARRY-NIGHT.md#validation-evidence) remain historical evidence. Mobile dimensions here mean browser viewport checks, not a physical-phone frame-rate benchmark. Physical touch and listening checks on every audio device have not been performed.

## Project history

This repository also retains the earlier native-plant/apothecary experiment as unimported source, with no active legacy route. Its GBIF integration is not the current app's external-API feature. [Legacy notes](docs/LEGACY-GARDEN.md) and [visual direction history](docs/VISUAL-DIRECTION.md) preserve that development process.
