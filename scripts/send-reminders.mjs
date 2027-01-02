// Gửi thông báo nhắc góp quỹ mỗi sáng (chạy bằng GitHub Actions, xem .github/workflows/remind.yml).
// Đọc các đăng ký trong Firestore "push/*" (đã được khoá bằng khoá công khai bên dưới), mở bằng khoá bí mật
// VAPID_PRIVATE_KEY (lưu trong GitHub Secrets), rồi gửi thông báo cho ai hôm nay đến kỳ, mai đến kỳ, hoặc đang chậm.
import crypto from "node:crypto";
import * as webpush from "web-push"; // web-push 4 chỉ có export theo tên

const PUBLIC = "BBvK05Qf8PnIpjiH4klQQGqdxpktW7kT2qfZwrDAWnzwXJ_-fdl_iLhiuVHNoNZhV9fRrvmchg-LZ1-ZJdt9O5Q";
const PRIVATE = process.env.VAPID_PRIVATE_KEY;
const ROOT = "https://firestore.googleapis.com/v1/projects/song-danang/databases/(default)/documents/push";
const DRY = process.argv.includes("--dry");
if (!PRIVATE) { console.error("Thiếu VAPID_PRIVATE_KEY trong GitHub Secrets"); process.exit(1); }
webpush.setVapidDetails("https://bao11223r.github.io/song-danang-2027/", PUBLIC, PRIVATE);

const b64u = (s) => Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64");
function open(box) {
  const { e, iv, d } = JSON.parse(box);
  const ecdh = crypto.createECDH("prime256v1");
  ecdh.setPrivateKey(b64u(PRIVATE));
  const shared = ecdh.computeSecret(Buffer.from(e, "base64"));
  const key = Buffer.from(crypto.hkdfSync("sha256", shared, Buffer.alloc(0), Buffer.from("song-push-box"), 32));
  const raw = Buffer.from(d, "base64");
  const dec = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64"));
  dec.setAuthTag(raw.subarray(raw.length - 16));
  return JSON.parse(Buffer.concat([dec.update(raw.subarray(0, raw.length - 16)), dec.final()]).toString("utf8"));
}
// Ngày hôm nay theo giờ Việt Nam
const vnDate = (offsetDays = 0) => new Date(Date.now() + 7 * 3600e3 + offsetDays * 864e5).toISOString().slice(0, 10);
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
function pick(dates) {
  const today = vnDate(), tomorrow = vnDate(1);
  if (dates.includes(today)) return { tag: "due-" + today, title: "Việt Nam · Hôm nay đến kỳ góp quỹ 💰", body: "Mở app Việt Nam để xem số tiền kỳ này và quét QR góp quỹ cho chuyến Đà Nẵng nhé!" };
  const late = dates.filter((d) => d < today).sort()[0];
  if (late && daysBetween(late, today) % 3 === 0) return { tag: "late", title: "Việt Nam · Bạn đang chậm góp quỹ ⏳", body: "Còn kỳ góp chưa đủ tiền. Mở app Việt Nam để góp hoặc dời kỳ nhé." };
  if (dates.includes(tomorrow)) return { tag: "soon-" + tomorrow, title: "Việt Nam · Ngày mai đến kỳ góp quỹ 🗓️", body: "Chuẩn bị trước cho kỳ góp ngày mai nha!" };
  return null;
}
async function* docs() {
  let token = "";
  do {
    const r = await fetch(ROOT + "?pageSize=300" + (token ? "&pageToken=" + encodeURIComponent(token) : ""));
    if (!r.ok) throw new Error("Firestore " + r.status + " " + (await r.text()));
    const j = await r.json();
    for (const d of j.documents || []) yield d;
    token = j.nextPageToken || "";
  } while (token);
}
let sent = 0, skipped = 0, gone = 0, bad = 0;
for await (const d of docs()) {
  try {
    const { sub, dates } = open(d.fields.box.stringValue);
    const n = pick(dates || []);
    if (!n) { skipped++; continue; }
    if (DRY) { console.log("DRY", n.title); sent++; continue; }
    await webpush.sendNotification(sub, JSON.stringify(n), { TTL: 6 * 3600, urgency: "normal", topic: n.tag.slice(0, 32).replace(/[^A-Za-z0-9_-]/g, "") });
    sent++;
  } catch (e) {
    if (e.statusCode === 404 || e.statusCode === 410) gone++; else { bad++; console.error("Lỗi:", e.statusCode || "", e.message); }
  }
}
console.log(`Đã gửi ${sent}, không cần nhắc ${skipped}, đăng ký hết hạn ${gone}, lỗi ${bad}`);
