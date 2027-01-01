// Tạo bản deploy của máy chủ AI: bỏ các "export" phụ (chỉ để test), giữ export default.
// Cloudflare chỉ coi export default là điểm vào; các export phụ có thể bị coi là entrypoint lạ.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const src = readFileSync(new URL("../worker/song-ai.js", import.meta.url), "utf8");
const out = src.replace(/^export (async function|function|const) /gm, "$1 ").replace('"../billing/service.mjs"', '"../../billing/service.mjs"').replace('"../app/system.js"', '"../../app/system.js"');
if ((out.match(/^export /gm) || []).length !== 1) throw Error("bản deploy phải còn đúng một export default");
mkdirSync(new URL("../worker/.build/", import.meta.url), { recursive: true });
writeFileSync(new URL("../worker/.build/song-ai.js", import.meta.url), out);
console.log("worker/.build/song-ai.js", out.length, "ký tự");
