# Island visual polish — 2026-12-07

The garden keeps its muted sage, terracotta and coral palette, existing low-poly plants, planting plane, camera controls and saved layouts. No dependencies, store schema, history actions, weather API behavior or WebGL fallback were changed.

## Changed files

| File                                       | Change                                                                                                                                                                                                                                                     |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/canvas/islandGeometry.ts`  | Shared 18-point perimeter for closed turf and rock shells. Beveled turf extends from y = 0.18 to -0.24; the closed rock rim at -0.08 overlaps by 0.16. Lower rings vary in height and offset; rock tip is now -3.95 instead of -2.85.                      |
| `src/components/canvas/IslandBase.tsx`     | Uses the shared geometry and original matte vertex-color palette; mounts the small floating stones.                                                                                                                                                        |
| `src/components/canvas/IslandPebbles.tsx`  | Three asymmetric stones, 60 triangles total, no shadows or raycasting. Slow 0.025-unit bob uses the existing island clock. Reduced motion, hidden-page and postcard pauses are preserved.                                                                  |
| `src/components/canvas/cloudGeometry.ts`   | Builds one closed, smoothly joined shell per cloud on mount, without interior overlapping sphere surfaces. 320 triangles per cloud.                                                                                                                        |
| `src/components/canvas/WeatherClouds.tsx`  | Instances the unified cloud shell in one draw call. Uses depth writing, soft edge opacity and the existing weather palette, sightline fading and mobile density limits.                                                                                    |
| `src/components/canvas/scenePalettes.ts`   | Centralizes bounded greenhouse lamp levels and its short light range (4.2 units, quadratic decay). Existing day/weather targets remain unchanged.                                                                                                          |
| `src/components/canvas/GreenhouseLamp.tsx` | Adds subtle shade emissive, retains warm bulb emissive and a soft halo, and places the bulb slightly below the shade. One existing point light, explicitly without shadow casting, smoothly changes from off in clear daylight to warm in rain/dusk/night. |
| `src/components/canvas/Scene.tsx`          | Caps DPR at 1.5 while allowing native values below 1. Retains demand rendering and the existing WebGL fallback.                                                                                                                                            |
| `src/immersive.css`                        | Sound-on foreground is deep green `#284d3c` against sage `#d5e4c9`: 7.11:1 contrast.                                                                                                                                                                       |
| `tests/islandVisuals.test.ts`              | Geometry closure, overlap, 360-direction seam rays, cloud topology/triangle budget and bounded weather-aware lamp regression tests.                                                                                                                        |
| `docs/ISLAND-VISUAL-POLISH.md`             | This implementation and verification record.                                                                                                                                                                                                               |

## Visual acceptance checks

Use **Atmosphere → Manual** to avoid a real-weather refresh changing the test state.

| State                  | What to inspect                                                                                                                                                                                                         |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Daylight · Clear skies | No warm light spill. Turf has a visible bevel and thickness. Rotate through both side views and zoom: the irregular grass/rock seam remains closed. Rock depth and three small stones remain subordinate to the garden. |
| Daylight · Gentle rain | Cool muted clouds have a continuous outer surface without internal sphere rings. The greenhouse lamp softly warms nearby pots, floor and framing. Rain remains fine and translucent.                                    |
| Sunset                 | Warm amber lamp transitions smoothly; coral foliage, sage grass and terracotta rocks retain their identity without a bright yellow wash.                                                                                |
| Night                  | The greenhouse reads as a small warm room against a cool sky. The point light remains local, with no extra shadow map. Cloud silhouettes, existing fireflies and the darker sound-on icon remain readable.              |

Also check 390 × 844 layout, a lower orbit angle, sound on/off, and reduced-motion/postcard pause behavior. The sound-on color is independent of scene lighting.

## Validation and performance

- `npm test`: 183 passing tests, including five new visual geometry/lighting regression tests.
- `npm run build`: TypeScript and production Vite build pass.
- Browser visual inspection: 1440 × 900 across all four atmosphere states and 390 × 844 in night/rain; rotated low side views checked for seams. No browser errors or warnings observed during these checks.
- A temporary, subsequently removed renderer probe sampled approximately 60 FPS after transitions in this desktop browser. The 390 × 844 viewport also sampled approximately 60 FPS; it is a responsive viewport test, **not a physical-phone benchmark**.
- The sampled scenes reported about 21,680–22,568 main-pass triangles and 165–168 main-pass draw calls. These are renderer counters, not total GPU cost including shadow passes.
- Each cloud drops from six 180-triangle puffs (1,080 triangles on desktop; 720 with four puffs on mobile) to 320 triangles. Maximum five-cloud geometry drops from 5,400 to 1,600 triangles, still instanced into a single draw call.
- Turf and rock together use 252 triangles. The three stones add only 60. No texture downloads, postprocessing passes, new shadow-casting lights, extra animation loop, or runtime packages were added.
- DPR is capped at `min(native DPR, 1.5)`, below the requested maximum of 2.

FPS depends on hardware, viewport, browser and the number of planted specimens; the sampling above is not a guarantee for every mobile device or a fully populated garden.
