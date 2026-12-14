# Practice copy (staging)

**Address:** https://slopestohope-staging.pages.dev
**Live site:** https://slopestohope.org (unchanged by anything here)

## How it works

- The `staging` branch is the practice copy: the live site plus any drafts being reviewed.
- Any change pushed to `staging` is published to the practice address within a few minutes (`.github/workflows/staging-deploy.yml`).
- Every change to the live site (`main`), including the nightly pounds update, is copied into `staging` automatically (`.github/workflows/staging-sync.yml`). Drafts on staging are kept.
- If a draft overlaps a live change, nothing is overwritten. An issue titled "Practice copy could not be updated from live" is opened instead.

## What is different on the practice copy

`tools/staging-transform.mjs` runs only for staging:

- yellow "PRACTICE COPY" bar on every page
- hidden from search engines (noindex on every page and an `X-Robots-Tag: noindex` header)
- no Google Analytics, HubSpot tracking or Cloudflare analytics
- no `CNAME` file and no sitemap, so it never claims slopestohope.org
- links and redirects to slopestohope.org (including QR-code redirect pages) stay on the practice copy
- no "Cookie settings" button, since tracking is always off

**The practice copy is unlisted, not password-protected:** anyone with the address can view it. It isn't in search results or linked from anywhere.

**HubSpot forms and donations are real.** Don't submit test entries or test donations.

## Typical use

1. Put a draft change on its own branch.
2. Merge that branch into `staging`. Wait until the "Deploy practice copy (staging)" run for it has finished successfully, then check it at the practice address.
3. When it's approved, open a pull request from the draft branch into `main` to make it live. Never merge `staging` itself into `main`.

## Removing a rejected draft

Ask an AI assistant to remove it. It will:

1. Show you which draft will be removed and what it changed, and wait for your yes.
2. Undo only that draft on `staging` (with `git revert`, a new "undo" commit). Other drafts you're still reviewing stay.
3. Confirm the practice copy republished.

`staging` is never force-pushed or rewritten, so an AI working from an older copy can't bring a removed draft back. If you change your mind, the undo can itself be undone.

## Setup (one time)

Repository secrets, from the Slopes to Hope Cloudflare account:

- `CLOUDFLARE_API_TOKEN`: an API token with only **Account > Cloudflare Pages > Edit**
- `CLOUDFLARE_ACCOUNT_ID`: that account's ID

The Cloudflare Pages project `slopestohope-staging` is created automatically on the first run.
