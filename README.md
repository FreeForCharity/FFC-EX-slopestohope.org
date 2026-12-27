# Slopes to Hope website

This repository maintains the static site at https://slopestohope.org. The September 18, 2026 audit recorded production release `81958410772660513037e0b55b53863a6508af7c` (PR #54), with 11 published pages and a browser redirect from /staff/ to /team/. That figure has moved twice since — up to 12 when /pickup/ was added on October 26, then down to 10 when FAQ and Donors were retired — so do not quote a count from this file. [Route classes](migration/README.md#route-classes) defines each class by a signal in the built file; re-derive the numbers from a build instead. On November 10, 2026, slopestohope.com returned a path-preserving HTTP 301 to the matching slopestohope.org path on every URL tested, with Cloudflare in the request path; .com no longer serves its own content. What generates that 301 was not determined, and it matters for retirement planning — see [domain fallback and retirement](migration/rollback-runbook.md#domain-fallback-and-retirement). These are dated observations, not permission to change routing.

This is a static migration preserving .com presentation and approved .org adaptations, not a Jekyll or Next.js application. Only validated `out/` is deployed.

## Manage this site

The "Manage this site" link in the website footer points here. Anyone on the charity's team who
wants to change the website starts with this section.

### Site owners: the charity's staff and board

You decide what the site says. You do not need to know any code. You describe a change in plain
English to an AI assistant, check the preview, and approve it.

1. **Get access.** Create a free GitHub account with two-factor sign-in turned on, then ask FFC
   to add you to this repository. Then
   [accept the repository invitation](https://ffcadmin.org/site-owner/accept-invitation/).
2. **Set up your AI assistant once.** Follow
   [Edit your charity's website](https://ffcadmin.org/site-owner/). It covers the one-time AI assistant and GitHub
   setup. When it asks which repository to use, give it `FreeForCharity/FFC-EX-slopestohope.org`.
3. **Take the training.** [Site owner training](https://ffcadmin.org/site-owner/training/) covers making a first edit,
   previewing it and publishing it safely.
4. **Look up common changes.** The [common edits cookbook](https://ffcadmin.org/site-owner/common-edits/) shows how to update
   contact details, add an event, or swap a photo.

The optional FFC helper skills give your assistant FFC's rules and steps:

- Claude: <https://github.com/FreeForCharity/FFC-IN-Claude-Plugins>
- Gemini: <https://github.com/FreeForCharity/FFC-IN-Gemini-Gems/releases/download/latest/free-for-charity-helper.zip>

### Site managers: volunteers who make larger changes

You work in this repository directly, with an AI coding assistant or by hand.

- [Web developer training](https://ffcadmin.org/training/web-developer/)
- [Developer environment setup](https://ffcadmin.org/developer-environment-setup/), with separate guides for each AI coding
  tool
- [All FFC guides](https://ffcadmin.org/guides/)

### Getting help

The help section of [Edit your charity's website](https://ffcadmin.org/site-owner/) explains how to reach FFC,
including by text message. Please don't post personal details in GitHub issues; this repository
is public.

## Local development

Use Node 24 and pnpm 10.34.5, as pinned in CI.

```sh
pnpm install --frozen-lockfile
pnpm run build
pnpm run preview
```

Preview http://127.0.0.1:4173. Edit `public/`, rebuild, and preview again. Do not edit generated `out/` or the historical root HTML.

```sh
pnpm exec playwright install chromium
node --test tools/request-audit.test.mjs
pnpm run test:browser
pnpm run test:interactions
pnpm run test:consent
```

Set `SITE_ROOT=out` for browser and interaction tests against the export. Windows may use `BROWSER_CHANNEL=msedge`. Tests block submissions and analytics collection; they do not verify actual delivery or payments.

## Working documents

- [Current migration runbook](migration/README.md)
- [Content maintenance](migration/maintenance.md)
- [Deployment](DEPLOYMENT.md)
- [Rollback and backup gaps](migration/rollback-runbook.md)
- [Cleanup and verification](migration/closeout/README.md)
- [Partner-link research](migration/closeout/link-research.md)
- [PR and issue comparison](migration/closeout/backlog-review.md)
- [Decisions reserved for Drew](migration/owner-decisions.md)

Develop on a working branch. Main merges deploy production and require Drew's explicit approval. DNS, Cloudflare, Hostinger, WordPress, Google Workspace, routing, and hosting cancellations require separate approval.

Older template and conversion documents are historical evidence. Original template instructions are preserved in `migration/history/`.
