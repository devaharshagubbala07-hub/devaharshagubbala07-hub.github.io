-- Unit: positive-price merchandise lines. Keep repeat lines as supplied.
CREATE TEMP VIEW goods AS
SELECT * FROM raw
WHERE invoice NOT LIKE 'C%' AND qty > 0 AND pence > 0
  AND sku GLOB '[0-9][0-9][0-9][0-9][0-9]*';

CREATE TEMP TABLE audit AS
SELECT count(*) AS rows, min(day) AS start, max(day) AS end,
       (SELECT count(*) FROM goods) AS goods,
       (SELECT count(*) FROM goods WHERE buyer IS NOT NULL) AS linked
FROM raw;

CREATE TEMP TABLE sales AS SELECT * FROM goods WHERE buyer IS NOT NULL;
CREATE INDEX by_buyer ON sales(buyer,day);

-- Collapse split invoices on the same day before finding a second purchase.
CREATE TEMP TABLE days AS
SELECT buyer, day, sum(qty*pence) AS gross
FROM sales GROUP BY buyer,day;

CREATE TEMP TABLE shoppers AS
WITH ordered AS (
    SELECT buyer, day, lead(day) OVER visits AS second, row_number() OVER visits AS n
    FROM days WINDOW visits AS (PARTITION BY buyer ORDER BY day)
)
SELECT buyer, day AS first_day, substr(day,1,7) AS cohort,
       CAST(julianday(second) - julianday(day) AS INTEGER) AS gap
FROM ordered WHERE n = 1;

-- All shoppers in a given cohort must be observable for the full 90 days.
CREATE TEMP TABLE eligible AS
SELECT *, coalesce(gap<=30,0) AS d30, coalesce(gap<=60,0) AS d60,
       coalesce(gap<=90,0) AS d90
FROM shoppers
WHERE date(first_day,'start of month','+1 month','-1 day','+90 days')
      <= (SELECT end FROM audit);

CREATE TEMP TABLE cohorts AS
SELECT cohort, count(*) AS buyers, sum(d30) AS r30, sum(d60) AS r60, sum(d90) AS r90
FROM eligible GROUP BY cohort ORDER BY cohort;

-- Revenue split by first observed MONTH (not order); all amounts in pence.
CREATE TEMP TABLE monthly AS
SELECT substr(day,1,7) AS month,
       sum(CASE WHEN substr(day,1,7)=cohort THEN gross ELSE 0 END) AS first,
       sum(CASE WHEN substr(day,1,7)>cohort THEN gross ELSE 0 END) AS prior
FROM days JOIN shoppers USING(buyer)
WHERE day < (SELECT date(end,'start of month') FROM audit)
GROUP BY month ORDER BY month;

-- One first-day buyer per SKU. Take the most common description per SKU.
CREATE TEMP TABLE products AS
WITH basket AS (
    SELECT DISTINCT e.buyer,s.sku,e.d30,e.d60,e.d90
    FROM eligible e JOIN sales s ON e.buyer=s.buyer AND e.first_day=s.day
), names AS (
    SELECT sku,item,row_number() OVER(PARTITION BY sku ORDER BY count(*) DESC,item) AS n
    FROM sales GROUP BY sku,item
)
SELECT b.sku, n.item, count(*) AS buyers, sum(d30) AS r30, sum(d60) AS r60, sum(d90) AS r90
FROM basket b JOIN names n ON b.sku=n.sku AND n.n=1
GROUP BY b.sku,n.item HAVING count(*)>=100 ORDER BY buyers DESC,b.sku;
