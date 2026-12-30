"""Aggregate a year of BTS operating-carrier files into a compact public dashboard."""
from pathlib import Path
from zipfile import ZipFile
from urllib.request import urlretrieve
from tempfile import TemporaryDirectory
import json
import sqlite3
import sys

import pandas as pd

ROOT = Path(__file__).resolve().parent
BASE = 'https://www.transtats.bts.gov/PREZIP/On_Time_Reporting_Carrier_On_Time_Performance_1987_present_2025_'
FIELDS = ['FlightDate', 'Origin', 'Reporting_Airline', 'CRSDepTime', 'ArrDel15',
          'ArrDelay', 'Cancelled', 'Diverted']
AIRPORTS = ['IND', 'ORD', 'DTW', 'CVG', 'STL', 'CMH']


def build(cache, db):
    cache.mkdir(parents=True, exist_ok=True)
    totals = dict(scheduled=0, canceled=0, late=0, measured=0)
    for month in range(1,13):
        path = cache / f'{month:02}.zip'
        if not path.exists():
            urlretrieve(f'{BASE}{month}.zip', path)
        with ZipFile(path) as z, z.open(next(n for n in z.namelist() if n.endswith('.csv'))) as csv:
            for frame in pd.read_csv(csv, encoding='latin-1', usecols=FIELDS, chunksize=70000):
                f = frame[frame.Origin.isin(AIRPORTS)]
                assert f.FlightDate.str.startswith(f'2025-{month:02}-').all()
                assert f.CRSDepTime.between(0,2359).all() and (f.CRSDepTime%100 < 60).all()
                assert f.Cancelled.isin([0,1]).all() and f.Diverted.isin([0,1]).all()
                ok = (f.Cancelled == 0) & (f.Diverted == 0) & f.ArrDelay.notna()
                totals['scheduled'] += len(f)
                totals['canceled'] += int(f.Cancelled.sum())
                totals['measured'] += int(ok.sum())
                totals['late'] += int((ok & (f.ArrDelay>=15)).sum())
                f.to_sql('flights', db, if_exists='append', index=False)
        print('Processed', month, flush=True)

    db.row_factory = sqlite3.Row
    rows = [dict(r) for r in db.execute((ROOT / 'analysis.sql').read_text())]
    for name, value in totals.items():
        assert value == sum(row[name] for row in rows), name
    assert all(0 <= r['late'] <= r['measured'] <= r['scheduled']-r['canceled'] for r in rows)
    assert db.execute('SELECT count(DISTINCT FlightDate) FROM flights').fetchone()[0] == 365
    assert {r['airport'] for r in rows} == set(AIRPORTS)
    (ROOT / 'data.json').write_text(json.dumps(rows, separators=(',', ':')) + '\n')
    print(totals)


if __name__ == '__main__':
    with TemporaryDirectory() as tmp:
        conn = sqlite3.connect(Path(tmp) / 'flights.sqlite')
        build(Path(sys.argv[1]), conn)
        conn.close()
