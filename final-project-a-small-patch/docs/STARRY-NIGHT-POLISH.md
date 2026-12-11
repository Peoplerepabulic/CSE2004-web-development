# Terrain polish and Starry Night — December 11, 2026

## Part A — terrain and consistency

- The greenhouse terrace sits 0.76 units above the low lawn. A 72-sector, 40-ring surface retains the original 18-sided watertight outline; exact barycentric sampling grounds plants, preview ghosts, camera targets, path stones and fence posts. Greenhouse and nursery foundations stay level; saved coordinates remain canonical.
- Meadow tufts and tiny flowers are distributed across both sides of the island, in two instanced draw calls. Distant islands have seven-sided tapered rock undersides and time/weather tinting. Ordinary night stars are denser, brighter and size-varied, hidden during daylight.
- Seed diamonds and their gold rings are larger. White diamonds become yellow in magic mode and disappear at sprout as before.
- New plant/move operations reject the mailbox, sign, greenhouse, stepping stones, rocks and rear fence. Old layouts on newly blocked decorative footprints can still load/export. Greenhouse and entrance meshes stop clicks through to grass; nursery and flowerbed ground remain plantable. A placement clears its old pointer preview before committing, avoiding contradictory success/occupied hints.
- Manual atmosphere inherits the currently displayed live time/weather. Clear-night shortcuts use the moon icon. The sign's back repeats its sprout motif.
- Reduced-motion rain retains a static sample, including in postcards. Captures use the live renderer's tone mapping and color pipeline, synchronously resizing/restoring its drawing buffer before the browser paints. This avoids an offscreen render target brightening the exported sky or lamp. PNG previews and captions describe the same captured scene.

## Part B — reversible Starry Night

A square inline-SVG toggle layers transient `magicMode` over the existing atmosphere; it does not enter persisted v4 data, undo history or exported JSON. The weather API, rain hydration and manual choices continue underneath it.

- One WebGL sky shader: three slow vortices, flowing bands, ten halo orbs and a crescent. Viewport-correct proportions work on narrow canvases and both postcard formats; sRGB conversion keeps export colors consistent.
- `GardenMaterial` preserves original material inputs and applies palette remapping through a uniform: cobalt/violet foliage, yellow blooms, dark coral-tree silhouette, pale path stones, blue-violet rocks and warm greenhouse windows. The existing lamp supplies local warm light; no new shadow-casting light is added.
- One cached 512 × 512 procedural canvas texture supplies curved blue-green lawn strokes. No new raster downloads, models, dependencies or species.
- Reduced motion freezes sky time and halos, retains static rain, and keeps the existing plant-motion suppression. Hidden/inactive scenes pause. No per-frame texture generation, geometry creation or vortex/orb allocations.
- The toggle has `aria-pressed`, tooltip, keyboard focus, active border and a disabled explanation when WebGL is unavailable. Magic-specific text surfaces remain legible even with Night underneath.

## Validation

- Production TypeScript/Vite build; 220 passing automated tests. New coverage checks transient magic state/storage writes, underlying live weather, manual inheritance, complete editing/history/import/export/reload cycles in both modes, prop rejection and legacy layout compatibility.
- Geometry checks include terrain raycast agreement, 0.6–0.9 elevation difference, seated foundation corners, grounded stone vertices, closed mesh topology and 360° seam rays.
- Browser: desktop 1440 × 900 and phone 390 × 844; normal and magic scene rendering, back-side meadow/sign, blocked mailbox/sign/greenhouse clicks, planting feedback, enlarged seed, watering/Undo and clean drawer removal.
- Actual Open-Meteo response continued updating beneath magic; switching back to Manual selected the inherited conditions. Synthetic live-night/rain state is also covered by the store tests.
- Magic rain postcard preview contained the vortices, yellow windows and visible rain. Reduced-motion QA showed sky time fixed at `0.000` and no continuing render loop after settling; static rain remained exportable.
- Temporary browser diagnostics observed approximately 59–60 renders/second for the six-plant magic/rain scene at DPR 1.5 on this machine, with 197 draw calls and about 32k triangles in the compact viewport. This is a local observation, not a guarantee for every device. DPR remains capped at 1.5; no new dependency or shadow light.
- Forced no-WebGL browser test: magic disabled, fallback planting via Find an open spot, Water all and two Undo operations worked. No console errors/warnings observed in the normal and magic rendering checks.
- The temporary QA page and diagnostics component were removed before the final build. No save-format changes; existing nine plants, growth, move, watering, audio, weather, history and import/export retained.
