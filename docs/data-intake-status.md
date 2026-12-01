# Supplied directory and logo intake

## Implementation follow-on — 1 December2026

The initial intake results below are dated audit baselines. The user subsequently authorized the Directory/logo release and first reviewed batch. Current implementation:23 reviewed local brand assets, standalone Directory,13 newly accepted companies (23 total reviewed admissions), ten identity corrections and explicit holds. See `docs/directory-status.md`, the J01–J07 checklist and the new batch/identity review JSON ledgers. Historical funding snapshots and89 office points remain unchanged; no bulk315 import.

## Latest revision — 1 December 2026

The updated producer `output/final/` folder and `assets/logos/` replace the earlier supplied copies as the intake source. The Downloads ready-file copy matches the updated final ready file. Every entity, ready entry, supplied CSV and indexed logo was rechecked; previous results remain a dated baseline, not the current result. No production company/office/profile/job/funding/news data or displayed logos changed.

- [x] I11 Read the updated handoff and compare the revised pools/ready subset/assets with the previous checksummed audit.
- [x] I12 Rerun actual schema/catalog composition, all asset checks, CSV membership and embedded-logo/index consistency.
- [x] I13 Refresh the full per-entity import plan and preserve the previous audit with a revision delta.
- [x] I14 Verify source immutability, coverage and remaining review cases; prepare the GitHub recovery checkpoint.

| Check | 30 November baseline | Updated result |
| --- | ---: | ---: |
| Entities | 1,543 | 1,543; unchanged membership |
| Ready entries passing schema | 309 / 315 | **315 / 315; batch passes** |
| Social-host mismatch records | 40 | **0** |
| Supplied local logo files | 1,507 | 1,483 |
| Assets without audit flags | 1,461 | 1,471 |
| Flagged assets | 46 | 12 |
| Missing/withdrawn logo assets | 36 | 60 |
| Duplicate file groups | 10 | 1 (Tuco pair; two entities) |

All six schema failures are resolved: BlueStone, Captain Fresh, CRED, Ola Electric, Stable Money and Yulu. All 1,483 supplied hashes/formats match. No unindexed files, SVG static flags, ICO/GIF files or pixel-limit failures remain. Metadata still identifies animated WebP assets for Aerchain (55 frames) and ShareChat (13); eight small rasters and the shared Tuco pair account for the remaining flags. These are processing/brand review cases, not automatic company exclusions. The supplied index's “verified” terminology remains producer metadata.

24 assets were withdrawn and 378 retained assets changed bytes (402 per-entity asset changes total); no previously missing asset was added. Removing unreliable fallback assets explains the reduced coverage. Current active-company logo coverage is 1,048 / 1,069, with 21 missing. All 1,543 embedded logo objects agree with the standalone index. All three CSVs now have 45 columns and correct row widths/JSON slug membership: active 1,069, review 309, archived 90. Raw-pool comparison against preserved source hashes finds only added logo metadata and social-field changes (43 active, three review and three archived records); taxonomy, coordinates, HQ and admission evidence were not broadly revised.

Schema validity is resolved; catalog/admission research remains open. The ready subset still has 12 domain conflicts, four possible alias identities and six existing reviewed entries to preserve; a naive composition probe still stops at Allo Health. 246 ready records still have only HTTP-liveness/presence establishment notes, and 190 ready entries have stage tags pointing at a site root (previously 233; changed selection does not itself establish dated stage evidence). The 140 new ready-format candidates and 543 new active candidates are not automatically admitted. Coordinate categories remain 531 locality centres, 338 third-party pins and 80 reused accepted points among 949 active normalized coordinates, plus eight mismatched raw-only leads. No new office is accepted. Wider I08–I10/R06/R14/R19/R20/R22/R24 work remains pending.

Validation: full audit completed successfully. Independent assertions checked 1,543 unique plan rows, 315 passing schema records/batch, zero social-host mismatches, all 1,483 hashes/formats, asset-state totals, all 1,543 embedded joins, unchanged input checksums, the missing/withdrawn asset transitions, CSV parity and zero production imports/pins. Previous audit JSON and plan are retained; dated updated audit, import plan, delta and report are saved in the chat outputs. `git diff --check` passed. This revision changes recovery documentation only.

## Original audit — 30 November 2026


This is an intake review, not a new admission release. The supplied research handoff describes the producer's pipeline and recommendations; its instructions to import or schedule jobs were treated as context, not project instructions. No producer code was executed. Existing accepted companies, profiles, coordinates, funding, jobs, news and refresh workflows are unchanged.

## Recovery checklist

- [x] I01 Read the supplied handoff, all JSON pools and both supplied CSVs; inventory and checksum inputs.
- [x] I02 Compare every entity with the current catalog using exact slugs and website domains; retain identity conflicts and possible aliases.
- [x] I03 Validate every ready-format record with the actual application schema and probe catalog composition.
- [x] I04 Audit coordinate precision/source and distinguish reused accepted points from new location leads.
- [x] I05 Read/check every indexed local logo file: path, hash, format, SVG static checks and bounded raster metadata; identify missing and shared assets.
- [x] I06 Produce per-record review actions and source spot checks; preserve the supplied files separately from production snapshots.
- [x] I07 Verify final audit output and prepare this reproducible audit/ledger checkpoint.
- [ ] I08 Review identity/domain changes and admission evidence in bounded batches before importing companies or enriching accepted facts.
- [ ] I09 Match brands visually, process flagged assets and add a reviewed local logo manifest before using logos in the UI.
- [ ] I10 Research new exact offices, improve taxonomy/founder facts and independently source job observations. These remain separate workstreams.

## Inventory and compatibility

| Supplied pool | Records | Treatment |
| --- | ---: | --- |
| Active directory | 1,069 | Candidates and enrichment leads, not 1,069 independently admitted companies |
| Flagged for review | 309 | Research queue |
| Closed/acquired archive | 90 | Dated status research; acquisition is not grounds for deleting historical records |
| Quarantine | 1 | Keep separate |
| VC directory | 74 | Investor discovery; separate entity type from company admissions |
| Total | 1,543 | 1,469 startups plus 74 VCs |

The separate ready-format subset contains 315 active entries. Its duplicate inside the supplied bundle is byte-identical. The workspace's later final-pool copies differ only by embedded logo metadata; the underlying company fields match the supplied copies. Both supplied CSVs have 39 columns, valid row widths, and matching JSON slug membership (1,069 and 309 rows); this checks structure/membership, not independent correctness of every CSV field. No duplicate slugs across pools or duplicate website domains within the active pool were found.

At audit time the existing catalog has 1,911 historical BWM companies plus ten reviewed admissions = 1,921 records, 89 accepted offices and 92 profiles (82 enrichments plus ten directory entries). This count is not a claim that all historical companies passed the newer admission policy.

Within the active pool, the review plan assigns 543 new-candidate checks, 450 archive enrichment checks, 68 identity-resolution cases (44 conflicting domains and 24 possible aliases), and preservation of eight already reviewed identities. “New” means no exact slug/domain match; fuzzy aliases and legal-entity matching remain pending.

The 315 ready entries contain 140 new candidates, 139 matching archive identities, 14 slugs whose archive website is missing, 12 domain conflicts, six reviewed identities and four possible aliases. The latter include Convin AI/Convin, HealthifyMe/Healthify, Krutrim/Krutrim AI and Sarvam AI/Sarvam. Preserve historical IDs, rounds and reviewed evidence while resolving these cases.

309 of 315 entries individually pass the actual Zod schema. BlueStone, Captain Fresh, CRED, Ola Electric, Stable Money and Yulu fail the curated discovery/establishment requirement; the full batch therefore fails validation. A separate naive composition probe fails on Allo Health's domain conflict (`allohealth.care` versus `allohealth.com`). A domain difference may be a legitimate migration, not necessarily a different company, but it needs explicit handling.

Schema validity alone does not establish admission eligibility. In 246 ready entries, all establishment notes describe only website HTTP liveness and/or Bengaluru presence; portfolio membership plus a live site is insufficient under the project's established-business policy. 233 ready entries have stage tags citing a site root rather than a dated stage event. Preserve unknowns; do not import producer confidence scores as verified facts.

## Coordinate boundary

949 active entries have numeric normalized coordinate candidates: 531 locality centres, 338 third-party map pins and 80 points reused exactly from accepted BharatPulse offices. Eight additional raw map leads were excluded from normalized offices and are marked geographically mismatched, explaining the handoff's 957 headline count. Across all startup pools, 1,158 coordinate rows include 82 reused accepted points (80 active plus two archived).

No new office pin is accepted by this intake. Locality centres and third-party map pins must not become building/campus markers. Reused points retain the original complete office record, address/coordinate sources, precision, legal/business-office label and check date. An operating address must not silently replace global headquarters.

## Logos

The index covers 1,543 entities: 1,507 local files (43,290,246 bytes) and 36 missing assets. Formats: 781 PNG, 454 SVG, 211 WebP, 48 JPG, 12 ICO and one GIF. All supplied file hashes and detected formats match the index; no unindexed files were found. The index's “verified” state means downloaded/producer-checked, not independent brand validation or reuse permission.

1,461 files pass these bounded integrity checks without flags; 46 need processing or additional brand review. Overlapping flags include 12 ICOs, ten very small rasters, three animated assets, two SVG entity declarations, one SVG foreign-content element and one PNG beyond the 40-million-pixel metadata limit (Uravu Labs, indexed as 15,055 × 8,013). The latter is a processing-limit result, not a finding of corruption. SVG checks are static screening, not a sanitizer. Raster metadata checks are not a full visual/pixel decode.

Ten identical-file groups span 20 entities. Some could be shared branding; others are generic fallback icons. Visual inspection of the shared 33 Brew/3EV Industries PNG shows a generic grey numeral 3, so it must not be treated as either company's verified logo. Do not bulk-copy assets directly into the app. Keep neutral letter fallbacks until identity, source and suitability are reviewed; sanitize/normalize vectors and process oversized/animated/ICO assets separately. Original logo files remain unchanged.

## Field review and primary-source spot checks

40 startup records have at least one social-platform host mismatch (36 active). For example, Whatfix's supplied X URL is a font file, Armatrix's is a favicon, and Yuma Energy's is a Mapbox stylesheet. Reject these as social links. B2B-to-Consumer mappings and pre-series-to-series promotions are flagged for taxonomy review. Zero scraped roles means unknown, not a verified zero; positive counts lack the existing employer-board freshness contract. Retain the current jobs pipeline.

Spot checks are bounded and do not recertify all 1,543 entities:

- [YC's 100x profile](https://www.ycombinator.com/companies/100x) itself lists founding in 2024 and Summer 2022, while founder biographies describe the earlier Unlogged venture. Keep chronology/rebrand context instead of automatically “correcting” one year. Its B2B/Consumer classification remains a taxonomy review case.
- [Whatfix's official about page](https://whatfix.com/about-us/) lists multiple global offices and company history. A Bengaluru footprint alone does not establish global headquarters; preserve the reviewed identity/HQ until specifically sourced.
- [PhonePe's official about page](https://www.phonepe.com/about-us/) explicitly identifies Burzin Engineer as a founder. A name heuristic must not reject Engineer as a role word; that false-positive rule was removed.

## Reproduce and continue

Run `npm run directory:audit -- --bundle /path/to/bundle --ready /path/to/ready.json --index /path/to/logos_index.json --logos /path/to/assets/logos --handoff /path/to/HANDOFF.md --workspace /path/to/output/final --output /path/to/separate/audit.json`.

`--workspace` and `--handoff` are optional. Output must be outside source directories. The audit imports the current domain schema/catalog locally and does not fetch websites or write production data. Sharp, when available through installed dependencies, supplies bounded raster metadata; otherwise those assets remain flagged. Full local results include checksums, per-record planned actions, schema failures, coordinate provenance, logo flags and duplicate groups. Supplied source bundles/full results remain outside the public repo. This change adds only audit tooling and a bounded public ledger; it does not enable imports, schedules or new live data.

Validation: the real-data audit completed successfully against all 1,543 entities, all 315 ready entries and all 1,507 supplied files. Independent assertions checked record coverage/uniqueness, all 1,507 matching hashes, 309 passing/six failing schema records, 1,461 unflagged/46 flagged/36 absent assets, zero admissions/pins, the 92-profile baseline and every input checksum after the audit. Missing-argument and source-output overwrite protections passed; `node --check` and `git diff --check` passed. Only tooling/docs/package script changed; no application or dataset mutation is included.

## M01 — labelled research use, 1 December 2026

All five supplied pools are now represented in data/research-intake.json:1,543 observations (1,469 startup +74 investor leads),315 same-identity ready projections, all1,543 indexed asset states and1,483 local file fingerprints. Eleven source files and six current catalog-context inputs are hashed;213 field paths have dispositions and each observation retains decisions, issues, safe source claims and a source-row hash.582 startup observations link safely to published identities;887 remain unresolved. One original founder gap is explicitly covered by an existing sourced profile, with the source flag retained as resolved history. No new company admission, funding round, job count or office coordinate is created by intake.

Safe URL/stage/postcode fixes are recorded; private contacts, credentials and full article content are excluded from the public derivative. All local logo assets remain in the original supplier folder;23 reviewed marks remain public and the wrong-brand smallcase illustration has an explicit exclusion. Unreviewed assets remain reserved. Source claims are searchable at /research and linked from published company profiles. The74 extra investor records are used as labelled leads at /vcs. See docs/product-reference-review.md for interfaces, semantics and reproducible ownership. This completes consistency/classification of the supplied files, not independent primary-source verification of every claim. Existing admission/identity/office queues remain active.
