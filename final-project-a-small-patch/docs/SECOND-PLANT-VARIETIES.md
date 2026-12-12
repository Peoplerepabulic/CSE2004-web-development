# Pine, hydrangea and splitleaf — December 12, 2026

The approved side-by-side low-poly study adds three plantable varieties to the garden, bringing the catalog to twelve. The original six-plant starter layout and all previously saved gardens remain unchanged. New varieties appear in Seeds, the workbench and the searchable/filterable Almanac.

## Approved visual direction

- **Mist pine** (`mist-pine`): a gently bent trunk, staggered asymmetric branches and open blue-green needle tufts. The open crown follows the approved study rather than stacked cone silhouettes.
- **Dusk hydrangea** (`dusk-hydrangea`): dusty blue/lilac four-petal florets form differently sized rounded heads above broad folded sage leaves.
- **Splitleaf** (`splitleaf`): broad leaves with geometric edge cuts and openings on curved stems, a smaller emerging leaf and the existing terracotta pot form.

These are decorative forms, not botanical identifications or real growing instructions. The concept sheet was generated with the built-in imagegen tool and approved before implementation. The implemented plants are original procedural geometry; the generated raster is not loaded by the website. No downloaded models, textures, dependencies or additional lights are introduced.

The concept prompt specified three evenly spaced orthographic plant studies in soft daylight, flat-shaded low-poly geometry, matte roughness around 0.88, and sage/blue-green, dusty blue/lilac and terracotta colors. Pine branches had to remain asymmetric and airy; hydrangea heads had to consist of individual four-petal florets; splitleaf leaves had to have open edge cuts rather than painted marks.

## Integration

`secondPlantGeometry.ts` builds the three forms through the existing single-mesh, vertex-color geometry pipeline. Existing wind, hover feedback, spring growth, shadows, rendering limits, reduced-motion behavior and Magic Mode materials remain in use. The usual 1.6× display multiplier is unchanged. Plant symbols keep the same 64×72 SVG view box and common CSS dimensions.

All three start as seeds, then progress through sprout, mature and final forms. Pine and splitleaf display **Flourish** at the final stage; hydrangea displays **Bloom**. All keep the same internal stage IDs and numeric growth field. Their illustrative full growth times before watering boosts are 180, 110 and 85 active watered seconds respectively.

The additions set `starter: false`. Existing plant IDs, positions, scales, footprints and care behavior are untouched. Storage key and version 4 remain unchanged, including prior migrations. New plants use the same placement validation, move/rotation tools, watering, rain hydration, Undo/Redo, local storage and JSON import/export. The no-WebGL workbench can add and care for them through the existing controls.

## Modified areas

- Catalog and label-height metadata: `plantCatalog.ts`, `plantAppearance.ts`.
- Models and pot color: `secondPlantGeometry.ts`, `organicPlantGeometry.ts`, `GardenPlant.tsx`.
- Seed tray, workbench and Almanac symbols: shared `PlantSymbol.tsx`; shape wording in `PlantDrawer.tsx`.
- Regression coverage: `secondPlantVarieties.test.ts`, existing catalog/bounds assertions in `newPlantVarieties.test.ts` and `organicPlantGeometry.test.ts`.

## Quick check

1. Open **Seeds** and select Mist pine, Dusk hydrangea or Splitleaf. Place it on the lawn or use **Find an open spot**.
2. Water it to see the sprout, then let it grow with moisture. Check all four stages and the mature/final shape difference.
3. Move, rotate or remove a plant; Undo and Redo. Reload to check saved restoration.
4. Search each name and filter its form in **Almanac**. Check mobile tray scrolling and selection.
5. Export and import a mixed garden. Old gardens retain their original plants and arrangements; new plants are not inserted automatically.

## Rendering budget and validation

| Variety | Mature triangles | Final triangles, excluding pot |
| --- | ---: | ---: |
| Mist pine | 1,896 | 3,840 |
| Dusk hydrangea | 2,192 | 5,840 |
| Splitleaf | 968 | 1,280 |

Each model remains below 6,000 triangles and shares the existing vertex-color material. Pine uses the foliage role in Magic Mode so its bark is not misclassified as a glowing blossom. Hydrangea buds have connecting pedicels; the split-leaf openings are real mesh holes with visible front and back surfaces.

The full automated suite passes **230 tests**. Coverage includes a fixed nine-variety version-4 save, all prior save migrations, the unchanged six-plant starter, all twelve varieties together, complete growth/edit/history workflows, one-action Water all, JSON import/export, geometry budgets and label heights. The store catalog-count test was updated for twelve varieties and five potted forms.

Browser review used an isolated local origin and 1440×900 / 390×844 viewports. Checks covered actual model silhouettes and mature/final differences, direct 3D selection, seed tray entries, watering and rotation, Undo/Redo with clean drawer dismissal, reload restoration, Almanac search, daylight/night/rain, Magic Mode, simulated reduced motion and the simulated no-WebGL workbench. The browser console reported no errors or warnings. Final shape refinement was informed by this actual-render review, particularly flower-head coverage, connected buds and the split leaves' viewing angle. Physical mobile frame-rate benchmarking was not performed.

Temporary gallery and fallback/reduced-motion harnesses were removed before the production build; they are not shipped.
