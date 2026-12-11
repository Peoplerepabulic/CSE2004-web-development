# WashU MS in Computer Science — Graduate Program Redesign

Optional CSE2004 extra-credit assignment: redesign one real WashU graduate program page for prospective students.

**Public submission:** [Open the redesigned program page](https://peoplerepabulic.github.io/CSE2004-web-development/extra-credit-graduate-program/dist/). No login is required.

## Run locally

From this folder:

```sh
python3 -m http.server 4173 --directory dist
```

Open http://localhost:4173. No installation or build step is required. The `dist/` directory is the complete static website, with relative asset paths suitable for GitHub Pages.

## Project

- One responsive page covering program fit, a persistent degree-path comparison, three real course examples, faculty research, costs, campus life and application planning.
- Keyboard-accessible degree tabs, research accordions, native FAQ disclosures, a source-notes dialog.
- Content remains fully visible while scrolling. Brief CSS hover and accordion transitions respect reduced-motion preferences; no animation library is required.
- WashU's colors, official logo, real university photographs and documented system-font alternatives preserve brand recognition.
- Large quantities use aligned lining numerals. Degree tab labels are centered above their selection underline.

The project is an independent student redesign, not an official admissions website. Application links lead to WashU; this site collects no applicant data. Employment outcomes are explicitly marked as a placeholder in the page and HTML. No placement figures, salaries, testimonials or program-completion times were invented.

## Sources and design research

Original: https://cse.washu.edu/academics/graduate/MS-in-Computer-Science.html

Peer comparisons: Cornell's CS M.Eng., Stanford's MS specializations, and Carnegie Mellon's MSCS. Their information architecture informed the design; their academic requirements were not reused as WashU facts.

See [DESIGN-NOTES.txt](DESIGN-NOTES.txt) and the page's **Design notes & sources** dialog for links, photo attribution, missing-data notes and design rationale. Program, course, faculty and admissions content was checked December 11, 2026; consult official sources for current policies.

## Validation and AI assistance

Checked the layout at desktop, 1024px, 390px and 320px widths, including overflow, image loading, keyboard tab selection, research panels, FAQ expansion and source-dialog behavior. JavaScript syntax, HTML nesting and internal anchors were checked. This is not a comprehensive cross-browser accessibility audit. For the December 11 refinements, DOM checks cover research-panel collapse/reopen/switching and keyboard tab selection; HTML, local assets and public HTTP access are also checked. The browser preview service timed out and local Chrome could not start in this environment, so the latest additions have not received a fresh rendered desktop/mobile review.

OpenAI Codex assisted with research, implementation, visual review and deployment. The user chose the MSCS program, requested the gpt-taste redesign and directed the final numeral and tab alignment corrections. The requested skill is documented at https://github.com/Leonxlnx/taste-skill-classics/tree/main/skills/gpt-tasteskill. Assignment requirements for real content and WashU branding took priority over randomized font and stock-image suggestions.

## Hosting

Use the public GitHub Pages URL above when submitting the assignment or sharing it with an instructor.

On December 11, 2026, anonymous HTTP requests returned 200 for the page, CSS, JavaScript, logo and all three photographs. Asset URLs are relative so the site works under the course repository's subdirectory.

The [Sites preview](https://washu-cs-next-qiwei.liqiwei152.chatgpt.site) remains owner-private; it is not the instructor submission link.
