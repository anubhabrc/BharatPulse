# Temporary UI fix checklist — 30 November 2026

## N01 — office publication and supplementary address discovery

- [x] Check/fetch remote and preserve active research files.
- [x] Review102 proposed locations, retain three specific holds, and prepare99 source-qualified points plus98 neutral product descriptions.
- [x] Preserve original107 accepted objects, prior profiles and automated source snapshots; update inventory and field-level decision ledger.
- [x] Include sourced Bengaluru Rural facility inside navigable UI extent; preserve sourced coordinates and exact shared-building groups.
- [x] Implement and exercise staging-only Google-rendered address discovery, with resumable bounded batches and identity/coordinate boundaries.
- [x]109 tests, TypeScript and production webpack build.
- [x] Desktop/mobile/local and deployed map verification; push/checkpoint/recovery.

Current local counts206 offices/655Bengaluru/1,934catalog/216profiles. No Gemini assignment or return file changed. Final browser/deployment evidence follows.

N01 local validation:109 tests, TypeScript and production webpack build pass. Map API206features/206offices/655records; all three held cases remain unpinned. Desktop Ripplr selected inspector exposes exact company-published destination/address/source dates and one ready canvas.390px mobile Apna selection shows separate Apna/AceTurtle/Innoviti bubbles at their unchanged shared campus, with no horizontal overflow. Map viewing extent includes sourced Varadanahalli facility; no office was moved. Existing feed/source hashes and original107 office objects checked. Final production release verification follows.

N01 released83e4c77 with successful Vercel deployment97ozZnqtgHbMx5xGencpJb8kv4up. Independently checked live API206offices/655records, desktop206sourced/203in-view coverage disclosure and390px Apna/AceTurtle/Innoviti selection with no overflow/runtime errors. Individual Fibroheal rural facility selection is reachable inside the enlarged viewing extent. Screenshots saved in this chat outputs. Google discovery final pilot12companies; further434searches queued, not running. All12pilot records are unverified address leads, not new pins.109 tests/build/TypeScript pass; final scraper-specific checks repeated. Original107offices, source snapshots and all incoming return hashes preserved.

Recovery baseline: clean `3ff3945`, safely fast-forwarded through nine automated data updates to `7fa85ee`. No source snapshot or accepted coordinate changes are planned. Update this file after each task; commit/push every 2–3 substantial changes. Broader directory admissions and unresolved offices remain pending.

- [x] 0 Sticky main navbar.
- [x] 1 Bengaluru listed branding and Bengaluru landscape tagline.
- [x] 2 Text-only navigation: Explore (home), Directory, VCs, Jobs, Newsroom, Sources. Map remains default home; future destinations disclose scope.
- [x] 3 Reduce surrounding UI one notch while preserving readable responsive controls.
- [x] 4 Compact appearance dropdown with subtle animated eye.
- [x] 5 Remove city dropdown; Bengaluru label above neighbourhood selector, including mobile.
- [x] 6 Boxy animated pen/lasso draw icon, with reduced-motion support.
- [x] 7 Repair metric scale and compact legal attribution, together bottom right.
- [x] 8 Combine field-guide identity and live coverage counts in small bottom-right banner.
- [x] 9 Remove yellow ecosystem strip.
- [x] 10 Search-only sidebar header; filters at right of search open accessible popup with existing filters, office/all view and sort.
- [x] 11 Remove public-offices/awaiting-locations footer line.
- [x] 12 Footer headlines open publisher directly in a new tab.
- [x] 13 Inspect Bangalore Startup Map; improve direct zoom/cluster expansion so nearby offices separate promptly.
- [x] 14 Separate company bubbles; overlapping/shared-coordinate offices expand visually into a cluster without editing coordinates.
- [x] 15 Preserve mounted map, tiles and camera across internal page navigation.
- [x] 16 Bengaluru minimum zoom and padded navigation bounds (UI extent, not an official city boundary).
- [~] 17 Click sounds skipped at user's request (30 November).

Checkpoint 1: shell/sidebar/ticker implementation complete; TypeScript passed. Browser QA and final build pending. Directory/VCs are explicit future destinations; Jobs uses only the existing two-board pilot. Required Next.js layout/client guides and existing ledgers read. Next: compact shell, sidebar and ticker, then map controls, clustering and persistence. Original data/refresh ownership preserved.

Checkpoint 2: compact appearance dropdown, hover eye/pen-lasso icons, Bengaluru neighbourhood control and merged coverage banner implemented. Scale/attribution CSS reset to one bottom-right row with expandable legal credits. TypeScript passed; browser verification pending.

Checkpoint 3: reference inspected in browser; small groups now fit their leaves directly, larger groups jump beyond expansion zoom. Shared/collision points stay clustered through max camera zoom and fan out into independent screen-space buttons. Original coordinates are untouched. Root-layout workspace remains mounted/hidden across internal navigation. Camera uses a padded 1.25x approximate Bengaluru viewing box (not an official boundary). All 79 tests and webpack production build/TypeScript passed. Initial desktop browser checks confirm rendered basemap, single canvas, popup filters and matching bootstrapped cohort. Found and correcting native attribution summary positioning/default-open behavior before final QA. Turbopack dev fails on sandbox FSEvent streams; production webpack build works.

Final browser QA (production build, 1280×720/800 and 390×844): rendered Streets/Night/Satellite; popup filters and bootstrapped cohort; direct publisher/new-tab ticker links; visible mobile neighbourhood control; closed/open provider credits and one non-overlapping metric scale; min zoom 10.2 disables zoom-out; bounded panning; a two-company cluster separates in one click; Shadowfax/WeRize fan out separately and open the correct sourced inspector. Newsroom→Explore retains the exact canvas UUID and zoom19 with no boot screen. Mobile Circle drag/review/apply returned14 companies, matching directory, qualified funding/news/jobs and null rents; clear/cancel restored scroll/inert state. Browser Back during drawing now also cancels it safely while preserving the canvas. Desktop/mobile have no horizontal overflow. No runtime errors; provider style emitted a missing wood-pattern sprite warning. Physical iOS touch and exact Leaflet parity are not claimed.

Final polish: suppress cluster hover cards behind fanned-out bubbles, align Directory/VCs headers with other pages, and close temporary dialogs on route departure. All79 tests, TypeScript and final webpack production build pass. Checkpoints pushed: `5f13eba`, `f7ec73f`, `2095497`; Vercel reports success for `2095497`. Final polish deployment verification remains pending. Data snapshots, actual office coordinates, refresh schedules and pending research are unchanged. Click sounds remain skipped.

Release verified: final implementation `704babc`, Vercel success https://vercel.com/anubhabs-projects-acfa2d88/bharatpulse/2DSuA1gSLTpPERoDWR8EZMgtPHoo. Live https://bharatpulse-kappa.vercel.app/ independently browser-checked at1280/390px: actual basemap, brand/navigation, popup, appearance switching, closed credits and single scale, no overflow, direct HTTPS publisher/new-tab links, and unchanged canvas UUID/ready/camera across Newsroom→Explore with no boot screen. Items0–16 complete for this UI pass;17 explicitly skipped. Directory/VC content remains future work, Jobs remains the existing limited pilot, and broader research remains pending. Screenshots saved in the30 November chat outputs. Owned QA server3001 is stopped at teardown; no other server is stopped.

## Follow-up UI polish — 30 November 2026

Clean baseline `8ab0d62`; fetched origin/main unchanged. Same data/research boundaries apply.

- [x] F01 Rename Draw area to Select area.
- [x] F02 Keep only dynamic in-view and matching-record counts.
- [x] F03 Fixed-width distance scale with truthful changing distance label; credits on hover with keyboard/touch fallback.
- [x] F04 Align appearance left with selection control, counts centred and info/scale right on one footer baseline; responsive narrow layouts.
- [x] F05 Match native fullscreen/zoom/compass hover/press styles to other map tools.
- [x] F06 Rename Explore navigation to Map.
- [x] F07 Give Bengaluru listed one consistent wordmark type style.
- [x] F08 Centre pause/play glyph inside the ticker circle.

Follow-up implementation checkpoint: F01–F08 implemented. TypeScript, all79 tests and webpack production build passed. Fixed ruler measures its58px line at map centre; no forced width is applied to a variable-length scale. Browser layout/hover verification and deployment remain pending. No data/evidence changes.

Follow-up browser QA:1280×800 and390×844 production build. Fixed scale remains66px with58px ruler as label changes1.4km→688m after zoom. All three footer groups measure34px high with the same bottom edge; centred counts stack on narrow phones. Credits open on pointer hover without clicking, remain keyboard-link navigable (Enter/Tab), close with Escape/outside click, and support tapping the info summary. Corrected MapLibre native-toggle/focus-order interference before final validation. Map/Select area labels, consistent wordmark, matching native-control feedback, centred24px ticker button/14px glyph, no horizontal overflow and selection cancel checked. All79 tests and final TypeScript/webpack production build passed. Final follow-up deployment verification pending.

Live resize follow-up: provider CSS compact-state rules could add padding after a style/viewport transition. Increased specificity for attribution sizing and fixed the shared row height so load order cannot change it. Final live resize verification pending this correction.

Follow-up release verified: `bec19f0` (includes `160bc49` and `3a3be08`) deployed successfully at https://vercel.com/anubhabs-projects-acfa2d88/bharatpulse/8GoipwRS9HJCAtpAvCikVU51swJK. Live desktop1280×800/mobile390×844 checks confirm Map/Select area labels, uniform Bengaluru listed wordmark, count-only centred footer, fixed66px distance control/58px ruler, hover and keyboard-accessible attribution, centred ticker glyph and no overflow. After Streets/Night and viewport changes, all three footer groups remain34px high and attribution padding stays0. All79 tests and final TypeScript/webpack production build passed. Temporary preview3001 stopped; live tab left open. Data snapshots, coordinate evidence and scheduled updates were not edited. F01–F08 complete.

## Footer grouping and colour trial — 30 November 2026

- [x] G01 Place Select area immediately beside the appearance selector as one footer action group.
- [x] G02 Add coordinated pastel fills and colourful icons across map controls, retaining contrast, hover/press and reduced motion.
- [x] G03 Use the explicit correctly spelled “Bengaluru neighbourhoods” dropdown prompt.

Clean baseline `f88998b`; fetched remote unchanged. Preserve snapshots and coordinate evidence.

G01–G03 implemented: shared footer action group uses the existing area launcher via a client-side portal, preserving drawing/panel state. Pastel mint/blue/violet/peach fills and coloured SVG glyphs keep existing silhouettes, rotation and feedback. Dropdown explicitly reads Bengaluru neighbourhoods. TypeScript passed; production build and responsive/drawing checks pending.

G01–G03 validation: all79 tests and TypeScript/webpack production build passed. Production-mode browser1280×800,390×844 and360×800: pastel/coloured controls, explicit Bengaluru neighbourhoods prompt, adjacent appearance/selection buttons and no footer collisions/overflow, including Satellite at360px (17px gap before fixed info/scale row). Portal selection still opens full viewport; Circle drag/review/apply returned11 companies with matching area results. Clear/close/cancel restore controls, focus to Select area and body scrolling. Newsroom→Map retained exact canvas UUID with ready=true and one canvas. Deployment check pending.

G01–G03 release verified: implementation `6e77094` successfully deployed at https://vercel.com/anubhabs-projects-acfa2d88/bharatpulse/6Hwy5NDMgjv7J1nEeNivCNJMtL2s. Independent live1280/390px checks confirm8px desktop adjacency, coloured native zoom/compass/fullscreen glyphs/fills, grouped action placement, exact Bengaluru neighbourhoods prompt, no overflow and mobile select/cancel.79 tests and production build/TypeScript passed. Screenshots `bengaluru-listed-colour-controls.png` and `bengaluru-listed-colour-controls-mobile.png` saved in current chat outputs. Data, coordinate evidence and schedules unchanged. Owned preview3001 stopped at teardown; live tab retained.

## Beige controls and selection repair — 30 November 2026

Clean baseline `655f21f`; fetched remote unchanged. Supplied screenshots are visual references only and stay outside the repository.

- [~] H01 Beige trial reverted at user request; prominent count typography retained.
- [x] H02 Replace protruding purple search/neighbourhood/card focus outlines with contained warm focus cues.
- [x] H03 Selecting a company must show its own named bubble, automatically separating same-coordinate office companions in screen space.
- [x] H04 Natural occasional idle/hover double and triple eye blinks; respect reduced motion, hidden tabs and cleanup.

H01–H04 implemented. Controls/count typography share an opaque warm beige surface; search/dropdown focus remains inside their complete frames. Selection temporarily removes the selected same-coordinate group from the normal cluster rendering and shows named screen-space bubbles at a connector to the original sourced point. Exact-coordinate grouping only; no nearby-point inference. Eye blinks use sparse randomized1–3 blink bursts,2–3 on hover, with hidden/reduced-motion cleanup. Validation pending.

H01–H04 checkpoint:80 tests pass (new exact-office selection regression for Aerchain3/Ace Turtle2), TypeScript and production build pass. Desktop browser confirms uniform beige controls, bold13px count badge, contained inset warm search/dropdown focus, Aerchain/Kapiva/ShareChat and Ace Turtle/Innoviti named bubbles. Closing selection restores the normal cluster layer; original coordinates remain unchanged. Idle single blink and hover double blink observed. Small-screen inspector moved below the selected bubble, with responsive camera framing and directory selection returning the viewport to the map; final mobile verification pending.

H01–H04 local/live validation:80 tests and production build/TypeScript pass. Live81942b5 confirms uniform beige controls and opaque bold13px count badge; search focus is a contained warm inset and dropdown native outline is removed. Live hover/focus produced a2-blink burst; local idle single blink also observed (triple bursts are configured probabilistically, not claimed captured). Aerchain is labelled separately with Kapiva/ShareChat; Ace Turtle with Innoviti. Mobile selection now scrolls to map, focuses details and places the named bubble14px above the inspector; no overflow/runtime errors. Completing small beige hover/archived-imagery surface consistency before final release.

H01–H04 released: `0655f3e` (includes81942b5), successful Vercel deployment https://vercel.com/anubhabs-projects-acfa2d88/bharatpulse/C61Bh2w8Yfs5ftLjXnTVwpo3qkXy. Live1280/390px confirms the common beige surface, opaque bold count badge, contained warm focus, named Aerchain/Kapiva/ShareChat bubbles atzoom17 instead of the3 cluster; Ace Turtle/Innoviti also checked. On mobile, selected label ends at228px and inspector starts at242px, leaving14px separation; selecting from directory scrolls/focuses the map details. Eye idle/hover bursts observed; reduced-motion/hidden-tab guards implemented.80 tests and final production build/TypeScript passed. No source data, accepted coordinates or schedules changed. User screenshots were not copied/published. Owned QA3001 stopped; production tab retained. Final evidence: bengaluru-listed-beige-selected.png and bengaluru-listed-beige-mobile.png in current chat outputs.

## Palette rollback — requested after H01–H04

- [x] Restore the pre-beige colourful control palette from655f21f. Keep named selection/shared-office repair, contained focus, prominent counts, mobile framing/scroll and randomized eye blinks.
- [x] Production build and live palette verification.

Palette-only rollback; no data or behavioural files changed.

Palette rollback verified:2d6808b successfully deployed at https://vercel.com/anubhabs-projects-acfa2d88/bharatpulse/2caLzZLqd3cd3dmmVthNBvtoJhzi. Production build/TypeScript passed. Live colours match pre-beige mint/blue/peach/violet controls; count remains bold, ViewEye remains, and Aerchain/shared-office names still render correctly. Functional H02–H04 repairs and mobile layout/scroll remain. No behavioural/data files changed by rollback.

## Supplied data intake — follow-on task

UI palette rollback remains complete. Data intake work and its per-task recovery checklist are tracked separately in `docs/data-intake-status.md` (I01–I07 complete; actual-data audit, source protection and coverage checks passed). No new UI or production data changes are part of the intake review.

- 1 December2026 supplied data revision: I11–I14 re-audit complete in `docs/data-intake-status.md`;315/315 schema pass, social-host mismatches resolved and logo hygiene improved. Updated audit/import plan preserves outstanding identity/admission/office/brand review. UI palette and production data remain unchanged.

## Directory and reviewed-logo release — 1 December 2026

- [x] J01 Review a bounded set of existing-company logo identities and retain source/check/hash provenance; static local files and fallbacks.
- [x] J02 Share logos across map listings, selected-company details, standalone directory and profiles without changing accepted coordinates.
- [x] J03 Replace the Directory placeholder with a responsive searchable/filterable/paginated catalog and clear historical/reviewed coverage.
- [x] J04 Verify desktop/mobile, keyboard/filter/empty states, profile navigation and retained map canvas; tests/build and first checkpoint push.
- [x] J05 Resolve ready-subset identity conflicts/aliases with sources before any affected admission.
- [x] J06 Review first20 new candidate companies against primary establishment/India evidence; accept only supported records, retain decisions for holds.
- [x] J07 Recheck counts/funding/office boundaries, production deployment and final recovery handoff/checkpoint.

J01–J03 implementation checkpoint:23 reviewed existing-company marks published as static256px PNGs with original asset/source hashes and explicit light/dark surfaces. smallcase's supplied illustration is excluded. Shared cards/inspector/profiles use image-error/unknown fallbacks; Directory includes names/founders/descriptions/source aliases, location/sector/coverage/funding filters and pagination. Next Form preserves root-layout map state during searches. TypeScript passed; tests/build/browser QA follow.

J01–J04 local release checks:83 tests pass (three added for full-text/coverage/pagination and logo provenance/hash boundaries), TypeScript and production webpack build pass. Browser1280/390px verified founder search, reviewed and mapped coverage, empty state, reset/remounted form values, pagination25–48/89, profile navigation and loaded logos, no overflow/new console errors. Map stayed ready atzoom12.7 with one canvas across Directory filtering/navigation. Static23-logo set excludes the misleading smallcase illustration; other companies retain letter fallbacks. First checkpoint push follows; identity/admission work remains in progress.

J05–J06 checkpoint:16 ready-subset identity cases reviewed. Six domain redirects and four exact-domain alternate slugs accepted in a separate read-model correction layer; historical IDs/rounds are preserved. Six domain cases held:four failed bridges plus Social Hardware/Integra Robotics and Vahan/Vahan AI destination collisions already in the archive.20 new candidates reviewed:13 accepted with specific primary product/adoption and India footprint sources, seven held for missing footprint/readable establishment/entity scope or editorial product-scope review. The original ten admissions remain identical; no funding/jobs/office records were added.86 tests pass; final build/browser/deployment follows.

J05–J07 local final verification:86 tests, TypeScript and production build passed. Browser verifies1,934 total/23 reviewed admissions,655 Bengaluru records, Groww admission with unknown funding/no new office, CleverTap Mumbai-only footprint, HealthifyMe search resolving to stable Healthify, and source-linked Allo domain correction. Raw and reconciled intake probes remain distinct; producer315 still requires remaining reviews. J01–J04 implementation b7513cb received a successful Vercel deployment; combined data/identity release follows.

J01–J07 released: e30955b (includes b7513cb), successful Vercel deployment https://vercel.com/anubhabs-projects-acfa2d88/bharatpulse/6kZNP3X5mUQ2AAwKN9se9px32Q4d. Live1280/390px verified1,934/23 total/reviewed records,655 Bengaluru cohort,23 reviewed-admission filter, mobile Groww unknown funding/no office, Mumbai CleverTap, local Ace Turtle logo, and map camera retained at12.7 with one ready canvas across founder search. All23 deployed PNG hashes match manifest; live company/map APIs independently confirm89 offices,655 records, Rippling San Francisco HQ and Allo corrected domain. No new console errors/overflow.86 tests and final production build/TypeScript passed. Seven candidate holds, six initial identity holds and additional legacy collisions remain research, without bulk315 import or coordinate/funding/job fabrication. Owned QA3001 stopped; production Directory retained.

## K01 — continued coverage and source review

User requested completion in turns and queried the low visible pin count. The active remaining-work queue is `docs/completion-queue.md`. Current turn prioritizes map coverage disclosure, three independently checked office cases and current inventory reconciliation. Live87 in-view offices are grouped into clusters;655 records do not imply655 exact pins. Validation/source outcomes follow.

- [x] K01a Compact count disclosure explains numbered clusters, sourced office coverage and unmapped records; Fit offices and Directory shortcuts. Existing count wording/pastel palette retained.
- [x] K01b Three office cases reviewed: Groww accepted at a sourced campus; Amagi/HealthPlix held with explicit reasons. Inventory refreshed641→655; prior records unchanged.
- [x] K01c Tests/build, desktop/mobile interaction and deployment verification; save recovery checkpoint.

K01 released d716057: Vercel success https://vercel.com/anubhabs-projects-acfa2d88/bharatpulse/8jMoU7e6HS3Mj8tP23UVqsxtN6iV.87 tests, final build/TypeScript, live1280/390px coverage and four named campus companions pass. Deployed map API90 offices/655 records; desktop Fit shows90. Original89 offices/48 holds/641 inventory rows identical, source snapshots unchanged. K02 office priorities and remaining work saved in docs/completion-queue.md.

## K02 — accelerated office verification

- [x] Preserve remote automated snapshot029a6c7 and identify76 named-office/campus leads.
- [x] K02a Review20 prioritized offices with current primary address and independent precise location evidence.
- [x] K02b Prepare Gemini research batches, return schema and instructions; no automatic acceptance of producer labels.
- [x] K02c Import accepted points/profiles, record holds, verify unchanged funding/original coordinates and deploy.

K02 implementation:17 accepted offices (90→107),13 sourced product profiles, three explicit holds. Shared-campus source coordinates preserved; Instamojo embed viewport rejected in favour of named Maa Grace OSM building.525 remaining Gemini tasks exported in53 disjoint10-case packets,38 named-place leads first; the next20 cases plus three current holds reserved. No Gemini run dispatched. Validation/build/deployment follow.

K02 released e66eb83: https://vercel.com/anubhabs-projects-acfa2d88/bharatpulse/uKLCxCsJbuTNWGQ8u3zwoB2wdDGA. Live API107 offices/655 records and desktop Fit107 verified. Desktop six shared-campus companies and mobile CodeKarma/Oolka separate building bubbles show correct address/precision.91 tests, final build/TypeScript and no-overflow checks pass. Canonical snapshots/90 prior office records unchanged. Ready-to-paste Gemini packet525 cases/53 batches; Codex next20+three follow-ups reserved; no Gemini run dispatched.

## L01 — restore field-guide spacing and Portfolio sounds

- [x] Check clean checkout/remote and inspect screenshot plus Portfolio sound source/notices.
- [x] Restore visible Bengaluru, mapped. heading above home search and separated bordered company cards with surrounding space.
- [x] Adapt Portfolio crisp interaction sounds at restrained volume, with no hover/scroll/drag audio and a persistent mute control. Preserve attribution.
- [x] Validate sound policy/engine, desktop/mobile search/cards/map persistence, build/tests and live deployment.
- [x] Push checkpoints and update recovery; office research queues/107 accepted points remain intact.

L01 implementation checkpoint: restored field-guide title/tagline/BLR plate and15px gaps around individually bordered/shadowed home cards. Portfolio crisp tap/subtle/toggle/confirm synthesis adapted with master gain0.65 (reference1.2), lazy trusted-action playback,120ms repeat guard, no hover/typing/scroll/drag sounds, reduced-motion/hidden-page silence and persistent mute. Both MIT notices retained.95 tests and production build/TypeScript pass; local1280/390px checks confirm heading/cards,84px mobile navbar, mute persistence across reload/routes and retained map canvas. Final visual/deployment checks follow.

L01 mobile QA found an older overflow:visible rule underneath the70dvh list cap, allowing cards to paint past the panel and across the sticky ticker. Restore actual list scrolling on mobile; final recheck follows.

L01 final local checks:95 tests, production webpack build/TypeScript and diff checks pass. Desktop1280/mobile390 verify visible field-guide heading, aligned search and15px card gaps with2px borders/3px shadows. Fixed mobile overflow rule: list590.8px with internal scrolling; ticker remains at814–844px. Saved mute persists across reload/Directory navigation; one ready canvas survives the route round-trip. Search suggestion selection, filter open/close and drawing/cancel work; no runtime errors/horizontal overflow. Audio unit checks cover lazy creation, trusted/motion/visibility/disabled/mute gates, repeat suppression, stopping old/pending sounds and unsupported/blocked audio. Final deployed verification pending.

L01 released60b7c64: successful Vercel deployment https://vercel.com/anubhabs-projects-acfa2d88/bharatpulse/EDy3WtP9KPtNZn2SKQo4ru7miz5p. Live1280/390px independently confirms heading/tagline/BLR plate,15px card gaps/2px borders, saved sound toggle across reload and a properly contained mobile list/ticker.95 tests and final build/TypeScript pass; no runtime errors/overflow. Portfolio source blob67cec7c and both MIT notices retained. Code synthesizes short feedback only after trusted interaction; no autoplay/hover/typing/scroll/drag audio. Physical speaker loudness was not measured. Data and active research assignments unchanged.

## M01 — unified data and research discovery

User requests one labelled data source, decisions for all supplied fields, richer combinable filters, constant browser title, simpler Sources/methodology, glossary, full-card profile navigation plus modal previews, and best ideas from Crunchbase/Startup Arena/Tracxn.

- [x] Check repository/remote and inspect public competitor references/guides.
- [x] M01a Stable browser title across routes; simple Sources and populated linked glossary.
- [x] M01b Whole-card Directory links and accessible lazy previews.
- [x] M01c Preserve/classify all supplier pools/fields/assets with source hashes, useful/held/fixed decisions and linked observations; one calculated public-facts view.
- [x] M01d Detailed all/any/exclude filter groups backed by available facts; share/save searches, compare and CSV export.
- [x] M01e Use extra research/investor data with explicit source/status; avoid counting observations as new companies or reported funding as accepted totals.
- [x] M01f Startup Arena-inspired shareable selected company, dependable cluster framing and always-available city reset; preserve accurate coordinates.
- [x] M01g Tests/build, desktop/mobile/keyboard/deployed verification and recovery checkpoints every2–3 significant changes.

M01a/b checkpoint: constant Bengaluru listed browser title, five-source-family methodology page,39-term searchable glossary and whole-card Directory profile links with a separate native-dialog preview. Preview fetches only on demand and retains office/source precision and unknown values.97 tests, TypeScript and webpack production build pass. Browser checks confirm mobile preview/close, full-card profile navigation, constant title and Sources/glossary navigation. Richer filters/data dispositions remain in progress.

M01c–f implementation: public company facts joined through universe.ts; all1,543 supplied observations,315 ready projections and1,483 local assets accounted for with11 input fingerprints, six catalog-context fingerprints,213 field-path dispositions and per-row decisions.582 linked startup observations;887 unresolved;74 investor leads searchable separately. APNA postcode extraction and Pre-Series stage promotion corrected in the research copy; contacts/credential URLs removed. Funding copies remain references; original source snapshots and107 accepted points unchanged. Thirty published-fact filters support nested AND/OR/NOT, known/unknown, multi-value and exact-USD ranges; shared search/CSV/map counts, local saved searches, three-company comparisons and related-company discovery. Selected map company has a restorable/shareable URL; small-cluster fit clears accumulated padding and mobile Fit is visible.104 tests and production build/TypeScript pass. Desktop browser verified58 filtered records/24 offices matching API and58 CSV rows, comparison/save, map share and Back/Forward. Encoded research-ID link failure found and corrected; APNA and investor detail URLs now200. Final mobile/deployed checks follow.

M01 final polish: encoded detail IDs are safely decoded; all27 current research flag types have plain-language explanations. An original founder-data gap is now marked covered by an existing sourced profile, while the old source flag remains retained separately. Known city spelling/legacy-name aliases share one read-model filter option without changing original labels or inferring coordinates. Map coverage→Directory preserves the exact query; comparison clears when the cohort changes; native required/range constraints and group-size limits prevent unfinished searches. Singular result wording corrected. Final responsive/release verification follows.

M01 final local verification:105 tests, TypeScript and final webpack production build pass.1280/390px browser checks cover nested groups and required-value validation (unfinished conditions do not submit), multi-sector/exact-USD combination, native preview/Escape/focus return, comparison, device save, Sources/glossary, investor search/evidence and plain-language research flags. Combined query is58 records/24 accepted offices/58 CSV rows across every surface; another nested exclusion returns67 AI records/zero accepted offices. Default scope remains655/107. Shared-company mobile URLs focus the map; reset stays visible, coverage→Directory retains filters, route round-trip keeps the exact ready canvas, and drawing/cancel restores scrolling. No runtime errors/root overflow. Source/contact scan found no remaining contact-shaped strings; all six original catalog-context files match their hashes and jobs/news snapshots are unchanged. Final deployment verification pending.

M01 released b3ad75b (includes332b12f/dc038c3): successful Vercel deployment https://vercel.com/anubhabs-projects-acfa2d88/bharatpulse/8QokyvfvL3V4qvqjnrTszTQ5q4t7. Live1280/390px independently verifies combined58-record/24-office query and58-row CSV, comparison, preview/Escape, Sources/glossary/investor/research links and constant title. Hyderabad/Hyerabad both return87 after safe spelling normalization. Shared Aerchain mobile URL shows its named bubble and inspector with14px clearance, visible Fit and1-record singular wording. Sources→Map keeps the exact ready canvas UUID; no runtime errors/overflow.105 tests and final build/TypeScript pass. Screenshots and current recovery handoff are in this chat outputs. Original automated snapshots/107 accepted office objects remain unchanged.

Research inbox at final scan: G01–G15 all read-only shape/scope pass on1December2026:150cases,64proposed/86held. No primary source recheck or acceptance/import performed by the validator. Preserve all53 active Gemini assignments and23 reserved Codex cases. Broader directory admission/identity and office research remain pending. Owned QA server3001 is stopped at teardown; production Directory retained.
