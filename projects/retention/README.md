# E-commerce retention & revenue

[Interactive dashboard](https://devaharshagubbala07-hub.github.io/projects/retention/) · [SQL](analysis.sql) · [Python](build.py) · [Aggregate data](data.json)

**Would a day-30 win-back campaign get credit for purchases that would happen anyway?** This historical case study follows shoppers at a UK online retailer selling gifts to consumers and wholesalers. It uses purchase dates rather than invoice counts so a split checkout does not count as a return visit.

| Cumulative window | Repeat buyers | Share of 3,314 |
| --- | ---: | ---: |
| 30 days | 615 | 18.6% |
| 60 days | 1,145 | 34.6% |
| 90 days | 1,494 | 45.1% |

Of 2,699 shoppers without a repeat by day 30, **879 (32.6%)** bought again by day 90. I would randomly assign eligible shoppers at day 31 to a reminder or a holdout. Compare gross sales per assigned shopper through day 90, then check margin, discounts and unsubscribe costs before expanding the program. These records do not identify prior outreach; they cannot establish incremental lift.

**How sensitive is that conclusion?** The first month includes shoppers whose earlier history is invisible. Drop December 2010 and the 90-day share falls to **40.5%** (983 of 2,430). The dashboard lets you run that comparison. Product rankings use the full sample, with at least 100 different first-day buyers per SKU. Each person can appear under multiple products; rankings are descriptive, not evidence of a product effect.

**Where did sales growth come from?** From October to November 2011, gross sales from previously observed buyers rose by about £164,799 while first-month sales fell by £28,297. Prior-month customers accounted for 88.2% of November gross sales. Review stock availability for returning buyers before allocating the whole holiday budget to acquisition. The history of known buyers gets longer every month, so this share alone is not a loyalty measure.

## Definitions and checks

- Source: Chen, D. (2015). [Online Retail](https://doi.org/10.24432/C5BW33) [Dataset]. UCI Machine Learning Repository. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: filtered lines, aggregated purchases, calculated cohorts and monthly sales. Covers 1 December 2010 to 9 December 2011.
- Of 541,909 lines, 527,725 had a positive price and quantity, no cancellation prefix and a stock code starting with five digits. This merchandise proxy can exclude atypical SKUs. 396,337 also had a customer ID. Unlinked sales and refunds are excluded; amounts are gross merchandise sales, not net revenue. Retained lines use unit prices rounded to the penny. No customer IDs are published.
- First observed purchase month sets the cohort. The next distinct buying date must fall 1–30, 1–60 or 1–90 days later. Only whole entry months with 90 days of follow-up qualify (December 2010 through August 2011). Buyers without a second date stay in the denominator.
- The sales chart covers the 12 complete months. All sales in a buyer’s first observed month are in the first-month segment, even second orders. Every later month is in the prior-month segment. December 2011 is partial and excluded from this chart.
- The build checks source coverage, cumulative counts, unique eligible buyers and agreement of monthly totals with source line amounts.

## Reproduce

From this folder with Python 3.11+ and SQLite with window functions:

```sh
python -m pip install openpyxl==3.1.5
curl -fL 'https://archive.ics.uci.edu/static/public/352/online+retail.zip' -o /tmp/online-retail.zip
python build.py /tmp/online-retail.zip
```

Serve the repository root over HTTP as described in the [portfolio README](../../README.md). The dashboard reads data.json; CSV downloads use aggregate data only. This is an independent, AI-assisted portfolio project.
