# A Small Patch

An independent 3D native-plant garden studio, created as the first playable slice of a student final project. All interface copy is English. The application collects no email, requires no application account, and keeps saved gardens in the browser. Hosting access is managed separately; the first Sites deployment is a private owner preview, not yet a grader-ready public submission.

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

## Technology

React 19, TypeScript, Vite, Three.js, React Three Fiber and Drei. Lora and DM Sans are locally bundled through Fontsource. The visual direction is a cozy witch’s cultivating room: deep green, old brass, botanical bookplates and warm candlelight. Original procedural 3D props include a ceramic growing vessel, wooden stand, candleholders and herb bottles. Original SVG moon-and-sprig ornaments accompany the interface. See [VISUAL-DIRECTION.md](docs/VISUAL-DIRECTION.md) for the palette and asset inventory. No runtime AI service, paid API, image-generation API, imported 3D model or remotely hosted environment texture is needed.

The user selected the living garden visual concept and then explicitly requested a 3D result; this led to replacing the proposed 2D editor stack with Three.js. This new project does not modify the earlier Forest Park website.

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

Plant traits and links are documented in [BOTANICAL-SOURCES.md](docs/BOTANICAL-SOURCES.md). Mature spread is a species trait, not a prescribed center-to-center planting distance. Scene proportions, ornamental grasses and seasonal forms are illustrations, not a scale plan or a growth/survival forecast. The initial three species concentrate on summer; expanded spring/autumn coverage is future work.

GBIF requests contain the scientific name and fixed Missouri/US filters, never the visitor's precise location or garden. Normal connection metadata can reach the provider. Occurrence counts include observations and specimens and are not abundance or current sightings. No photo scraping, fabricated records, precise sensitive-species map or hidden geolocation.

## Accessibility and performance

Semantic controls, labelled inputs, native dialogs, status messages and focus indicators accompany the scene. Users can add and position plants without dragging. Reduced motion stops the breeze, candle-flame sway, drifting motes and camera damping; offscreen or background-tab scenes stop the shared animation timer. Workshop decorations do not intercept plant-placement or dragging events. Demand rendering and a limited pixel ratio reduce graphics load. The scene uses merged botanical geometry and instanced stones. WebGL failure retains the editor and text export, but the unavailable 3D image cannot be exported.

## Verification for this first slice

- TypeScript check and production build pass.
- 17 model/API tests pass: saved-plan validation, bounds, coverage, condition matching, attribution, denied/corrupt storage, real empty vs malformed API data, HTTP/network failures, timeout and cancellation.
- A live GBIF HTTPS request for purple coneflower/Missouri returned a valid count and specimen record.
- The local server returned HTTP 200.
- Browser automation failed repeatedly during local navigation in the available in-app tool; native-browser fallback was also unreliable. No complete visual, touch, camera-drag, download or mobile-runtime verification is claimed. Responsive CSS and reduced-motion paths are implemented but still need live device testing.

## Next iterations

First verify the live 3D view and editing on desktop/phone; adjust framing and botanical style from actual feedback. Then expand the researched collection to roughly twelve species, improve seasonal variety and interaction polish, add broader browser/accessibility testing, and prepare a public no-login deployment with genuine GitHub commit history before December 16. Do not backdate commits.

AI assisted implementation, original procedural art, debugging and tests. The user chose the concept, art direction and 3D requirement. Sources stay visible in the product and in this repository.
