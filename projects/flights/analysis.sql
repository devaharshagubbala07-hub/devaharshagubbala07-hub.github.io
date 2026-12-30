-- One row per scheduled leg in the source. Times are local, scheduled departures.
-- Preserve diversion / missing-arrival residuals: these are not on-time arrivals.
SELECT Origin AS airport, Reporting_Airline AS carrier,
       CASE WHEN CRSDepTime < 900 THEN 0 WHEN CRSDepTime < 1200 THEN 1
            WHEN CRSDepTime < 1500 THEN 2 WHEN CRSDepTime < 1800 THEN 3 ELSE 4 END AS band,
       count(*) AS scheduled,
       sum(CASE WHEN Cancelled=1 THEN 1 ELSE 0 END) AS canceled,
       sum(CASE WHEN Cancelled=0 AND Diverted=0 AND ArrDel15 IN (0,1)
                THEN 1 ELSE 0 END) AS measured,
       sum(CASE WHEN Cancelled=0 AND Diverted=0 AND ArrDel15=1
                THEN 1 ELSE 0 END) AS late
FROM flights
GROUP BY airport, carrier, band
ORDER BY airport, carrier, band;
