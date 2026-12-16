# Sóng Travel Companion Beta
## Entry points (after a reviewed merge)
- app/song-v2.html: copy of the original app shell, with one new stylesheet and one new module appended; loads existing auth, vault, data, animations and model selector. New Beta button requires a locally unlocked cloud-linked profile. Uses read-only profile data and existing authenticated Worker. No changes to original app files.
- upgrade-v2/travel.html: separate non-authenticated travel tool, offline cache restricted to upgrade-v2 scope. First successful load online required. No automatic persistence or sensitive data caching.
## New capabilities
- Financial calculation, room groups, catalog filter, consent-based group budget, itinerary with user-supplied cost/time/opening constraints, explicit error handling, simulated mascot mood, optional Web Speech, weather from Open-Meteo, text itinerary export.
- Encrypted personal preferences in separate localStorage records with existing vault key and owner-bound AES-GCM additional data; not synced. Password/key change may make previous preferences unreadable; delete and re-create them.
- AI via existing Worker; optional explicit sharing of most recent calculation. No automatic sharing of saved preferences or ledger data. The model can propose one allowlisted tool via strict JSON; user confirms and the tool uses visible inputs. Optional explicit preference sharing. This is read-only app-mediated tool selection, not native provider function calling.
- Existing app's notifications stay unchanged. New advice triggers on user action only, not on a new background schedule.
## Limitations
No live hotel inventory, pricing, traffic or events API; no booking, autonomous actions, real-time routing, cross-device memory, automatic background alerts or voice lip sync. Weather limited to 7 days; source Open-Meteo https://open-meteo.com/en/docs. Web Speech support and network usage vary. Catalog date from existing hours.js, not a new verification. Room suggestions for mixed groups still require explicit separation decisions. Group consent is user-attested, not verified per account.
## Test
node --test upgrade-v2/*.test.mjs
python -m pytest tests/test_companion_v2.py -q
CI and real device testing, including login/logout, vault changes, Worker, offline reopening and iOS audio, before merge/deploy. No API secrets added.

## Đồng bộ tùy chọn
Người dùng có thể sao chép bộ nhớ sở thích vào hồ sơ mã hóa hiện tại (trường songCompanionMemoryV2) bằng nút xác nhận riêng, sau đó đọc lại trên thiết bị khác. Dùng saveDb/Cloud.queue hiện tại; không thêm quy tắc Firestore, không khẳng định đã đồng bộ máy chủ khi mới lưu trên máy. Có nút xóa bản trong hồ sơ riêng với bản cục bộ. Không tự ghi sổ quỹ.
