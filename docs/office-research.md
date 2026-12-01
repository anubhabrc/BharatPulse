# Office verification pipeline

Updated 1 December 2026 after the user's request to accelerate office coverage. Research throughput increases through prioritized batches and shared evidence, while accepted building/campus requirements remain unchanged.

## Current split

K02 reviewed 20 cases: 17 accepted, three held. The map now has 107 accepted offices in a 655-record Bengaluru cohort. All original 90 office objects and historical funding snapshots remain unchanged. Thirteen existing archive companies gained primary-sourced product descriptions; unknown founders/years stay unknown. Exact case decisions and evidence are in `data/office-research-k02-2026-12-01.json`.

The remaining 548 cases split into 23 reserved for Codex (20 next cases plus Hevo Data, Licious and Kluisz.ai follow-ups) and 525 Gemini research assignments. The source of Codex reservations is `data/office-research-reserved.json`. Gemini has not been dispatched by Codex; a ready-to-paste brief and research packet are saved in the current chat's outputs. The packet manifest lists 53 batches of at most 10 companies, with 38 named-office leads first. One worker/file prevents duplicate research; return each batch immediately instead of waiting for the whole queue.

## Reproduce an assignment packet

```sh
npm run offices:assign -- --out /absolute/new-packet-folder --supplier /absolute/active_directory.json --reserve data/office-research-reserved.json --as-of YYYY-MM-DD
```

Run from the repository root. The exporter joins canonical catalog identities to the current office inventory. The supplier only supplies discovery leads and prioritization. It never changes accepted data. The generated manifest records source hashes, assignment counts and reservations; every pending company must belong to exactly one lane. Use a new packet directory once workers begin; do not overwrite active assignments. Existing manually accepted building/campus references can speed exact shared-place matches, but company-specific pins must not be reused as if they identify an entire campus.

## Research return contract

Each returned JSON uses the generated `research-return.schema.json` and exact batch/company slugs. Outcomes are `proposed`, `needs_review` or `no_public_office`; research candidates never carry `review_status=accepted`. Each proposed office needs primary address evidence plus an independently matched named building/campus OSM feature or an explicit destination coordinate actually linked by the company. A Google embed camera/viewport centre is not a destination. City/street centres, unsupported residential polygons, delivery cities and scraped third-party pins remain leads.

Optional product profiles need a matching company slug, primary product evidence and actual check date. Missing founders/year remain empty/null. Neither a profile nor an office review silently admits or merges an archive identity under the broader directory policy.

```sh
npm run offices:review -- --assignment /absolute/packet/batches/G01.json --result /absolute/packet/returns/G01.json --as-of YYYY-MM-DD
```

This command is read-only. It checks shape, complete/unique assignment coverage, already-accepted collisions, dates, company/profile matching and coordinate/provenance constraints. Passing validation does not establish that cited pages say what a worker claims. Codex must still open/check those primary and coordinate sources before updating accepted datasets.

## Publishing checkpoints

Review batches of about 20 companies and publish accepted groups without waiting for difficult cases. Preserve evidence-bearing holds with specific missing/conflicting facts. Update accepted offices, review inventory and optional sourced profiles together. Preserve original coordinates and archive/funding/jobs/news refresh ownership. Verify shared-location identities, counts, tests/build and deployed API before reporting release. Update `docs/completion-queue.md`, `docs/ui-fix-checklist.md`, the roadmap and recovery handoff after each group. Do not promise every unlocated record will produce a public office point.
