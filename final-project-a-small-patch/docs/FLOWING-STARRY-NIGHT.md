# Flowing Starry Night — Round 3

Implemented and checked on December 11, 2026.

## Scope and preservation

No dependencies, plant varieties, save version, persisted fields, routes or core tools were added. The nine-variety catalog, canonical saved positions, plant/water/growth/move operations, undo/redo, import/export, manual and live weather, sound, postcard capture and no-WebGL workbench remain in place. Round 2 plant, ground, glasshouse and fog palette constants are unchanged. Magic Mode is still transient and outside undo history. The optional coral-canopy stretch was deliberately omitted to keep its existing hit proxy and Observe framing.

The conditional `threejs-aaa-graphics-builder` skill was not installed in this environment. The shader is an original implementation; no Shadertoy code was copied.

## Painting and rendering

The sole new visual asset is `public/textures/starry-night-sky.jpg`: 2048 × 1450 JPEG, approximately 813 KiB. See `public/licenses/starry-night.md` for the exact public-domain scan, historical revision and crop. No generated substitute or extra image assets are used. The cypress and village are physically outside the crop.

A WebGL backdrop preserves the original brushwork. Aspect-correct cover mapping and overscan prevent stretched strokes or exposed texture edges. A 32-second periodic two-stage noise warp streams primarily sideways, with less than 2% horizontal and 0.6% vertical UV displacement. A small luminance pulse affects bright warm areas. Upper and lower fades join the existing cobalt background; the lower-right hill vanishes into the fade. Distant 3D silhouettes sit lower and blend gently into the painting in Magic Mode to leave the painted moon visible. One texture sample per fragment; no extra render pass or lights.

The painting loads on first Magic Mode use. Until success, including a failed request, the original Round 2 procedural shader remains visible. The two skies never render together. Reduced motion, background tabs and an inactive scene stop the painting clock. Postcards render the same shader in the same renderer. The exact requested credit appears in the Plant almanac footer with a source link.

Magic waterfall colors now transition to blue-violet and pale-yellow foam/spray. Stone and rock roles use darker blue-grey tones with height-based strata shading. Turning magic off restores the original materials and weather palette.

## Grounding and feedback

The greenhouse terrace reaches 1.38 above the world origin, roughly 1.2 above the low front lawn. Its narrower footprint leaves a visible slope; the nursery remains a lower intermediate terrace. A closed stone foundation and six descending steps have flat tops and terrain-sampled buried undersides. The nursery foundation also follows the ground. Fence posts embed into individually sampled ground; mailbox and sign use their own heights. Path stones embed at their bottom vertices, and the flowerbed surface reuses the lawn's actual triangles instead of bridging the slope with a broad cylinder cap. Plants retain the existing exact terrain adapter; saved Y coordinates are unchanged. New planting avoids the enlarged stair footprint, while legacy layout validation continues to accept existing saves.

Normal night uses 230 desktop / 110 narrow-layout screen-space stars, depth-tested behind the island. The crescent is bounded inside the frame and does not enlarge or leave the frame when orbiting or zooming. Its aspect-correct radius avoids distortion.

The single live-region status expires after 2.8 seconds. Repeated identical rejections restart that timer; replacements cancel the previous expiry. Invalid cursor previews use color only, so they cannot duplicate the rejection text. The larger amber seed diamond has a dark ring and a subtle bob, freezes for reduced motion, disappears at sprout and remains omitted from postcards.

## Validation evidence

- Production TypeScript/Vite build passed; 223 automated tests passed, including exact terrain raycasts, buried foundations, watertight shell topology, camera-independent moon boundaries, status expiry/replacement, save compatibility, magic-mode history isolation, growth, weather, care and import/export tests.
- Desktop 1440 × 900 and narrow layout 390 × 844 inspected. These are desktop-browser viewport checks, not physical-phone benchmarks.
- Rotated through front, side and rear views: greenhouse plinth, stairs, nursery deck, mailbox/sign and downhill fence meet the surface; the high terrace is visibly distinct from the low lawn.
- Actual painting loaded; brushstroke positions changed between shader clock 5.532 and 13.533 seconds while remaining recognizable.
- Magic + rain: approximately 60 fps, 202 draws and 39,668 triangles at DPR 1 in the local test browser. Narrow layout: approximately 60 fps and 36,399 triangles. Production DPR cap remains 1.5. Performance varies by hardware.
- Reduced-motion harness: painting clock remained 0.000 across repeated observations and opening the almanac; rain and other continuous effects remained static. No continuously running sky render loop.
- Failed-image harness: deliberately redirected the painting request to a missing image; `StarryNightFallback` remained visible, including with rain. No black scene or application error boundary.
- Actual generated PNG Blob preview contained the painting and blue-violet waterfall, with the expected Starry Night caption and no HUD.
- Daytime seed was clearly amber; watering advanced Seed to Sprout. Undo removed the selected new plant and closed the drawer cleanly; Redo restored it.
- Rejection on the mailbox showed exactly one matching message; it disappeared automatically. Subsequent invalid placements replaced the message.
- Real weather fetched St. Louis conditions successfully while Magic Mode stayed active. Returning to manual retained current weather; magic off returned to normal colors.
- Forced no-WebGL mode kept the workbench available. Water all hydrated six plants; a single Undo restored the previous moisture.
- Temporary QA page and rendering diagnostics were removed before the release build. Expected failures in the deliberately broken test harness were isolated from the shipped app.

## Changed source files

- Sky: `StarrySky.tsx`, `starrySkyShaders.ts`, `SkyBackdrop.tsx`, `data/skyLife.ts`.
- Surface colors and marker: `GardenMaterial.tsx`, `IslandWaterfall.tsx`, `IslandBase.tsx`, `SeedMarker.tsx`.
- Ground: `data/gardenTerrain.ts`, `groundedGeometry.ts`, `zones/GreenhouseZone.tsx`, `zones/NurseryZone.tsx`, `zones/WelcomeZone.tsx`, `zones/FlowerbedsZone.tsx`, `data/gardenEditing.ts`.
- Feedback: `store/useGardenStore.ts`, `data/gardenStatus.ts`, `hooks/useGardenStatusExpiry.ts`, `GardenInteractions.tsx`, `PlantInstance.tsx`, `App.tsx`, `immersive.css`.
- Attribution: `ui/PlantAlmanac.tsx`, `almanac.css`, the texture and its license note.
- Tests: `gardenTerrain.test.ts`, `islandVisuals.test.ts`, `skyLife.test.ts`, `gardenStatus.test.ts`.

Canvas paths above are under `src/components/canvas/`; other source paths are under `src/`. Built `dist/` files are synchronized with the GitHub mirror for publication.
