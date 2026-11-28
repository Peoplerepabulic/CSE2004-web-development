# The witch’s cultivating room

The user selected a magical witch cultivation workshop as A Small Patch’s current visual direction. The design keeps the original garden planner and researched Missouri plants, and changes the art direction around them. The atmosphere is quiet, botanical and welcoming.

## Palette and typography

- Background: deep green `#0E1917`.
- Panels: `#1A2823` and `#14221E`.
- Text: warm pale `#EEE5CC`; secondary copy `#B3BFAD`.
- Action and focus accent: candle gold `#D7B878`.
- Frames and dividers: old brass `#8E7954`, muted green `#415247`.
- Lora supplies book-like titles and botanical names; DM Sans keeps controls and paragraphs easy to read. Both are existing local font dependencies.

## Original visual assets

| Asset                                                            | Implementation                                               |
| ---------------------------------------------------------------- | ------------------------------------------------------------ |
| Moon-and-sprig crest and compact mark                            | `src/WorkshopOrnaments.tsx`, original SVG paths              |
| Drying herbs and corked bottle ornament                          | `src/WorkshopOrnaments.tsx`, original SVG paths              |
| Arched moonlit window                                            | CSS inline SVG, decorative and non-interactive               |
| Ceramic vessel, brass bands, wooden stand, candles, herb bottles | `src/scene/WorkshopProps.tsx`, original Three.js geometry    |
| Six soft golden motes                                            | Shader points animated by the existing demand-rendered scene |
| Moon-and-sprig favicon                                           | `public/favicon.svg`                                         |
| Plant illustrations and 3D botanical forms                       | Existing original assets, retained                           |

No stock illustrations, imported models, film/game characters or generated raster images were added. There are no image-generation prompts because the assets are authored as SVG and procedural geometry.

## Interaction and interpretation

Scientific names, guidance, GBIF records, bloom windows, saved-plan schema, editing and export actions remain unchanged. The bottles and magical setting are decorative; they do not imply medicinal uses, invented growing conditions or supernatural plant effects. Both the image export and fallback states use the same theme.

Candle sway and motes respect the existing motion control, reduced-motion preference, offscreen pause and background-tab pause. Decorations do not participate in raycasting, and the main editor remains usable through DOM controls. A static backdrop supplies atmosphere without an autoplay video.

The production build and model/API checks are the automated validation. Browser rendering, touch interaction and export appearance still need live device verification because the available browser preview infrastructure has repeatedly failed.
