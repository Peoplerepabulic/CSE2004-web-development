# A hedge witch's apothecary at dusk

A Small Patch keeps its native-plant garden planner inside a quiet outdoor apothecary setting. The editable bed remains the center of attention. A low stone boundary, crooked timber, tied herb bundles and one warm window sit behind it; a lantern and candles bring small pools of amber light to the foreground. Cool moonlight separates the plant silhouettes from the blue-green dusk.

The scene is a botanical illustration with working controls. Its magic comes from material, light and composition. The props do not supply medicinal guidance, change plant requirements or forecast wildlife visits.

## Palette and typography

| Role | Current color |
| --- | --- |
| Page background | `#0A1415` |
| Panels | `#13201B`, `#101B19` |
| Primary text | `#E3D4AE` |
| Secondary text | `#AFB6A4` |
| Actions and focus | `#CFB16F`, hover `#E2C58B` |
| Dividers and old brass | `#3C483C`, `#81704D` |
| Scene background and fog | `#101B21` |

IM Fell English, regular and italic, supplies the irregular printed character of headings, botanical names and the exported card. DM Sans, weights 400/500/600, supplies controls and body text. Both are served locally through Fontsource. Their notices are in [IM Fell English's license](../public/licenses/im-fell-english.txt) and [DM Sans's license](../public/licenses/dm-sans.txt).

## Asset inventory

| Asset | Source and implementation |
| --- | --- |
| Moon-and-sprig crest, compact mark, dried-herb and bottle ornaments | Original SVG in `src/WorkshopOrnaments.tsx` |
| Plant forms and illustrated icons | Original procedural geometry and SVG; species identity retained |
| Leaf veins, petal fibers, stem grain and seed stipple | Shared original 256px data-texture atlas in `src/scene/BotanicalSurface.ts` |
| Growing vessel, stand, bottles, candles and lantern | Original Three.js geometry in `src/scene/WorkshopProps.tsx` |
| Low masonry, uneven battens, herb rail and lit window | Original Three.js geometry in `src/scene/HedgeBackdrop.tsx` |
| Soil surface | [Forest Ground 04](https://polyhaven.com/a/forest_ground_04), Rob Tuytel and Rico Cilliers, CC0 |
| Weathered timber surface | [Wood Planks Grey](https://polyhaven.com/a/wood_planks_grey), Rob Tuytel, CC0 |
| Rough masonry surface | [Old Stone Wall](https://polyhaven.com/a/old_stone_wall), Charlotte Baglioni, CC0 |
| Fireflies and restrained bloom | Original shader points and Three.js postprocessing in `src/scene/DuskEffects.tsx` |
| Moon-and-sprig favicon | Original `public/favicon.svg` |

The three Poly Haven sets comprise nine WebPs in `public/textures`: `{soil,wood,stone}-{albedo,normal,arm}.webp`. Albedo maps are 1024×1024; normal and ARM maps are 512×512. Their combined delivered size is **1,852,768 bytes**. The [provenance manifest](../public/licenses/polyhaven-textures.md) records the official metadata and download URLs, authors, CC0 license, source and output hashes, dimensions, byte counts and conversion settings.

Albedo is sRGB. OpenGL normal maps and ARM maps are non-color data; ARM stores ambient occlusion in red, roughness in green and metallic in blue. The material loader uses a separate AO coordinate channel and caps anisotropy at four. Surface tint, tiling and normal strength are scene choices; the delivered maps have no painted lighting or hue changes. Each map loads independently, leaving a flat material available if an optional file fails.

No external GLB models, generated raster artwork or remotely loaded environment map is used. The supplied Witch Cottage and Apothecary pack informed asset research, but its geometry was not imported; the crooked props and lantern remain original geometry.

## Light, fog and motion

The renderer uses ACES filmic tone mapping and sRGB output. A cool directional light provides the main silhouette and shadows, while warm window, lantern and candle lights add local accents. `FogExp2` uses color `#101B21` and density `0.047` to soften distance without replacing the editable scene with a background image.

Fireflies use one points geometry with 160 particles above 700px viewport width and 48 at 700px or below. Seeded positions keep their arrangement stable. The shader animates drift and glow through `uTime`; its uniforms also clone `THREE.UniformsLib.fog`, paired with Three.js fog shader chunks so the custom material participates in exponential fog. The particles do not receive pointer events.

On compatible devices, `DuskCompositor` runs a render pass, restrained `UnrealBloomPass` and an output pass. Bloom strength is `0.32`, radius `0.58` and threshold `1.05`. It checks for renderable floating-point targets and framebuffer completeness; initialization or rendering failure switches to direct scene rendering. This keeps bloom optional. The canvas pixel ratio is capped at 1.5, while the compositor is capped at 1 below 700px and 1.25 otherwise.

The existing demand-rendered loop invalidates at 24fps while motion is enabled. Pause, reduced motion, an offscreen scene or a hidden browser tab stops that animation timer. Firefly time and candle/plant movement stop; camera damping is disabled. Plant changes and direct camera interactions can still request frames. These are implemented behaviors, with device-level verification tracked below.

## Preserved behavior and interpretation

The restyle preserves scientific names, plant requirements, bloom windows, GBIF records, saved-plan schema, editing controls and export actions. Month changes illustrate typical flowering periods rather than real-time growth. Scene dimensions and mature spread values remain distinct from a planting-distance guarantee.

Decorations are excluded from raycasting so they do not intercept placement or dragging. DOM controls continue to provide alternatives to precise canvas interaction. Missing texture maps, unavailable bloom and a full WebGL failure have separate fallback paths; without WebGL, the plant list, editing, seasons, saving and text export remain available, while a 3D image export is unavailable.

## Verification status

The nine converted textures have been visually inspected and checked against the recorded dimensions, sizes and hashes. The local font imports and rendering paths above have been inspected in source. These checks do not establish browser performance, touch behavior or export appearance.

The final scene was inspected in the browser at 1440×1050 and 390×844. Moonlit plants, warm light pools, local surface textures and the mobile framing rendered correctly, with no horizontal mobile overflow. Adding a planting group, undoing it, changing months, pausing motion, opening field notes and loading real GBIF records were exercised. A fresh mobile preview tab reported no console errors or warnings. Screenshots are saved in `../a-small-patch-qa/` beside the project.

TypeScript, the production build and all 17 model/API tests passed. Physical touch/camera gestures, reduced-motion device behavior, forced graphics/texture failures and the exported PNG appearance remain unverified. The download-event automation timed out, so no completed download check is claimed. The [README verification table](../README.md#verification-status) records the exact scope and hosting-access limitation.
