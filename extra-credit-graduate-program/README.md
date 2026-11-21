# WashU MS in Computer Science — Graduate Program Redesign

Optional CSE2004 extra-credit assignment: redesign one real WashU graduate program page for prospective students.

## Run locally

From this folder:

```sh
python3 -m http.server 4173 --directory dist
```

Open http://localhost:4173. No installation or build step is required. The `dist/` directory is the complete static website, with relative asset paths suitable for GitHub Pages.

## Project

- One responsive page covering program fit, coursework/project/thesis options, research, costs, campus life and application planning.
- Keyboard-accessible degree tabs, research accordions, native FAQ disclosures, a source-notes dialog and a pausable decorative research strip.
- GSAP and ScrollTrigger are bundled locally. Desktop scroll effects respect reduced-motion preferences; phone layouts use static imagery.
- WashU's colors, official logo, real university photographs and documented system-font alternatives preserve brand recognition.
- Large quantities use aligned lining numerals. Degree tab labels are centered above their selection underline.

The project is an independent student redesign, not an official admissions website. Application links lead to WashU; this site collects no applicant data. Employment outcomes are explicitly marked as a placeholder in the page and HTML. No placement figures, salaries, testimonials or program-completion times were invented.

## Sources and design research

Original: https://cse.washu.edu/academics/graduate/MS-in-Computer-Science.html

Peer comparisons: Cornell's CS M.Eng., Stanford's MS specializations, and Carnegie Mellon's MSCS. Their information architecture informed the design; their academic requirements were not reused as WashU facts.

See [DESIGN-NOTES.txt](DESIGN-NOTES.txt) and the page's **Design notes & sources** dialog for links, photo attribution, missing-data notes and design rationale. Program content was checked November 20, 2026; consult official sources for current policies.

## Validation and AI assistance

Checked the layout at desktop, 1024px, 390px and 320px widths, including overflow, image loading, keyboard tab selection, research panels, FAQ expansion and source-dialog behavior. JavaScript syntax, HTML nesting and internal anchors were checked. This is not a comprehensive cross-browser accessibility audit.

OpenAI Codex assisted with research, implementation, visual review and deployment. The user chose the MSCS program, requested the gpt-taste redesign and directed the final numeral and tab alignment corrections. The requested skill is documented at https://github.com/Leonxlnx/taste-skill-classics/tree/main/skills/gpt-tasteskill. Assignment requirements for real content and WashU branding took priority over randomized font and stock-image suggestions.

## Hosting

Existing Sites deployment: https://washu-cs-next-qiwei.liqiwei152.chatgpt.site (private access).

GitHub Pages path, once the repository's Pages deployment includes this commit:
https://peoplerepabulic.github.io/CSE2004-web-development/extra-credit-graduate-program/dist/
