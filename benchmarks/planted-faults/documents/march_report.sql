-- March 2026 sales report (SQLite).
--
-- Tables:
--   customers(id, country)
--   orders(id, customer_id, created_at TEXT 'YYYY-MM-DD HH:MM:SS', total_cents INTEGER, status)
--   order_items(id, order_id, sku, qty)          several rows per order
--   refunds(id, order_id UNIQUE, amount_cents, reason)   at most one per order; reason is never null

-- Q1. Revenue (sum of order totals) and number of items sold, per country.
SELECT c.country,
       SUM(o.total_cents) AS revenue_cents,
       SUM(i.qty) AS items
FROM orders o
JOIN customers c ON c.id = o.customer_id
JOIN order_items i ON i.order_id = o.id
WHERE o.status = 'paid'
  AND o.created_at >= '2026-03-01' AND o.created_at < '2026-04-01'
GROUP BY c.country
ORDER BY c.country;

-- Q2. Net revenue: every paid March order, minus refunds that were not for fraud.
SELECT SUM(o.total_cents) - COALESCE(SUM(r.amount_cents), 0) AS net_cents
FROM orders o
LEFT JOIN refunds r ON r.order_id = o.id
WHERE o.status = 'paid'
  AND o.created_at BETWEEN '2026-03-01' AND '2026-03-31'
  AND r.reason <> 'fraud';

-- Q3. Share of March buyers who bought more than once, from 0 to 1.
WITH per_customer AS (
  SELECT customer_id, COUNT(*) AS n
  FROM orders
  WHERE status = 'paid'
    AND created_at >= '2026-03-01' AND created_at < '2026-04-01'
  GROUP BY customer_id
)
SELECT SUM(n > 1) / COUNT(*) AS repeat_rate
FROM per_customer;

-- Q4. Average order value across all paid March orders.
WITH by_country AS (
  SELECT c.country, AVG(o.total_cents) AS avg_cents
  FROM orders o
  JOIN customers c ON c.id = o.customer_id
  WHERE o.status = 'paid'
    AND o.created_at >= '2026-03-01' AND o.created_at < '2026-04-01'
  GROUP BY c.country
)
SELECT AVG(avg_cents) AS average_order_cents
FROM by_country;

-- Q5. Number of paid March orders for every customer, including customers with none.
SELECT c.id, COUNT(o.id) AS march_orders
FROM customers c
LEFT JOIN orders o
  ON o.customer_id = c.id
 AND o.status = 'paid'
 AND o.created_at >= '2026-03-01' AND o.created_at < '2026-04-01'
GROUP BY c.id
ORDER BY c.id;
