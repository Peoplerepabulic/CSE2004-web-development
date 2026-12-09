# Garden polish, December 2026

Each completed feature is committed separately to the existing course repository. Production assets are refreshed in a final release commit; the deployed Sites version is published from the same source.

## Compact mobile layout

- Secondary controls move into a keyboard-accessible Garden options menu on narrow screens; desktop controls remain inline.
- A nonempty garden gets a compact one-line introduction. Undoing the first new planting does not reopen the introduction during the session.
- The mobile camera uses the clear rectangle between instructions and the dock, retaining normal full-frame postcard capture.
- Status messages get a readable surface and a separate row above the save indicator.
- Checked 390 × 844, 390 × 654 and 1440 × 900 layouts, seed selection, atmosphere panel and Escape dismissal. Production build passed; no browser errors observed.

## Planting and watering feedback

New placements have a short spring entrance and a single instanced soil puff (6 particles on small canvases, 10 on desktop). The transient event is excluded from saves and cleared by Undo, Redo and import. Existing/restored plants do not replay it. Water droplets, the optional chime and the spring response share a 320 ms impact timing; chimes replace pending voices and hover velocity is bounded. Reduced-motion mode suppresses the decorative feedback.

Validation: production build; 185 unit tests, including transient history/export and delayed/cancelled audio; browser planting through Find an open spot, watering and Undo with a cleanly removed drawer; no browser warnings/errors.

## Individual plants

A stable hash of each existing placement ID gives slightly different proportions, orientation and sway phases, staying within the existing planting footprint. No random values or new save fields are introduced. The three potted forms are now named Sage coinleaf, Copper sprig and Golden rosette; their descriptions and almanac category match their established silhouettes and shared SVG illustrations. Catalog IDs remain unchanged.

Validation: build and 187 unit tests, including deterministic bounds and export/import preservation. Existing four growth stages and geometry remain shared across the garden, preview and palette.

## Root contact and greenhouse details

A single instanced draw adds soft contact shading beneath living plants, without extra lights or shadow maps. Glass is less opaque and more matte; the greenhouse table has three subtly different wooden boards, and a small low-poly watering can rests inside the non-plantable room. Existing lamp behavior is retained.

Validation: build; desktop 1440 × 900 inspection in clear daylight, gentle rain, sunset and night. Glass reveals the interior, the night lamp warms the table/floor, and the browser reports no warnings or shader errors.

## Personal postcards

Postcards now support a garden name, local date and current scene atmosphere, with landscape (1200 × 800) and square (1000 × 1000) presets. A temporary render target uses the garden's responsive camera framing for the chosen image proportions, then releases its GPU resources and restores the live renderer. The actual composed PNG is shown before download; changing the name/format clears the stale preview. Back to framing and Return to garden remain available.

Validation: build; 189 tests, including caption/layout bounds. Both PNG formats generated and downloaded through the browser; inspected the actual landscape file for color, readable metadata, correct orientation, full island and absence of UI. Mobile 390 × 844 preview, edit and return flow checked. The browser's download-event listener timed out; downloading the already-generated image link succeeded for both formats.

## Recoverable 3D preview

The fallback now offers Retry 3D preview beside the workbench and watering controls. Retrying recreates the lazy scene and error boundary while keeping the editor store mounted, including selection, plants, weather and Undo/Redo. Successful recovery returns keyboard focus to the garden. A failed retry keeps the same usable fallback; it never loops automatically or clears storage.

Validation: build and 190 tests, including graphics loss → retry → recovery → loss with unchanged layout, selection, weather, export and history, followed by a successful Undo.

## Quiet butterfly visits

The existing one-or-two butterflies now approach a living bloom, rest for a few seconds with slower wing movement, and drift away. Landing follows the flower tip, instance proportions, rotation and wind rather than a generic height. Rain, night and reduced motion still suppress these visitors. No new models, lights or particles were added.

Validation: build and 191 tests, including continuous bounded approach/rest/departure timing. Final browser checks covered plant names across the workbench/almanac, short-screen layout, rain audio running state, and return to gardening. After a transient preview-unavailable state during viewport changes, the scene returned without a page reload and the workbench retained all six plants. No browser warnings/errors were reported.

## Release verification

Final production build and all 191 tests pass after correcting the butterfly tip's TypeScript tuple conversion. No framework, dependency, save-schema, API-provider, or hosting-audience changes. Production assets are refreshed together in the release commit. Browser checks are functional/visual checks on this machine, not a claim of measured FPS or physical-device testing. Reduced motion and hidden-tab policies remain in place.
