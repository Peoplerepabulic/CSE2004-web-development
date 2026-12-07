# Organic low-poly plant polish

## Art and interaction

The original six catalog identities now have distinct procedural forms. Curved,
tapered Bezier tubes replace straight stalks. Flattened, cupped lathe profiles
form petals and leaves. Asymmetric, position-deformed faceted crowns retain the
low-poly tree style. The nursery forms are round foliage, copper fern-like
fronds, and a golden succulent-like rosette. These are decorative forms, not
identified botanical species or horticultural claims.

All new geometry is original code; no downloaded models, textures, new image
assets, or dependencies were added. The earlier generated comparison sheet was
art direction, not an asset shipped to the page. Sources consulted for geometry:
[Three.js LatheGeometry](https://threejs.org/docs/pages/LatheGeometry.html) and
[TubeGeometry](https://threejs.org/docs/pages/TubeGeometry.html).

- Plant surfaces use flat shading, zero metalness and roughness 0.88; pots 0.89.
- Existing shadow-casting sun and receiving surfaces remain enabled. Daylight
  fill is less uniform; distant fog follows the selected sky color.
- A shared visual group gives the island a very small, slow vertical float.
  Terrain, structures, plants, raycast plane, watering droplets and rain move
  together. Float eases to zero while editing, inspecting or framing a postcard.
- Foliage has slow phase-offset wind sway; pots remain still during idle wind.
  Existing pointer impulses, watering springs and growth springs are retained.
- At most two butterflies visit fully grown flowers in clear daytime/dusk;
  mobile shows at most one. Existing clouds, rain and night fireflies remain.
- Planting/moving ghosts share the mature plant silhouette, with green/red
  rings and plain-language placement reasons. Preview overlays do not intercept
  pointer input. Nursery icons match the new foliage silhouettes.

## Compatibility and performance

Catalog IDs, labels, kind, initial positions, scale, placement footprints,
growth thresholds, watering rules and optional GLB slots are unchanged. The
persisted envelope remains version 4 under `a-small-patch:zen-garden:v1`.
No save migration or replacement is necessary. Visual float never writes to
the store; its Y-only translation cannot change raycast X/Z placement inputs.

Each mature organic form is one merged vertex-colored mesh rather than a draw
call per leaf. Geometries are built on model/stage changes and owned by R3F,
not rebuilt inside animation frames. Decorative motion pauses outside the
viewport or in hidden tabs. `prefers-reduced-motion` disables float, foliage
wind, butterflies and existing weather loops; growth and watering retain
their immediate-state fallback. Mobile float amplitude is reduced.

## Verification

- 164 tests passed, including finite geometry, vertex budgets, visual bounds,
  legacy catalog footprints and saved partial growth/rotation compatibility.
- Browser checked at 1440 × 900 and 390 × 844.
- Pointer planting added a seventh local test plant; watering advanced it from
  Seed through Sprout/Mature/Bloom. Move preserved its rotation and vitality.
- Reload restored seven plants, the moved coordinates (3.04, 1.83), and 45°
  rotation. Invalid island-edge and occupied-point hints were inspected.
- Night/rain and postcard entry/return remained functional. Browser developer
  logs returned no errors or warnings during this check.
- Reduced-motion and hidden-scene guards were reviewed in code; OS-level
  reduced-motion switching and physical-device performance were not measured.

Screenshot comparisons are visual QA, not a guarantee of identical rendering
across mobile GPUs. The procedural forms remain replaceable via the existing
GLB model slots.
