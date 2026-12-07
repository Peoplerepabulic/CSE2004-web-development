# Moving clouds, rain, and garden audio

This extension builds on the existing Open-Meteo integration. It changes the
presentation of the effective weather, without changing weather decoding,
plant care, layout history, or the saved-garden schema.

## Experience

- Manual weather and Real weather drive the same visual and audio effects.
- Cloud formations move slowly around the island. Live cloud cover controls
  their density; rain uses a thicker cloud treatment.
- Falling drops and small grass ripples make rain visible throughout the scene.
- Garden sounds opens a compact control panel. Audio starts muted and requires
  the visitor to enable it. Rain follows the weather; watering keeps its drop
  chimes. A volume control adjusts the sound level.
- Returning to clear weather fades the rain sound out. A hidden browser tab
  pauses audio; returning only resumes sound that was already enabled.

## Implementation boundaries

Clouds, drops, and ripples are local Three.js geometry/shaders. Their decorative
meshes do not intercept plant selection or placement. The effects belong to the
WebGL scene, so postcard capture includes them without capturing interface UI.
No video, image service, cloud texture download, or additional dependency is
required.

Rain audio is synthesized locally with the Web Audio API. It does not request
microphone access, load an external recording, or upload sound. Audio activation
and volume remain session-only choices, so reloading does not start playback.
The API weather client and attribution are unchanged; see
[REAL-WEATHER.md](REAL-WEATHER.md).

Visual animation pauses when the scene is hidden or outside the viewport.
Smaller screens use fewer effects. The system reduced-motion preference keeps
clouds still and omits falling-rain/ripple particles. The separate simulated
rain-watering rules remain active when the page is visible.

## Validation

All **162 automated tests pass**, including 8 new weather-effect geometry/motion
tests and 14 audio lifecycle tests. The production build passed strict
TypeScript and Vite compilation. No dependencies changed.

Localhost browser checks confirmed:

- An existing 12-plant garden restored; London real-weather data still loaded.
- Manual daylight rain and night rain showed 3D cloud formations and falling
  drops at desktop and mobile sizes. Clear weather used fewer clouds and no rain.
- Garden sounds started off. Enable changed the state to "Rain is playing";
  changing to clear weather changed it to "Rain will play when it rains".
  Zero volume showed the explicit silent state, and mute remained available.
- The sound panel fit at 390px. At 320px the document width was exactly 320px,
  with a 278px sound panel and no internal horizontal overflow.
- Plant 12 remained editable: watering filled moisture, rotation reached 45
  degrees, and Undo restored the layout while retaining plant care.
- Postcard mode generated a ready PNG blob and repeat-download link. A subsequent
  browser-tool download attempt timed out, so native file delivery and the
  resulting PNG image were not verified in this revision.
- The checked browser console reported zero errors and zero warnings.

Audio tests use a simulated AudioContext to check graph/lifecycle behavior.
Browser status confirms that the real context started, but does not establish
speaker/headphone playback quality. Physical touch, real-device listening,
system-level reduced motion, and offscreen CPU measurements were not verified.
Visual effects pause offscreen; enabled audio remains a page-wide ambience and
pauses when the browser tab is hidden, not merely when the canvas scrolls away.
Publication is confirmed separately by the Sites deployment result.
