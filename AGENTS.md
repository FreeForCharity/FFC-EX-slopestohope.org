# Instructions for AI assistants working on the Slopes to Hope website

Read `.github/copilot-instructions.md` (current section at the top) before doing any work. It is the full set of rules for this project. The most important ones are repeated here.

## Practice copy first, then live (since December 14, 2026)

- Live site: `https://slopestohope.org`, published automatically from `main`.
- Practice copy: `https://slopestohope-staging.pages.dev`, published automatically from the `staging` branch. Details: `STAGING.md`.

For every website change:

1. Make the change on its own new branch, starting from `main`.
2. Merge that branch into `staging` (not `main`), so it shows on the practice copy within a few minutes.
   Before telling Drew, confirm the "Deploy practice copy (staging)" run for that change finished successfully.
3. Tell Drew it's ready to review at `https://slopestohope-staging.pages.dev` and what to look at.
4. Only after Drew says yes: open a pull request from that same branch into `main`. Merging to `main` publishes the live site and needs Drew's explicit approval.

## Removing a rejected draft

Ask Drew to approve running "Reset practice copy to live". It backs up the old practice copy, removes every draft, and republishes. Then merge any drafts that are still pending back into `staging`.

## Never

- Push or merge straight to `main` without Drew's approval.
- Merge the `staging` branch itself into `main`. Only the approved draft's own branch goes to `main`.
- Run the "Reset practice copy to live" workflow (`staging-reset.yml`) without Drew's explicit yes each time. When asking, list the drafts it will remove.
- Test donations or payments on the practice copy. Donate buttons lead to the real donation pages.
- Change DNS, Cloudflare, CNAME, domain or redirect settings without Drew's separate approval.
- Change the staging setup (`.github/workflows/staging-*.yml`, `tools/staging-transform.mjs`) unless asked.
- Copy changes from `main` into `staging` by hand (it happens automatically, including the nightly pounds update).
- Submit test entries in forms on the practice copy; they are real HubSpot forms.
