# Immersive garden polish

## Visual changes

- The six existing low-poly forms now share an additional **1.6×** presentation scale at every growth stage. Model and ghost share one scale function. Labels, small-plant picking volumes, water bursts and butterfly flight heights follow the enlarged plants.
- Plant focus targets the middle of the visible form, keeping the enlarged blossom canopy in view. Full-height portrait cameras preserve horizontal island coverage.
- A few irregular meadow rocks complement the existing curving stepping-stone route to the greenhouse. Rocks yield to planted instances. Shared decor coordinates keep rain ripples off rocks and paving.
- The greenhouse contains a brass hanging shade, emissive yellow bulb, a warm point light and a small radial glow. It moves with the island and fades with the existing weather/time transition. Day rain now lights the lantern; clear daylight switches it off.
- Rain streaks use roughly half their previous width and a lower peak alpha (0.42 instead of 0.76).

## Layout and controls

- The canvas fills `100vh`, with `100dvh` for changing mobile browser chrome. Drawers overlay it instead of resizing it.
- The brand and translucent title sit at top left. The centered floating dock uses a frosted surface and safe-area spacing.
- Sunny/rainy shortcuts and a one-click sound toggle sit at top right. Sound settings retain volume, status and error feedback. Atmosphere retains manual time, real weather and location controls.
- The existing full keyboard workbench and zone navigation are in a native modal reached through **Plants**, the skip link or the save badge. Focus returns to the initiating control on dismissal, or to the canvas when planting/inspecting. Native dialog behavior traps focus and supports Escape.
- Almanac, undo/redo, precise-position inputs, watering, moving and postcard mode remain available.

## Compatibility and assets

No catalog IDs, saved coordinates, rotation/growth/moisture fields, storage key, storage version or placement footprints changed. Existing layouts are never reset or rearranged. Enlarged crowns can overlap where an old layout was closely packed.

No new image, model, font, dependency or remote asset. All new props and glow are original procedural geometry/shader code. Existing reduced-motion and hidden-scene behavior is retained; the lamp snaps to its final light state for reduced motion. Sound starts only after the visitor enables it and pauses in hidden tabs.

## Verification

- `npm test`: **166 passed**, including render scale/bounds, rain/decor exclusion, camera framing and the existing planting, weather, growth, audio and persistence regressions.
- `npm run build`: TypeScript and production build passed.
- Desktop **1440 × 900** and mobile **390 × 844**: canvas fills the viewport; no horizontal overflow. Inspected daylight, rain/night warm light, enlarged tree focus, workbench, seed tray, almanac and hidden-UI postcard mode.
- Browser flow: planted a test seed, watered it into sprout/mature growth, moved it using precise coordinates, reloaded and confirmed the saved coordinates. Removed only that test plant afterward.
- Sound controls verified enabled/muted status and rain playback state. Production preview console: no warnings or errors during the checks. PNG export internals are unchanged; postcard preview and export-ready state were checked.
