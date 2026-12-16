# Sóng AI — Product readiness (2026-12-16)
## What the product does
Vietnamese trip-saving assistant for groups, with a private encrypted profile, group planning, budgeting, hotel catalog, and optional AI.
- Original site: https://bao11223r.github.io/song-danang-2027/
- Companion beta: https://bao11223r.github.io/song-danang-2027/app/song-v2.html
- Travel tools: https://bao11223r.github.io/song-danang-2027/upgrade-v2/travel.html
- Pilot and voluntary feedback: https://bao11223r.github.io/song-danang-2027/pilot/
These are release targets, not evidence of availability. Check smoke test.
## Deployment
Read OPERATIONS.md for existing architecture. The old README's local-only/rule-only description is historical: current app includes Firebase Auth/Firestore, encrypted sync, Cloudflare Worker, PWA, group collaboration and model selection.
GitHub Actions secrets required: CLOUDFLARE_API_TOKEN (least-privilege Worker deployment) and CLOUDFLARE_ACCOUNT_ID. Set them in Settings > Secrets and variables > Actions; never commit tokens. Then run the existing Deploy máy chủ AI workflow and confirm Deploy and Kiểm tra máy chủ sau deploy actually ran (not skipped). The new Product readiness workflow fails its configuration job if either secret is missing. It does not deploy or expose secrets.
## Quality
Run node scripts/product-load.mjs 10000 for deterministic synthetic local algorithm work. It is not a backend load test or proof of simultaneous users. Run node scripts/product-smoke.mjs to check public pages and unauthenticated Worker CORS/auth. It is not an authenticated end-to-end test. Full CI still required. For true backend load use an isolated staging project with explicit authorization, budget caps and representative data; no load tests against production.
## Privacy and security release blockers
- Current app/diag.js captures excerpts of chat in a device-global diagnostic queue. Numeric masking is not sufficient for sensitive content; queue may survive logout and be attributed to a subsequent account. Before a public rollout, switch diagnostics to opt-in technical metadata only, scope/clear queues per authenticated user, and test account switching. Until fixed, do not represent diagnostics as anonymous and advise turning off automatic error reports in Settings. Do not enter real secrets in chat.
- Current Firestore rules allow public reads of encrypted push registrations; review access model and service identity before changing to avoid breaking existing notifications. Member contribution/fund fields lack explicit nonnegative bounds; test rules against the emulator and validate server-side invariants. Repo rules are not proof of live rules. Avoid direct production changes without a staging and migration plan.
- Verify deletion/export, consent, incident response and real-device privacy. No independent audit performed.
## Product validation
Start with five groups. Use pilot voluntary feedback and interviews; expand to 20 groups only after critical issues are resolved. No payment collection in beta. Targets: onboarding >=70%, task completion >=80%, satisfaction >=4/5, 30-day retention >=30%. All are goals, not measured results. Keep a cohort denominator and reporting period. Check willingness to pay separately.
## Remaining
Live hotel inventory/pricing and routing require authorized providers, licensing and cost estimates. No claims of live availability or paid service. Device tests, staging load, security review, real-user evidence and cost tracking are necessary for a commercial launch.
