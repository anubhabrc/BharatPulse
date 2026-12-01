# Address discovery for later verification

This research scraper searches Google for an existing company and records address claims from rendered business panels and concise result snippets. Each lead retains its query, search/result URL, observation time, capture hash, extraction kind and unverified status. Coordinates remain null. It never writes accepted offices, modifies active assignments, or interprets a missing result as no office.

Create the current queue from the existing assignment packet:

```sh
npm run offices:discover -- --packet /absolute/path/to/gemini-office-verification
```

The command reads all available returns and excludes accepted companies and proposed coordinates already awaiting review. The initial queue is446 companies:134 Gemini holds, four no-public-office conclusions,285 outstanding Gemini assignments and23 Codex reservations. Assignment ownership is preserved: the scraper supplies additional leads only.

Google's plain HTTP search response requires JavaScript in this environment. Use the connected browser adapter rather than pretending that response is an empty search. In the computer-use JavaScript runtime, with a connected browser tab named `tab`, run:

```js
var discovery = await import('file:///ABSOLUTE_REPOSITORY/scripts/address-discovery.mjs');
var fs = await import('node:fs/promises');
var queue = JSON.parse(await fs.readFile('ABSOLUTE_REPOSITORY/work/address-discovery/queue.json','utf8')).companies;
await discovery.runAddressDiscovery({
  queue,
  captureSearch: query => discovery.captureGoogle(tab, query),
  limit: 10,
  onProgress: result => nodeRepl.write(result),
});
```

The adapter uses the documented connected-browser APIs, observes each navigation, waits for visible result headings and reads only visible DOM content. Run in bounded batches and await each batch inside the active computer-use call; browser calls cannot continue in a detached promise after that call ends. It checkpoints atomically after each company and resumes by slug, retrying failed/incomplete captures. Delay is at least two seconds between searches; challenges or fetch failures stop the batch without bypass. No API key, stealth browser, CAPTCHA solver, paid service or schedule is enabled. Browser result layouts may change; inspect the first results after extraction changes.

Business-panel website mismatches suppress panel-address capture. A missing website still leaves identity unresolved. Search snippets can refer to a different company or an old office, so every lead requires identity/address review. Company-published contact/legal pages should corroborate useful discoveries. Public business addresses only: contact-shaped strings are excluded, full search pages/article bodies are not written into the result file, and generic locality-only results are not accepted coordinates.

Files under `work/address-discovery/` are ignored research staging. `queue.json` is the current scope; `leads.json` is the resumable output. Export only reviewed, contact-minimized findings into a dated evidence ledger. Original Gemini files remain untouched.

N02 checkpoint,1December2026: `leads.json` now contains the final12-company pilot plus the next100companies (112companies/383unverified claims). The early experimental default file was preserved as `leads-early-pilot-preserved.json`. Use the current `leads.json` when resuming, not old `leads-v2.json` experiments or the12-company `pilot-final.json`. `remaining-after-n02.json` lists334not-yet-searched companies. `n02-plan.json`, `n02-next100.json` and `n02-audit.json` preserve this bounded round and its review flags. User requested address leads only; no map publication occurred in N02.
