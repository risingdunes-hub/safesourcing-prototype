# SafeSourcing website prototype

A visual front-end prototype for executive review. It is a static site: plain HTML, CSS and JavaScript with no build step and no server side. Nothing a visitor types is sent or stored.

**Status: draft.** The wordmark is proposed, several figures are illustrative or sample data, and some content is awaiting confirmation. Every page carries a "Draft prototype" bar and is marked `noindex`.

## View it locally

Opening `index.html` directly from disk will not load the results data, because browsers block file requests from a page opened that way. Serve the folder instead:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Host it on GitHub Pages

1. Create a repository and push the contents of this folder to the `main` branch, with `index.html` at the top level.
2. In the repository, open Settings, then Pages. Under "Build and deployment", choose "Deploy from a branch", select `main` and `/ (root)`, and save.
3. After a minute the site is at `https://<your-account>.github.io/<repository-name>/`.

All links in the site are relative, so it works at that sub-path without changes. A GitHub Pages site is public to anyone who has the link.

## What is in the folder

| Path | Purpose |
|---|---|
| `index.html` | Homepage |
| `results/index.html` | Results archive |
| `methodology.html`, `pilot-terms.html` | Supporting pages, content pending |
| `css/site.css` | All styles |
| `js/config.js` | Settings, including the public-build switch |
| `js/wave.js` | The hero wave (WebGL point mesh) and the anchor points for the callouts |
| `js/hero.js` | Wave loop, photograph crossfade, Pause / Play, fallbacks |
| `js/events.js` | Loading, publish rules and savings logic for results |
| `js/site.js` | Menu, Financial Impact, demo form, measurement debug view |
| `js/results.js` | Archive search, date filter and paging |
| `data/events.json` | Sourcing event records |
| `assets/hero/` | The five treated photographs |
| `assets/echo/` | Section photographs and the wave mask used as decoration below the hero (desktop widths only) |
| `assets/poster.webp` | Static image of the wave, shown before and instead of the animation |

## Add a result

Add an object to the `events` list in `data/events.json`:

```json
{
  "id": "2026-014",
  "category": "Janitorial supplies",
  "closingDate": "2026-12-03",
  "currency": "USD",
  "priorSpend": 148000,
  "lowBid": 118400,
  "basis": "Twelve months of the same 62 items delivered to 14 sites.",
  "insight": "One observation from the bids that informed the recommendation.",
  "approvalStatus": "approved",
  "featured": true,
  "sample": false
}
```

- Every field is required. A record with a missing field, a zero prior spend or a badly formed date is left out.
- `closingDate` is the day bidding closed, as `YYYY-MM-DD`. Keep it unchanged when you edit the record later.
- `approvalStatus` must be `approved` for the record to show. Use `draft` while it is being reviewed.
- `featured: true` puts it in Financial Impact on the homepage. Set it to `false` to keep it in the archive only.
- `sample: true` marks demonstration data. It shows with a "Sample only" label on staging and never in a public build.
- Never include client or supplier names.

Savings are calculated, not typed: prior spend minus low bid, and that difference divided by prior spend. A low bid above prior spend is shown as an increase.

## Before a public release

In `js/config.js`, set `PUBLIC_BUILD` to `true`. This removes sample records from every page. Drafts and future-dated events never show in either mode. Also remove the draft bar and the `noindex` tags, replace the demo form with a real destination, and resolve the pending items below.

## Test hooks

Add these to a page address:

| Parameter | Effect |
|---|---|
| `?debug=1` | Shows the measurement view: event names and placement, in memory only |
| `?nogl=1` | Forces the static fallback, as if WebGL were unavailable |
| `?t=4` | Renders one fixed frame of the wave at 4 seconds |
| `?impact=one`, `?impact=none` | Homepage with one result, or none |
| `results/?test=500` | Adds 500 generated sample records to test paging and search |
| `results/?test=none` | Archive with no records |

The form has a "Test mode: simulate a failed request" checkbox. To regenerate the poster after changing the wave, capture `index.html?poster=1&t=0` at 1672 × 853 with a transparent background and save it as `assets/poster.webp`.

## Pending before public use

The "Show review notes" button in the draft bar marks each of these on the page.

- Wordmark: the lowercase text wordmark is proposed and set in Inter. Replace it with the approved artwork.
- Supplier count: confirm 557,000.
- Customer quote: confirm it is still cleared for use.
- SafeSpendAnalysis: confirm whether a full analysis is part of the pilot.
- Pilot terms: what the savings threshold is measured on, and the fee once it is met. The dollar threshold is deliberately not published.
- Book a meeting: supply the scheduling link.
- Methodology: confirm one definition of the 24% average.
- Results: replace the three sample records with approved events.

## Known limits of this draft

- The wave is a procedural likeness of the Concepts v4 artwork, not a pixel match.
- The photographs were prepared from reduced-size copies about 2,500 pixels wide. Re-export from the full-resolution Envato downloads before a public release.
- Performance was checked in a headless desktop browser only. The Lighthouse runs and the device and browser matrix in the specification's acceptance tests have not been done.
- The typeface is Inter (SIL Open Font License, included in `assets/fonts`).

## Licenses

Photographs are licensed from Envato Elements under SafeSourcing's subscription and are not for reuse outside this project.
