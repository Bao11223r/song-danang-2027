import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
const sql=readFileSync(new URL("./ledger.sql",import.meta.url),"utf8");
const make=()=>{const db=new DatabaseSync(":memory:");db.exec(sql);return db;};
const insert=(db,code=123,uid="owner",plan="personal",group=null,amount=49000,idem="00000000-0000-0000-0000-000000000001")=>{
  db.prepare("INSERT INTO orders(order_code,uid,plan,group_code,amount,idempotency_key,created_at) VALUES(?,?,?,?,?,?,?)").run(code,uid,plan,group,amount,idem,1000);
};
test("price check and group scope are enforced at database level",()=>{
  const db=make();insert(db);
  assert.throws(()=>insert(db,124,"u","personal",null,1),/CHECK/);
  assert.throws(()=>insert(db,125,"u","group",null,200000),/CHECK/);
  assert.throws(()=>insert(db,126,"u","group","BAD!",200000),/CHECK/);
  assert.throws(()=>insert(db,128,"u","group","ABC123",129000),/CHECK/); // Giá cũ không còn hợp lệ
  insert(db,127,"u","group","ABC123",200000);
  db.close();
});
test("idempotency key per user and payment link uniqueness",()=>{
  const db=make();insert(db);
  assert.throws(()=>insert(db,124),/UNIQUE/);
  insert(db,124,"another");
  db.prepare("UPDATE orders SET payment_link_id=?,checkout_url=?,status='PENDING' WHERE order_code=?").run("link","url",123);
  assert.throws(()=>db.prepare("UPDATE orders SET payment_link_id=? WHERE order_code=?").run("link",124),/UNIQUE/);
  db.close();
});
test("settlement is atomic, immutable and one per order even when repeated",()=>{
  const db=make();insert(db);
  assert.throws(()=>db.prepare("UPDATE orders SET status='PAID',paid_at=? WHERE order_code=?").run(2000,123),/CHECK/);
  db.prepare("UPDATE orders SET payment_link_id='link',status='PENDING' WHERE order_code=123").run();
  const settle=db.prepare("UPDATE orders SET status='PAID',paid_at=? WHERE order_code=? AND status!='PAID'");
  assert.equal(settle.run(2000,123).changes,1);
  assert.equal(settle.run(3000,123).changes,0);
  assert.equal(db.prepare("SELECT count(*) AS n FROM settlements").get().n,1);
  assert.equal(db.prepare("SELECT paid_at FROM settlements").get().paid_at,2000);
  assert.throws(()=>db.prepare("UPDATE orders SET status='PENDING',paid_at=NULL WHERE order_code=123").run(),/paid order is final/);
  assert.throws(()=>db.prepare("UPDATE orders SET amount=1 WHERE order_code=123").run(),/immutable order identity/);
  assert.throws(()=>db.prepare("UPDATE orders SET uid='other' WHERE order_code=123").run(),/immutable order identity/);
  db.close();
});
