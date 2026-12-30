# Airline delays & operational performance

[Interactive dashboard](https://devaharshagubbala07-hub.github.io/projects/flights/) · [SQL](analysis.sql) · [Python](build.py) · [Aggregate data](data.json)

**Where should an operations team review connection buffers?** The dashboard starts at my home airport, Indianapolis. It compares 2025 domestic flights from IND with Chicago O’Hare, Cincinnati, Columbus, Detroit and St. Louis.

| Indianapolis departure | Late / measured arrivals | Canceled / scheduled |
| --- | ---: | ---: |
| Before 9 am | 1,686 / 15,555 (10.8%) | 192 / 15,772 (1.2%) |
| 9 am to noon | 942 / 7,428 (12.7%) | 70 / 7,512 (0.9%) |
| Noon to 3 pm | 1,638 / 7,472 (21.9%) | 77 / 7,572 (1.0%) |
| 3 to 6 pm | 2,281 / 8,177 (27.9%) | 197 / 8,396 (2.3%) |
| 6 pm onward | 2,602 / 7,841 (33.2%) | 235 / 8,094 (2.9%) |

Evening flights accounted for 28.4% of all late arrivals from IND, despite representing only 17.1% of departures. I would review tight connections and rebooking coverage in this window, then compare matched routes by weekday and season. Flight-level data cannot establish missed connections, passenger counts or the cause of this difference.

## Scope and methods

Source: [Bureau of Transportation Statistics, Reporting Carrier On-Time Performance](https://www.transtats.bts.gov/TableInfo.asp?gnoyr_VQ=FGJ). This is a selected six-airport sample of reported domestic legs from January through December 2025, not a national average. The [December archive](https://www.transtats.bts.gov/PREZIP/On_Time_Reporting_Carrier_On_Time_Performance_1987_present_2025_12.zip) illustrates the monthly source format. The rebuild script fetches all twelve.

- Departure bands use local scheduled time (CRSDepTime), left endpoint inclusive. Rates use summed counts, not an average of carrier percentages. The reporting carrier can differ from the brand on the ticket.
- **Late arrivals:** 149,974 of 627,398 measured flights arrived at least 15 minutes late. Canceled, diverted and unmeasured flights are excluded.
- **Cancellations:** 9,894 of 639,001 scheduled flights. The remaining 1,709 flights outside the measured and canceled sets are other outcomes, never assumed on time.
- The carrier sample filter applies only to the carrier ranking and uses the denominator of the selected metric. The CSV exports all underlying counts at the selected origin.
- The build checks all 365 dates, valid local departure times, outcome bounds and all six airports. It compares SQL totals based on ArrDel15 with an independent count from the signed ArrDelay in minutes.

## Reproduce

With Python 3.11+, from this folder:

```sh
python -m pip install pandas==2.2.3
python build.py /tmp/bts-2025
```

The script caches roughly 360 MB of monthly archives in the supplied directory, processes them in chunks and writes only grouped counts to data.json. Serve the repository root as described in the [portfolio README](../../README.md).

Independent, AI-assisted portfolio analysis. No employer or passenger records were used.
