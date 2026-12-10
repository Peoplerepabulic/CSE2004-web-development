# A nighttime visitor

An original low-poly tawny owl perches on the sign immediately to the right of the mailbox at Garden entrance. It appears only when the garden's existing time is `night`, including rain and API-driven nighttime. It does not occupy a plant slot or alter the saved garden.

## Appearance

`NightOwl.tsx` mounts inside the sign's tilted local transform. Its toes meet the top of the board. `owlGeometry.ts` builds four merged, vertex-colored meshes: body, head, eyes and feet, totaling **1,796 triangles**. The muted gray/sage/tan palette and roughness 0.93 reuse the scene's existing lighting without new textures, dependencies or light sources. It cannot intercept plant-placement or entrance pointer events.

The refined silhouette is about **0.37 scene units tall**, roughly half the original height, next to the 0.98-unit-wide sign. A tapered body, compact rounded crown, shallow facial discs, small inset eyes and close-folded wings replace the original oversized head, ear tufts and round belly. Short fine toes meet the board edge; muted gray-brown feathers keep the visitor understated.

The shared active scene clock drives subtle breathing, brief blinks and occasional small head turns. Reduced motion produces a still owl. The entrance hover label is raised slightly to clear the owl. Daylight and sunset unmount the model.

## Sound

Two original synthesized stereo hoot phrases use rounded 310–390 Hz tones, soft envelopes and faint harmonics. No recording or remote audio request is used. Sound remains opt-in through the existing garden sound switch and master volume.

- First call is scheduled 6.5 seconds after sound becomes active at night.
- A 3.2-second phrase buffer is followed by a 26, 39, 31 or 45 second quiet interval.
- At most one owl call is playing or queued. Weather and volume changes do not duplicate it.
- Daylight, sunset, zero volume, mute, hidden tabs and disposal cancel the current call. Returning to a visible night garden schedules a fresh delayed call; it does not replay missed calls.
- Gentle rain retains the owl alongside the existing rain and waterfall mix. Watering/Undo only cancel watering chimes, leaving the owl schedule intact.
- Sound settings describe the night owl when appropriate. Existing sounds retain their levels and behavior.

## Validation

`npm run build` and all **216 tests** pass. Added tests cover geometry/placement bounds, restrained and reduced motion, sparse scheduling, stale callbacks, shared volume, weather, visibility, mute and finite non-clipping audio buffers. Existing planting, save compatibility, Undo/Redo, weather and audio regression tests continue to pass.

Browser checks at 1440×900 and 390×844 verified the perch, nighttime/daytime visibility and rain. A temporary local-only audio diagnostic confirmed actual scheduled Web Audio sources: one completed call, one pending successor, cancellation on daylight, and a closed context on mute. No console errors or warnings were observed. The diagnostic is excluded from the shipped app. Physical-device frame-rate and speaker-quality comparisons were not performed.

To try it: select **Atmosphere → Night**, look at the entrance sign, and enable garden sounds. **Plants → Garden entrance** focuses the camera closer to the owl.

The proportion revision passes the same 216 tests and production build, including the tighter world-space perch/size bounds and lower geometry budget. Audio, persistence, layout history and planting logic are unchanged.
