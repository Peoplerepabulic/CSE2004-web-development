# Botanical sources and observation data

The first three profiles were reviewed on 25 November 2026; columbine, New England aster and little bluestem were added after review on 30 November 2026. The palette represents six Missouri-native species, not named cultivars: five broadleaf wildflowers and one grass. Missouri Botanical Garden Plant Finder supplies the species-level values used in `src/plants.ts`. The three added profiles each list eastern North America as their native range.

| Species and primary source | Typical flowering window | Light | Water / soil | Height | Mature spread |
| --- | --- | --- | --- | --- | --- |
| [Purple coneflower — *Echinacea purpurea*](https://plantfinder.mobot.org/PlantFinderDetails.aspx?taxonid=277422) | June–August | Full sun to part shade; best flowering in full sun | Dry–medium, well drained | 2–5 ft | 1½–2 ft |
| [Wild bergamot — *Monarda fistulosa*](https://plantfinder.mobot.org/PlantFinderDetails.aspx?taxonid=281404) | July–September | Full sun to part shade | Dry–medium, well drained | 2–4 ft | 2–3 ft |
| [Butterfly weed / butterfly milkweed — *Asclepias tuberosa*](https://plantfinder.mobot.org/PlantFinderDetails.aspx?taxonid=276924) | June–August | Full sun | Dry–medium, well drained | 1–2½ ft | 1–1½ ft |
| [Eastern red columbine — *Aquilegia canadensis*](https://plantfinder.mobot.org/PlantFinderDetails.aspx?taxonid=286069) | April–May | Full sun to part shade | Medium, well drained | 2–3 ft | 1–1½ ft |
| [New England aster — *Symphyotrichum novae-angliae*](https://plantfinder.mobot.org/PlantFinderDetails.aspx?taxonid=292654) | August–September | Full sun | Medium, well drained | 3–6 ft | 2–3 ft |
| [Little bluestem — *Schizachyrium scoparium*](https://plantfinder.mobot.org/PlantFinderDetails.aspx?taxonid=285323) | August flower onset; later seed-head interest is separate | Full sun | Dry–medium, well drained | 2–4 ft | 1½–2 ft |

The species profiles also support the short notes: standing coneflower seed heads may feed birds; wild bergamot attracts bees and butterflies and benefits from airflow; butterfly milkweed is a monarch host and may take 2–3 years to flower from seed. None of these statements guarantees a wildlife visit.

Columbine's profile supports keeping soil evenly moist after flowering to prolong its foliage and notes self-seeding. The aster profile recommends airflow and notes that tall stems may need support. Little bluestem's profile describes autumn foliage color, persistent seed heads and cutting stems back in late winter or early spring. Its good drought resistance applies after establishment. The stored medium-moisture values for columbine and aster follow their profile summaries; a preference for moist, well-drained soil is not treated as tolerance of persistently wet soil.

[MU Extension, *Wildflowers in the Home Landscape*](https://extension.missouri.edu/publications/g6660), supports matching plants to the site's light and soil. It explicitly treats bloom times and heights as variable. Its broad garden table sometimes gives different flowering windows, including extended or scattered flowering. This project consistently uses the narrower MBG species-profile windows rather than combining sources into a promise of continuous bloom.

## Flowering and seasonal interest

New England aster uses the species profile's **August–September** window. October flowering in some named-cultivar profiles is not transferred to this species-level entry. With these conservative stored values, the six-species collection can illustrate flowering from April through September; it does not establish October–March flowering coverage.

Little bluestem requires a distinction within its source. MBG's summary labels August–February as its bloom time, but the description identifies August flowers followed by silvery seed heads that often persist into winter. The app therefore stores `bloom: [8]` as a conservative illustration of documented flower onset, not a claim that all flowering ends in August. Its separate `seasonalInterest: [1, 2, 8, 9, 10, 11, 12]` represents the source's flower-and-seed-head display window. Winter entries mean standing structure and seed heads, not fresh flowers or guaranteed persistence. `bloomNote` carries this distinction into the interface and exports wherever that metadata is shown.

Flowering coverage must use `bloom`; it must not silently merge `seasonalInterest` into flower counts. A grass's flowering or seed-head display also does not establish nectar availability. Winter dormancy is expected, not evidence that a garden has failed. These traits support an illustrative seasonal checklist, not a habitat-quality score, a year-round bloom promise or a guarantee of wildlife visits.

The month control illustrates those typical windows, not current flowering or a growth simulation. Site conditions are a coarse suitability comparison; they do not replace soil, drainage, establishment, or local growing advice. No plant in this small palette is marked suitable for the app's persistently moist-soil setting. Full sun versus part shade follows the cited profiles.

`Species.spacing` contains the source's **mature spread**, not a recommended center-to-center planting distance. Display it as mature spread. Scene coordinates, plant scale, and visual overlap are illustrative; the scene is not a physical spacing guide.

The added species IDs are `columbine`, `aster` and `bluestem`. Existing IDs, plant values and saved-plan fields remain unchanged. `seasonalInterest` and `bloomNote` are optional species metadata, not new required fields in a saved garden.

## GBIF data

`src/observations.ts` reads the public [GBIF Occurrence Search API](https://techdocs.gbif.org/en/openapi/v1/occurrence) using `scientificName`, `country=US`, `stateProvince=Missouri`, `occurrenceStatus=PRESENT`, and `limit=6`. No account, API key, geolocation, or user coordinates are involved. Requests omit credentials and the page referrer.

GBIF lists the added identities as accepted species: [*Aquilegia canadensis* L.](https://www.gbif.org/taxon/67QDX), [*Symphyotrichum novae-angliae* (L.) G.L.Nesom](https://www.gbif.org/taxon/53Q8K) and [*Schizachyrium scoparium* (Michx.) Nash](https://www.gbif.org/taxon/4V9YT). The stored scientific names omit author abbreviations and retain the existing name-query approach; no numeric taxon keys are guessed. This identity check does not establish the availability or count of Missouri occurrence records.

The six displayed records are examples in the API's returned order, not necessarily the most recent. All occurrence record types are eligible, including specimens and observations. `total` is the API's count of matching records, not plant abundance, unique populations, or the chance of finding a plant. Records can reflect repeated observations, uneven collection effort, cultivated plants, and historical collections. The literal state-province filter may miss records with other spellings or missing state data. Name matching follows GBIF taxonomy.

See GBIF's [occurrence data quality guidance](https://techdocs.gbif.org/en/data-publishing/data-quality-recommendations) and [field definitions](https://techdocs.gbif.org/en/data-use/download-formats). Each displayed entry links to its GBIF occurrence page for the original publisher, dataset, license, and full context. A dataset title is not substituted for a missing publisher name. No imagery is copied or downloaded.

Missing dates and locations are labeled; dates retain the source's available precision. Malformed entries are skipped, while unreadable response envelopes raise an error. A genuine empty response stays distinct from a timeout or outage. Requests abort after ten seconds and respect caller cancellation. Nothing is cached or fabricated, and no error is written to the console by this module.

The Node tests use synthetic fixtures and mocked fetch responses to cover validation, errors, cancellation, and the timeout. They do not establish live service availability. A direct API smoke check remains subject to the execution environment's network access.
