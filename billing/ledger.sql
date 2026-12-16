-- Design for a dedicated Cloudflare D1 billing database. Not deployed.
-- A unique reservation is created before requesting the payment link.
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS orders (
  order_code INTEGER PRIMARY KEY CHECK(order_code > 0 AND order_code <= 9007199254740991),
  uid TEXT NOT NULL CHECK(length(uid) BETWEEN 1 AND 128),
  plan TEXT NOT NULL CHECK(plan IN ('personal','group')),
  group_code TEXT CHECK(group_code IS NULL OR (length(group_code)=6 AND group_code NOT GLOB '*[^A-Z0-9]*')),
  amount INTEGER NOT NULL CHECK((plan='personal' AND amount=49000 AND group_code IS NULL)
                             OR (plan='group' AND amount=129000 AND group_code IS NOT NULL)),
  idempotency_key TEXT NOT NULL CHECK(length(idempotency_key) BETWEEN 16 AND 128),
  payment_link_id TEXT UNIQUE,
  checkout_url TEXT,
  status TEXT NOT NULL DEFAULT 'RESERVED' CHECK(status IN ('RESERVED','PENDING','PROCESSING','CANCELLED','EXPIRED','PAID')),
  created_at INTEGER NOT NULL,
  paid_at INTEGER,
  CHECK((status='PAID' AND payment_link_id IS NOT NULL AND paid_at IS NOT NULL) OR (status!='PAID' AND paid_at IS NULL)),
  UNIQUE(uid,idempotency_key)
);
CREATE INDEX IF NOT EXISTS orders_by_user ON orders(uid,created_at DESC);
-- A settled order is permanent: resending the same event must not produce an extra paid period.
CREATE TABLE IF NOT EXISTS settlements (
  order_code INTEGER PRIMARY KEY REFERENCES orders(order_code),
  uid TEXT NOT NULL,
  plan TEXT NOT NULL,
  group_code TEXT,
  amount INTEGER NOT NULL,
  paid_at INTEGER NOT NULL
);
CREATE TRIGGER IF NOT EXISTS reject_direct_paid_insert
BEFORE INSERT ON orders WHEN NEW.status='PAID'
BEGIN SELECT RAISE(ABORT,'reserve order before settling'); END;
CREATE TRIGGER IF NOT EXISTS immutable_order_identity
BEFORE UPDATE ON orders WHEN NEW.uid != OLD.uid OR NEW.order_code != OLD.order_code OR NEW.plan != OLD.plan
  OR NEW.group_code IS NOT OLD.group_code OR NEW.amount != OLD.amount OR NEW.idempotency_key != OLD.idempotency_key
  OR NEW.created_at != OLD.created_at OR (OLD.payment_link_id IS NOT NULL AND NEW.payment_link_id IS NOT OLD.payment_link_id)
BEGIN SELECT RAISE(ABORT,'immutable order identity'); END;
CREATE TRIGGER IF NOT EXISTS paid_order_immutable
BEFORE UPDATE ON orders WHEN OLD.status='PAID' AND (NEW.status!='PAID' OR NEW.paid_at != OLD.paid_at)
BEGIN SELECT RAISE(ABORT,'paid order is final'); END;
CREATE TRIGGER IF NOT EXISTS settle_once
AFTER UPDATE OF status ON orders WHEN NEW.status='PAID' AND OLD.status!='PAID'
BEGIN
  INSERT INTO settlements(order_code,uid,plan,group_code,amount,paid_at)
    VALUES(NEW.order_code,NEW.uid,NEW.plan,NEW.group_code,NEW.amount,NEW.paid_at);
END;
-- No entitlement table is created until benefits, seats, period and grace/cancellation policies are finalized.
