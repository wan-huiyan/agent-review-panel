# Plan: move the orders database to a new server

## Goal
Move the orders database to the new server.
Success means: every value matches the old database, no order is lost, and the shop is down for less than 15 minutes.

## Facts
- The orders database holds 120 million rows.
- The copy tool loads 2,000 rows per second (measured).
- A billing report runs against the primary database every night at 02:00 and takes about 20 minutes.
- The table `daily_export` is emptied and rebuilt from the other tables by that report every night.

## Steps
1. Tuesday 23:00: take a snapshot of the old database.
2. Wednesday 00:00 to 04:00: load the snapshot into the new server. The full load fits in this window.
3. Wednesday 09:00: switch on dual writes, so every write goes to both servers. Reads stay on the old server.
4. Do not copy `daily_export`. The first nightly report on the new server rebuilds it.
5. Thursday: compare the row count of every copied table on both servers. If the counts match, the data is verified.
6. Saturday 01:55 to 02:05: cut over. Point the application and the billing report at the new server. Dual writes continue for one week.
7. Saturday 09:00: delete the old database so we stop paying for it.

## Rollback
If a problem is found in the first week after cut-over, point the application back at the old database.
