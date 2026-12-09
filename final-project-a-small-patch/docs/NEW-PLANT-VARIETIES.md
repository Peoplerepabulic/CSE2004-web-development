# Willow, bells and fern — December 9, 2026

The approved three-form study is implemented as plantable, procedural 3D geometry. The palette now contains nine varieties; the starter garden still contains the original six. No raster study image, downloaded model, texture or new package is shipped.

## Forms and rendering

| Variety | Stable catalog ID | Form | Full-growth triangles, excluding pot |
| --- | --- | --- | ---: |
| Mist willow | `mist-willow` | Bent trunk, open branch fans, pendent sage-leaf sprays | 3,920 |
| Ivory bells | `ivory-bells` | Four curved stems, six hollow five-lobed ivory cups, muted golden stamens | 5,192 |
| Feather fern | `feather-fern` | Nine arching feather fronds, paired leaflets, curled fiddlehead, terracotta pot | 2,124 |

Each plant's foliage, stems and flowers merge into one vertex-colored mesh with the existing roughness 0.88, flat-shaded material. The fern reuses the existing pot geometry. Curves, lathes and closed eight-triangle leaflets provide recognizable silhouettes without transparent leaf planes or extra lights. The existing 1.6× presentation multiplier, shadows, wind, spring growth, hover feedback and reduced-motion behavior remain in use. DPR limits and shared motion timing are unchanged.

The former geometry helpers are extracted unchanged into `plantGeometryPrimitives.ts`; `organicPlantGeometry.ts` remains the shared model entry point, including placement ghosts. New builders live in `newPlantGeometry.ts`. Optional GLB replacement slots remain available. Original six models and their colors retain their existing builders.

## Integration and save compatibility

- Catalog additions use new IDs. Existing IDs, scales, footprints, initial positions and plant instances stay unchanged.
- `starter: false` keeps new varieties out of both existing saves and the initial six-plant composition. Users add them from Seeds, the workbench or Almanac.
- No storage key, schema or version change: version 4 remains current; versions 1–3 keep their established migration rules. Canonical placement heights remain 0.18/0.27.
- Seed, sprout, mature and final growth use the same numeric growth field. Willow and fern display **Flourish** for the final stage while retaining the internal `bloom` ID; bells display **Bloom**.
- Watering, rain hydration, planting ghosts, rotation, moving, Undo/Redo, local persistence and JSON import/export use existing shared operations.
- SVG symbols share the existing 64×72 view box and CSS dimensions. The workbench and Almanac derive counts from the catalog. The three existing form filters include the new varieties.

## Validation

`npm run build` passes. `npm test` passes all **210 tests**. New regression coverage includes a fixed pre-expansion six-plant fixture across all four storage versions, all four growth stages for each addition, movement/history, saved restoration, nine-variety JSON round trips, final-stage wording, triangle budgets, and correct inner/outer bell-cup normals. Existing geometry bounds and label-height checks cover the new forms too.

Browser checks used a separate local QA origin and did not replace the public site's garden save:

- Desktop 1440×900: mature silhouettes, plant selection/focus, planting all three varieties, watering, precise movement, rotation, Undo/Redo, refresh restoration and night/rain lighting.
- Mobile 390×844: all nine seed buttons, safe spacing above the Dock, Almanac form filtering, fern details and four-stage counts.
- Simulated no-WebGL: fallback message, workbench planting, watering and clean Undo dismissal. No console errors or warnings observed in these checks.

QA fixtures and WebGL simulation are temporary local files, excluded from source and deployment. Frame-rate benchmarking on physical mobile hardware was not performed.

## Quick verification

1. Open **Seeds** and choose Mist willow, Ivory bells or Feather fern. Click the grass or use **Find an open spot**.
2. Water the seed; it sprouts, then grows through mature and final forms. Willow and fern end at Flourish.
3. Move/rotate a plant, then Undo/Redo. Reload to verify the garden returns.
4. Search each name in **Almanac**; inspect the model in daytime and night/rain, and try the mobile seed tray.
5. Export the garden, import it and Undo the import. Old six-plant saves should retain their original arrangements.
