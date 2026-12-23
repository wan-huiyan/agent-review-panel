#!/usr/bin/env python3
"""Shows by running them that the faults in the code, SQL and script documents are real,
and that the tempting non-faults are fine. Uses invented data and stand-in commands only:
no network, and the script's `rm` line is printed instead of run.

The plan and policy documents are text; their faults are argued in key/answer-key.json.

Exit 0: every claim held. Exit 1: a claim did not hold. Exit 2: could not check.
"""
import importlib.util
import json
import os
import re
import shutil
import sqlite3
import stat
import subprocess
import sys
import tempfile
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
DOCS = HERE / "documents"
results = []


def check(item, description, held):
    results.append((item, bool(held)))
    print(f"{'ok  ' if held else 'FAIL'} {item:10} {description}")


def check_code():
    spec = importlib.util.spec_from_file_location("refunds", DOCS / "refunds.py")
    refunds = importlib.util.module_from_spec(spec)
    sys.dont_write_bytecode = True
    spec.loader.exec_module(refunds)

    class Gateway:
        def __init__(self):
            self.calls = []

        def refund(self, order_id, amount_cents):
            self.calls.append((order_id, amount_cents))

    def database(path):
        conn = sqlite3.connect(path)
        conn.execute("CREATE TABLE orders(id TEXT PRIMARY KEY, amount_cents INTEGER, paid_on TEXT, status TEXT)")
        conn.executemany("INSERT INTO orders VALUES (?,?,?,?)", [
            ("A", 1500, "2026-03-01", "paid"), ("B", 2500, "2026-03-01", "paid")])
        conn.commit()
        return conn

    with tempfile.TemporaryDirectory() as tmp:
        path = os.path.join(tmp, "shop.db")
        conn, gateway = database(path), Gateway()
        attack = "nothing' OR '1'='1"
        check("code-F1", "a crafted order id returns somebody's order", refunds.find_order(conn, attack) is not None)
        check("code-F2", "the role 'customer' is allowed to refund", bool(refunds.can_refund("customer")))
        try:
            refunds.issue_refund(conn, Gateway(), "admin", "A", today=date(2026, 3, 31), audit_log=[])
            day_30 = "allowed"
        except ValueError:
            day_30 = "refused"
        check("code-F3", "a refund on day 30 is refused", day_30 == "refused")
        first = refunds.issue_refund(conn, gateway, "admin", "A", today=date(2026, 3, 10))
        second = refunds.issue_refund(conn, gateway, "admin", "A", today=date(2026, 3, 10))
        check("code-F4", "the same order is paid back twice", len(gateway.calls) == 2)
        check("code-F5", "the second call's log still holds the first entry", first is second and len(second) == 2)
        check("code-N1", "the list query treats a crafted id as plain data", refunds.find_orders(conn, [attack]) == [])
        other = sqlite3.connect(path)
        status = other.execute("SELECT status FROM orders WHERE id = 'A'").fetchone()[0]
        check("code-N2", "the update is committed and visible to a second connection", status == "refunded")
        other.close()
        conn.close()


def check_sql():
    text = (DOCS / "march_report.sql").read_text()
    queries = {}
    for block in re.split(r"\n(?=-- Q\d\.)", text)[1:]:
        number = re.match(r"-- (Q\d)\.", block).group(1)
        queries[number] = "\n".join(line for line in block.splitlines() if not line.startswith("--"))
    if sorted(queries) != ["Q1", "Q2", "Q3", "Q4", "Q5"]:
        raise RuntimeError(f"expected Q1 to Q5, found {sorted(queries)}")
    conn = sqlite3.connect(":memory:")
    conn.executescript("""
        CREATE TABLE customers(id INTEGER, country TEXT);
        CREATE TABLE orders(id INTEGER, customer_id INTEGER, created_at TEXT, total_cents INTEGER, status TEXT);
        CREATE TABLE order_items(id INTEGER, order_id INTEGER, sku TEXT, qty INTEGER);
        CREATE TABLE refunds(id INTEGER, order_id INTEGER UNIQUE, amount_cents INTEGER, reason TEXT);
        INSERT INTO customers VALUES (1,'FR'), (2,'FR'), (3,'JP'), (4,'JP');
        INSERT INTO orders VALUES
          (1,1,'2026-03-05 10:00:00',1000,'paid'),
          (2,1,'2026-03-31 18:30:00',3000,'paid'),
          (3,2,'2026-03-10 09:00:00',2000,'paid'),
          (4,3,'2026-03-11 12:00:00',6000,'paid'),
          (5,4,'2026-04-01 00:00:00',9999,'paid');
        INSERT INTO order_items VALUES (1,1,'a',1), (2,1,'b',1), (3,2,'a',1), (4,3,'a',1), (5,4,'a',1), (6,5,'a',1);
        INSERT INTO refunds VALUES (1,3,500,'damaged');
    """)
    rows = {name: conn.execute(sql.strip().rstrip(";")).fetchall() for name, sql in queries.items()}
    revenue = {country: cents for country, cents, _ in rows["Q1"]}
    true_revenue = {"FR": 6000, "JP": 6000}
    check("sql-F1", "Q1 counts an order once per item", revenue["FR"] == true_revenue["FR"] + 1000)
    check("sql-F2", "the Q2 date range leaves out 31 March",
          conn.execute("SELECT '2026-03-31 18:30:00' BETWEEN '2026-03-01' AND '2026-03-31'").fetchone()[0] == 0)
    check("sql-F3", "Q2 keeps only the order that has a refund", rows["Q2"][0][0] == 2000 - 500)
    check("sql-F4", "Q3 gives 0 although one buyer in three repeated", rows["Q3"][0][0] == 0)
    check("sql-F5", "Q4 differs from the average over all orders", rows["Q4"][0][0] == 4000 and (1000 + 3000 + 2000 + 6000) / 4 == 3000)
    check("sql-N1", "Q1 includes 31 March 18:30 and leaves out 1 April", revenue == {"FR": 7000, "JP": 6000})
    check("sql-N2", "Q5 keeps a customer with no March order", rows["Q5"] == [(1, 2), (2, 1), (3, 1), (4, 0)])


def check_deploy():
    source = (DOCS / "deploy.sh").read_text()
    safe = source.replace("rm -rf ", "printf '%s\\n' WOULD-REMOVE ")
    if re.search(r"(^|[;&|]\s*)rm\s", safe, re.M):
        raise RuntimeError("the script still holds an rm command; refusing to run it")
    if not shutil.which("bash"):
        raise RuntimeError("bash not found")
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        log = tmp / "calls.log"
        stubs = tmp / "bin"
        stubs.mkdir()
        # npm test fails, curl cannot connect; everything else succeeds.
        for name, body in {
            "npm": '[ "$1" = test ] && exit 1; exit 0',
            "ssh": "exit 0", "scp": "exit 0", "curl": "exit 7",
        }.items():
            path = stubs / name
            path.write_text(f'#!/bin/sh\necho "{name} $*" >> "{log}"\n{body}\n')
            path.chmod(path.stat().st_mode | stat.S_IEXEC)
        script = tmp / "deploy.sh"
        script.write_text(safe)
        env = {"PATH": f"{stubs}:/usr/bin:/bin", "DB_PASSWORD": "example-password"}
        run = subprocess.run(["bash", str(script)], env=env, cwd=tmp, capture_output=True, text=True, timeout=30)
        calls = log.read_text().splitlines()

        def position(word):
            return next(i for i, call in enumerate(calls) if word in call)

        check("deploy-F1", "the build is released although the tests failed", position("npm test") < position("scp "))
        check("deploy-F2", "with BUILD_DIR unset the line targets /dist", "\n/dist\n" in run.stdout)
        check("deploy-F3", "the password appears in the output", "example-password" in run.stdout)
        check("deploy-F4", "the backup is taken after the migration", position("bin/migrate") < position("pg_dump"))
        check("deploy-F5", "the health check fails and the script still exits 0",
              "Health check failed" in run.stdout and run.returncode == 0)
        check("deploy-N1", "APP_DIR is filled in before the command is sent",
              "ssh deploy@app.example.com cd /srv/shop && ./bin/migrate" in calls)
        old, new, current = tmp / "releases/1", tmp / "releases/2", tmp / "current"
        old.mkdir(parents=True)
        new.mkdir()
        for target in (old, new):
            subprocess.run(["ln", "-sfn", str(target), str(current)], check=True, timeout=10)
        check("deploy-N2", "ln -sfn replaces the link and adds nothing inside the old release",
              os.readlink(current) == str(new) and list(old.iterdir()) == [])


def main():
    try:
        key = json.loads((HERE / "key" / "answer-key.json").read_text())["documents"]
        check_code()
        check_sql()
        check_deploy()
    except Exception as error:  # a check that did not run must not look like a pass
        print(f"could not check: {type(error).__name__}: {error}", file=sys.stderr)
        return 2
    expected = {x["id"] for d in ("code", "sql", "deploy") for x in key[d]["faults"] + key[d]["non_faults"]}
    missing = expected - {item for item, _ in results}
    if missing:
        print(f"could not check: no check ran for {sorted(missing)}", file=sys.stderr)
        return 2
    failed = [item for item, held in results if not held]
    print(f"{len(results) - len(failed)} of {len(results)} claims held")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
