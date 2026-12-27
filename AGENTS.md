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

Only the rejected draft is removed; other drafts stay on the practice copy.

1. Fetch the latest `staging`. Find the exact commit(s) that brought the draft in (usually its merge commit; check whether it was merged more than once or fast-forwarded).
2. Show Drew what will be undone: the draft's branch name, the commit(s), and the actual changes that will be reversed. Get his yes.
3. Undo only that draft with `git revert` (merge commit: `git revert -m 1 <commit>`). Before pushing: run `pnpm run build`, and check that no other draft on staging depends on the removed change. If the revert conflicts, or fixing it would change another draft, stop and ask Drew.
4. Push to `staging` normally. If GitHub refuses the push, fetch the latest `staging`, redo and recheck the revert, and push again. Never force-push.
5. Confirm the "Deploy practice copy (staging)" run for that exact commit succeeded and the affected pages look right, then tell Drew. If the revert is on staging but the deploy failed, rerun the deploy; don't revert again.

## Bringing back a rejected draft

Merging the draft's branch into `staging` again does nothing, because Git remembers it was already merged. Instead, with Drew's yes, revert the revert commit on `staging` (same checks as above). Do this before that draft is approved for `main`; otherwise the practice copy can stay without it even after it goes live.

## Separate approvals

Drew's yes to one of these is not a yes to the others: removing a draft from staging, bringing a draft back, opening a pull request to `main`, merging into `main`.

## Never

- Push or merge straight to `main` without Drew's approval.
- Merge the `staging` branch itself into `main`. Only the approved draft's own branch goes to `main`.
- Force-push, reset or rewrite the `staging` branch. Always fetch the latest `staging` before changing it, and undo things with new commits (`git revert`), never by rewriting history.
- Resolve a merge conflict on `staging` by bringing back a removed draft or by siding with an older draft. Keep earlier revert decisions; if unsure, stop and ask Drew.
- Test donations or payments on the practice copy. Donate buttons lead to the real donation pages.
- Change DNS, Cloudflare, CNAME, domain or redirect settings without Drew's separate approval.
- Change the staging setup (`.github/workflows/staging-*.yml`, `tools/staging-transform.mjs`) unless asked.
- Copy changes from `main` into `staging` by hand (it happens automatically, including the nightly pounds update).
- Submit test entries in forms on the practice copy; they are real HubSpot forms.
