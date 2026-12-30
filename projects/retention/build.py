"""Rebuild the public aggregate from UCI Online Retail; one local archive, no API key."""
import json
import sqlite3
import sys
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

import openpyxl

ROOT = Path(__file__).resolve().parent


def lines(sheet):
    for invoice, sku, item, qty, stamp, price, customer, country in sheet.iter_rows(
        min_row=2, values_only=True
    ):
        cents = int((Decimal(str(price)) * 100).quantize(1, rounding=ROUND_HALF_UP))
        yield (str(invoice), str(sku).strip().upper(), str(item or '').strip(),
               int(qty), stamp.date().isoformat(), cents, int(customer) if customer else None)


def load(db, archive):
    db.execute("""CREATE TABLE raw(invoice TEXT, sku TEXT, item TEXT, qty INTEGER,
                day TEXT, pence INTEGER, buyer INTEGER)""")
    with ZipFile(archive) as bundle, bundle.open('Online Retail.xlsx') as stream:
        book = openpyxl.load_workbook(stream, read_only=True, data_only=True)
        db.executemany('INSERT INTO raw VALUES (?,?,?,?,?,?,?)', lines(book.active))
        book.close()
    db.commit()


def report(db):
    db.executescript((ROOT / 'analysis.sql').read_text())
    db.row_factory = sqlite3.Row
    data = {name: [dict(r) for r in db.execute('SELECT * FROM ' + name)]
            for name in ('audit', 'cohorts', 'monthly', 'products')}
    audit = data['audit'][0]
    assert audit['rows'] == 541909 and audit['end'] == '2011-12-09'
    assert len(data['cohorts']) == 9 and len(data['monthly']) == 12
    for r in data['cohorts'] + data['products']:
        assert 0 <= r['r30'] <= r['r60'] <= r['r90'] <= r['buyers']
    assert sum(r['buyers'] for r in data['cohorts']) == db.execute(
        "SELECT count(DISTINCT buyer) FROM sales WHERE day < '2011-09-01'").fetchone()[0]
    assert sum(r['first'] + r['prior'] for r in data['monthly']) == db.execute(
        "SELECT sum(qty*pence) FROM sales WHERE day < '2011-12-01'").fetchone()[0]
    assert data['monthly'][0]['prior'] == 0
    (ROOT / 'data.json').write_text(json.dumps(data, indent=2) + '\n')


if __name__ == '__main__':
    with TemporaryDirectory() as tmp:
        conn = sqlite3.connect(Path(tmp) / 'retail.sqlite')
        load(conn, sys.argv[1])
        report(conn)
        conn.close()
