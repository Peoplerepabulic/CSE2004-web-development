# Interface and interaction polish — 7 December 2026

This update preserves the existing React/Three.js architecture, six decorative plant IDs, sage palette, glass surfaces, local save key/version 4, older save migrations, manual/live weather, reduced-motion camera behavior, and no-WebGL editing path. No dependency or asset changes.

## Seven improvements and quick checks

| Improvement                        | Implementation                                                                                                                                                                                                                                                                       | Quick verification                                                                                                                                                                            |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Atmosphere contrast             | Opaque active moss `#426d5c` with white text; correct cascade specificity. Relative-luminance contrast is **5.88:1**, above WCAG AA's 4.5:1 normal-text threshold.                                                                                                                   | Open Atmosphere and select Daylight, Sunset, Night. The trigger and its SVG stay legible in all three.                                                                                        |
| 2. Floating-panel space            | Shared safe top/bottom/edge variables; independent overflow for weather, sound, seeds, details and placement controls. Workbench header is outside its scrolling content. Normal opening resets the body scroll to its top.                                                          | At 1440×900, 1024×600 and 390×844, open Plants, Seeds, then Atmosphere → Real weather. The eyebrow is fully visible; long content scrolls above hints and dock. Try 390×600 for the fallback. |
| 3. SVG icons                       | Shared decorative SVG for day/sunset/night, close, plus, water and archive actions. Existing SVG toolbar icons retained. Typographic punctuation and coordinate signs remain text.                                                                                                   | Night shows a crescent regardless of emoji fonts. Inspect time buttons and close buttons: inline SVG, no character icons.                                                                     |
| 4. History/details synchronization | No retained exit-animation subtree. Valid selected plants update in place; missing selected plants immediately close. Position fields synchronize before paint.                                                                                                                      | Inspect a plant, rotate and Undo/Redo: drawer stays open with the correct rotation. Remove it, Undo, inspect it again, Redo: drawer disappears immediately.                                   |
| 5. Water all and rain              | Water mode, workbench and preview fallback expose Water all. Refill only plants with moisture below 1; one history transaction. Undo restores affected moisture without rewinding subsequent growth. Rain keeps the existing silent 1/45-per-second moisture recovery while visible. | Choose Water → Water all → Undo → Redo. Inspect moisture. Switch to Gentle rain and wait ~45 seconds from dry; moisture rises without announcements or new history entries.                   |
| 6. Explore four regions            | Explicit Explore area affordance; workbench closes and existing damped CameraRig focuses the selected zone. Reduced motion retains immediate positioning. Without graphics, a short region description replaces the camera action.                                                   | Open Plants, scroll to Four places to begin, and click each card. Try keyboard Tab/Enter. In fallback, confirm the chosen region text and that the workbench closes.                          |
| 7. Portable garden JSON            | Export a versioned local Blob download; import validates format/version, file size, known plants, unique IDs, positions/overlap and value ranges before mutation. One undoable transaction restores layout, vitality and saved environment preferences.                              | Export garden, edit the garden, Import garden using that JSON, then Undo. Try a malformed JSON file or an unrelated JSON object: show an error and preserve the current garden.               |

## History and persistence boundaries

- Ordinary layout history still preserves live vitality for surviving plants; individual watering and automatic growth do not clear redo or create history spam.
- Water all and import each add exactly one entry to the existing 30-entry history. Their metadata is transient and associated with snapshots, not added to local storage.
- Import includes manual atmosphere settings and selected weather city; live reports, camera/UI state, audio and history are not imported. A live-weather import requests fresh weather through the existing hook.
- Reload preserves the garden, not Undo/Redo. Imports can be undone during the current session. Existing unavailable-storage and corrupted-save protection remain in effect, including the explicit retry/replacement control.
- Export/import are local file operations. No JSON is uploaded.

## Verification performed

- `npm test`: **178/178 passed** (166 prior tests plus 12 additional tests).
- Production TypeScript/Vite build passed. `git diff --check` passed.
- Browser: desktop 1440×900 and short desktop 1024×600; mobile 390×844. Checked all three active button color pairs, real-weather response/scroll bounds, workbench heading, seeds, bulk care, live drawer rotation update, immediate removal on Redo, and greenhouse navigation. Console warning/error capture was empty during those checks.
- Browser download produced an actual JSON file. A separate DOM integration check passed that downloaded JSON through the real file-input handler, validated invalid-file feedback, and verified import Undo.
- Renderer-free browser harness at 390×600 verified the actual fallback/workbench/tool components, bulk watering, region selection and internal overflow. The temporary harness was removed before packaging. This checks the fallback path without changing browser GPU settings.
- DOM integration also verified fallback care/zone feedback and immediate drawer removal. Pure tests cover mixed layout/care/import history, bounded history, saved reload, invalid imports and postcard guards.
- **Verification limit:** the in-app browser file-chooser automation timed out, so native file selection → import was not verified end-to-end through that browser. The real input event/async handler, file parsing, rendered feedback, and state/history restoration passed DOM integration checks. Reduced-motion camera behavior remains covered by existing camera-transition tests; OS-level reduced-motion settings were not changed.

## Complete changed-file list

All paths below are relative to the project root, `/Users/qiweili/Documents/Codex/2026-11-25/a-small-patch/`.

| File                                     | Change                                                                                         |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `src/App.tsx`                            | Expose transient graphics availability to fallback layout styling.                             |
| `src/store/useGardenStore.ts`            | Transactional bulk watering/import/export; selection-aware history; graphics/region feedback.  |
| `src/data/gardenTransfer.ts`             | New versioned JSON serialization and strict validation.                                        |
| `src/components/canvas/Scene.tsx`        | Mark a successfully mounted renderer available.                                                |
| `src/components/ui/GardenIcon.tsx`       | New shared inline SVG icons.                                                                   |
| `src/components/ui/WaterAllButton.tsx`   | New reusable bulk-care control, including empty/full disabled states.                          |
| `src/components/ui/GardenTransfer.tsx`   | New local archive controls, errors, busy state, retry download link and URL cleanup.           |
| `src/components/ui/GardenWorkbench.tsx`  | Bulk care and archives; SVG seed-card plus.                                                    |
| `src/components/ui/GardenLibrary.tsx`    | Separate scrolling body; safe opening focus/scroll; SVG close.                                 |
| `src/components/ui/PlacementBar.tsx`     | Water all in Water mode; fallback-specific instructions.                                       |
| `src/components/ui/PlantDrawer.tsx`      | Immediate unmount, synchronous position refresh, SVG close.                                    |
| `src/components/ui/PreviewBoundary.tsx`  | Usable fallback workbench/care actions and selected-region feedback.                           |
| `src/components/ui/ZoneOverview.tsx`     | Explicit region navigation affordance and fallback-aware action.                               |
| `src/components/ui/EnvironmentHUD.tsx`   | SVG time/close icons.                                                                          |
| `src/components/ui/ToolDock.tsx`         | SVG seed-tray close icon.                                                                      |
| `src/components/ui/WaterSoundToggle.tsx` | SVG sound-panel close icon.                                                                    |
| `src/components/ui/PlantAlmanac.tsx`     | SVG almanac close icon.                                                                        |
| `src/immersive.css`                      | Contrast, panel bounds/scrolling, workbench layout, archive/region styling and fallback space. |
| `tests/gardenPolish.test.ts`             | 12 regression tests for new interactions and compatibility.                                    |
| `tests/gardenEditing.test.ts`            | Update selected-plant camera expectation to match requested Undo behavior.                     |
| `README.md`                              | Current archive/care behavior and link to this record.                                         |
| `docs/ISLAND-GARDEN.md`                  | Update history and modal workbench specification.                                              |
| `docs/UX-INTERACTION-POLISH.md`          | This implementation, full file list and verification record.                                   |
