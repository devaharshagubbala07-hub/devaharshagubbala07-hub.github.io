# Devaharsha Gubbala — Healthcare Analytics Portfolio

[Open the portfolio](https://devaharshagubbala07-hub.github.io/).

Reporting Analyst at Merative, **January 2026–Present**. The professional case notes describe claims reporting, cohort definitions, cost and utilization reporting, and dashboard migration checks. Client names, data and internal deliverables remain private.

Earlier, as a [Healthcare Data Analyst at Wilco Solutions IT Pvt. Ltd.](https://devaharshagubbala07-hub.github.io/#wilco) (September 2022–June 2023), I used SQL, Tableau and Excel to analyze patient scheduling, wait times, missed appointments and visit completion rates.

## Featured projects

| Project | Data | Focus |
| --- | --- | --- |
| [Claims cost explorer](https://devaharshagubbala07-hub.github.io/demo/) | Synthetic enrollment and claims | PMPM denominators, quarantine rules and cost comparisons |
| [Prescription spending](https://devaharshagubbala07-hub.github.io/projects/prescription-spending/) | Public CMS aggregate data, 2020–2024 observations | Spending concentration, fill counts and average spending per fill |
| [Hospital readmissions](projects/readmissions/) | Public CMS hospital aggregates, July 2021–June 2024 observations | Condition-specific benchmarking and missing-data exclusions |

These independent portfolio projects were developed with AI assistance in September 2026. They are separate from employer work and graduate coursework. Their source manifests, methods, code and limitations are available in the linked repositories.

## Retail and operations

| Dashboard | Public data | Python, SQL and reproducible analysis |
| --- | --- | --- |
| [Customer retention & revenue](https://devaharshagubbala07-hub.github.io/projects/retention/) | UCI Online Retail, 2010–11 | [First-purchase cohorts, repeat windows and revenue mix](projects/retention/) |
| [Airline delays & operations](https://devaharshagubbala07-hub.github.io/projects/flights/) | U.S. BTS, 2025 | [Scheduled departure bands, cancellations and late arrivals](projects/flights/) |

Both are independent, AI-assisted projects. The pages share `projects/study.css` and `projects/study.js`. Each project has its own README, rebuild script, SQL, aggregate data, dashboard and CSV exports.

## Supporting and archived work

- [FHIR ETL & data quality](projects/fhir-quality/): original graduate team context plus a separate AI-assisted demo. Individual academic task ownership is not documented; the original team is credited.
- [AI workflow cost model](projects/ai-value/): a supporting synthetic scenario analysis with illustrative costs and workload assumptions.
- [Appointment operations](projects/operations/) and [reporting migration](projects/migration/) are additional synthetic exercises retained at their existing URLs.
- [Sleep & physical activity](projects/sleep-study/) is an archived academic case study and is not featured on the homepage.

The prescription-spending repository also contains an **unfinished Power BI extension**. File/schema checks do not verify Power BI Desktop refresh, DAX evaluation or rendering. It is not showcased as a completed report.

## Run locally

```bash
python -m http.server 8000
```

Open `http://localhost:8000/`. HTTP is required for dashboards that load JSON. The homepage works without a framework or a build step. Main content and the default case-study charts remain readable without JavaScript. Motion respects reduced-motion preferences. The circuit illustration and the project sphere have independent pause controls.

The featured comparison uses 2023 and 2024 `claims` and `spend_cents` in [the Part D data](projects/prescription-spending/data.json) for the selected GLP-1/GIP drugs and all listed products. Both views share a percentage scale. The volume component holds the 2023 average per fill constant. The second component multiplies the change in that average by the 2024 fill count. Their sum equals the change in gross spending before rounding. Differences in drug mix and supply per fill affect these averages. Refresh the initial HTML and the inline `spend-data` together when updating the source period.

## Rebuild case studies

```bash
python projects/fhir-quality/pipeline.py
python projects/readmissions/download_source.py
python projects/readmissions/analysis.py
python projects/readmissions/build_page.py
python projects/build_case_studies.py
```

The last command builds FHIR and the archived Sleep page from their committed outputs. Original academic source code and annotated presentations are not distributed here. See each project's README for source requirements and tests.

## Check the site

```bash
python scripts/check_site.py
```

Requires Python 3.11+ and Node.js. Checks local links, anchors, assets, JSON and JavaScript syntax. Browser interactions and external destinations require separate checks.

## Maintenance

GitHub Pages publishes the root of `main`. Keep `.nojekyll`. The claims `demo/` mirrors the dashboard in `healthcare-claims-analytics`; prescription and AI project pages mirror their analysis repositories. Keep copies aligned when changing them.

The [Project Library light theme](https://devaharshagubbala07-hub.github.io/?theme=light) opens a shelf of seven clickable books. Use the project index, next and previous buttons or arrow keys to browse the case studies. Press Escape to return to the shelf. The [homepage](https://devaharshagubbala07-hub.github.io/) shows both choices on every visit, including reloads. Selecting a theme or switching modes in the header plays the destination’s silent 1.9-second DG intro. Skip intro or Escape goes straight to the selected theme. The Skip to portfolio shortcut opens dark mode immediately. Reduced motion or pausing the illustration bypasses both intros. [Dark mode](https://devaharshagubbala07-hub.github.io/?theme=dark), light mode and section links open directly; section links use the last selected theme when available. [Artwork and font credits](assets/README.md).

When updating the spending data, refresh the year buttons in `index.html` from `cohorts.incretin` in [data.json](projects/prescription-spending/data.json). Each amount is `spend_cents / 100000000000`, rounded to two decimals in billions of dollars. Update the accessible labels with the same values and check the chart scale.
