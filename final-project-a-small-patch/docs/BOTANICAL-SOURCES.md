# Botanical sources and observation data

Reviewed 25 November 2026. The palette represents three Missouri-native species, not named cultivars. Missouri Botanical Garden Plant Finder supplies the species-level values used in `src/plants.ts`.

| Species and primary source | Typical flowering window | Light | Water / soil | Height | Mature spread |
| --- | --- | --- | --- | --- | --- |
| [Purple coneflower — *Echinacea purpurea*](https://plantfinder.mobot.org/PlantFinderDetails.aspx?taxonid=277422) | June–August | Full sun to part shade; best flowering in full sun | Dry–medium, well drained | 2–5 ft | 1½–2 ft |
| [Wild bergamot — *Monarda fistulosa*](https://plantfinder.mobot.org/PlantFinderDetails.aspx?taxonid=281404) | July–September | Full sun to part shade | Dry–medium, well drained | 2–4 ft | 2–3 ft |
| [Butterfly weed / butterfly milkweed — *Asclepias tuberosa*](https://plantfinder.mobot.org/PlantFinderDetails.aspx?taxonid=276924) | June–August | Full sun | Dry–medium, well drained | 1–2½ ft | 1–1½ ft |

The species profiles also support the short notes: standing coneflower seed heads may feed birds; wild bergamot attracts bees and butterflies and benefits from airflow; butterfly milkweed is a monarch host and may take 2–3 years to flower from seed. None of these statements guarantees a wildlife visit.

[MU Extension, *Wildflowers in the Home Landscape*](https://extension.missouri.edu/publications/g6660), supports matching plants to the site's light and soil. It explicitly treats bloom times and heights as variable. Its broad garden table sometimes gives different flowering windows, including extended or scattered flowering. This project consistently uses the narrower MBG species-profile windows rather than combining sources into a promise of continuous bloom.

The month control illustrates those typical windows, not current flowering or a growth simulation. Site conditions are a coarse suitability comparison; they do not replace soil, drainage, establishment, or local growing advice. No plant in this small palette is marked suitable for the app's persistently moist-soil setting. Full sun versus part shade follows the cited profiles.

`Species.spacing` contains the source's **mature spread**, not a recommended center-to-center planting distance. Display it as mature spread. Scene coordinates, plant scale, and visual overlap are illustrative; the scene is not a physical spacing guide.

## GBIF data

`src/observations.ts` reads the public [GBIF Occurrence Search API](https://techdocs.gbif.org/en/openapi/v1/occurrence) using `scientificName`, `country=US`, `stateProvince=Missouri`, `occurrenceStatus=PRESENT`, and `limit=6`. No account, API key, geolocation, or user coordinates are involved. Requests omit credentials and the page referrer.

The six displayed records are examples in the API's returned order, not necessarily the most recent. All occurrence record types are eligible, including specimens and observations. `total` is the API's count of matching records, not plant abundance, unique populations, or the chance of finding a plant. Records can reflect repeated observations, uneven collection effort, cultivated plants, and historical collections. The literal state-province filter may miss records with other spellings or missing state data. Name matching follows GBIF taxonomy.

See GBIF's [occurrence data quality guidance](https://techdocs.gbif.org/en/data-publishing/data-quality-recommendations) and [field definitions](https://techdocs.gbif.org/en/data-use/download-formats). Each displayed entry links to its GBIF occurrence page for the original publisher, dataset, license, and full context. A dataset title is not substituted for a missing publisher name. No imagery is copied or downloaded.

Missing dates and locations are labeled; dates retain the source's available precision. Malformed entries are skipped, while unreadable response envelopes raise an error. A genuine empty response stays distinct from a timeout or outage. Requests abort after ten seconds and respect caller cancellation. Nothing is cached or fabricated, and no error is written to the console by this module.

The Node tests use synthetic fixtures and mocked fetch responses to cover validation, errors, cancellation, and the timeout. They do not establish live service availability. A direct API smoke check remains subject to the execution environment's network access.
