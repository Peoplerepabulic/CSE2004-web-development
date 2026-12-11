# Nighttime owl ambience

Occasional distant owl calls accompany the garden at night, including rain and API-driven nighttime. There is no visible owl model on the entrance sign or elsewhere in the scene. The previous geometry, idle animation and geometry-only tests have been removed; the entrance hover label is back at its original height.

## Sound

Two original synthesized stereo hoot phrases use rounded 310–390 Hz tones, soft envelopes and faint harmonics. No recording or remote audio request is used. Sound remains opt-in through the existing garden sound switch and master volume.

- First call is scheduled 6.5 seconds after sound becomes active at night.
- A 3.2-second phrase buffer is followed by a 26, 39, 31 or 45 second quiet interval.
- At most one owl call is playing or queued. Weather and volume changes do not duplicate it.
- Daylight, sunset, zero volume, mute, hidden tabs and disposal cancel the current call. Returning to a visible night garden schedules a fresh delayed call; it does not replay missed calls.
- Gentle rain retains the owl calls alongside the existing rain and waterfall mix. Watering/Undo only cancel watering chimes, leaving the owl schedule intact.
- Sound settings describe the night owl when appropriate. Existing sounds retain their levels and behavior.

## Validation

`npm run build` and all **214 tests** pass. Existing audio regression tests cover sparse scheduling, stale callbacks, shared volume, weather, visibility, mute and finite non-clipping audio buffers. Planting, save compatibility, Undo/Redo and weather behavior are unchanged.

To try it: select **Atmosphere → Night** and enable garden sounds. The first call starts after 6.5 seconds; later calls are separated by quiet intervals.
