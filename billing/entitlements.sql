-- Execute after ledger.sql. Timestamps are epoch milliseconds; duration is explicit 30 days.
CREATE TABLE IF NOT EXISTS trials (
  uid TEXT PRIMARY KEY,
  started_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL CHECK(expires_at = started_at + 604800000)
);
CREATE TABLE IF NOT EXISTS subscriptions (
  scope TEXT PRIMARY KEY,
  plan TEXT NOT NULL CHECK(plan IN ('personal','group')),
  expires_at INTEGER NOT NULL,
  last_order_code INTEGER NOT NULL REFERENCES orders(order_code)
);
-- Runs in the same transaction as the settlement INSERT, once per uniquely paid order.
CREATE TRIGGER IF NOT EXISTS grant_month_once
AFTER INSERT ON settlements
BEGIN
  INSERT INTO subscriptions(scope,plan,expires_at,last_order_code)
    VALUES(CASE WHEN NEW.plan='group' THEN 'group:'||NEW.group_code ELSE 'uid:'||NEW.uid END,
           NEW.plan,NEW.paid_at + 2592000000,NEW.order_code)
  ON CONFLICT(scope) DO UPDATE SET
    expires_at=MAX(subscriptions.expires_at,NEW.paid_at)+2592000000,
    last_order_code=NEW.order_code;
END;
