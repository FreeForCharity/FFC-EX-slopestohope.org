# Slopes to Hope — Current Repository Instructions

> **Current override — September 19, 2026.** This repository no longer uses the Free For Charity template architecture described in the legacy section below. For all work in this repository, this section, the root `README.md`, and the current files under `migration/` take precedence. The legacy template instructions are retained below only as historical reference and must not govern implementation, testing, deployment, or file selection.

## Current architecture and guardrails

- Maintained website source: `public/`.
- Generated export: `out/`. Never edit `out/` directly.
- Production: GitHub Pages at `https://slopestohope.org`.
- Production deployment: `.github/workflows/deploy.yml` validates/builds and publishes only `out/` after a push to `main`.
- Runtime/tooling: Node 24, pnpm 10.34.5, and the frozen `pnpm-lock.yaml`.
- Current published set: 11 routes plus the `/staff/` browser redirect described in `migration/README.md`.
- Validation: run `pnpm run build`, `node --test tools/request-audit.test.mjs`, `pnpm run test:browser`, `pnpm run test:interactions`, and `pnpm run test:consent` as applicable. Use `SITE_ROOT=out` for testing the generated export.
- Do not treat the old `html-site/`, Next.js, template subpath, or Free For Charity deployment instructions below as current production architecture.
- Do not blindly recapture the WordPress `.com` site into this repository; approved `.org` adaptations can be overwritten. Follow `migration/maintenance.md` and `migration/README.md`.
- Preserve the exact HubSpot form embeds, approved analytics/consent behavior, donation destinations, accessibility adaptations, and current validation policy unless a change is explicitly approved.
- A merge to `main` deploys production and requires Drew's explicit approval. DNS, Cloudflare, CNAME, domain routing, Hostinger/WordPress, Google Workspace, hosting retirement, and similar production settings require separate explicit approval.

## Practice copy (staging) — required workflow for every website change (since December 14, 2026)

- Live site: `https://slopestohope.org`, published automatically from `main`.
- Practice copy: `https://slopestohope-staging.pages.dev`, published automatically from the `staging` branch. Details: `STAGING.md`.

For every website change:

1. Make the change on its own new branch, starting from `main`.
2. Merge that branch into `staging` (not `main`), so it shows on the practice copy within a few minutes.
   Before telling Drew, confirm the "Deploy practice copy (staging)" run for that change finished successfully.
3. Tell Drew it's ready to review at `https://slopestohope-staging.pages.dev` and what to look at.
4. Only after Drew says yes: open a pull request from that same branch into `main`. Merging to `main` publishes the live site and needs Drew's explicit approval.

Also:

- Never push or merge straight to `main` without Drew's approval.
- Don't change the staging setup (`.github/workflows/staging-deploy.yml`, `.github/workflows/staging-sync.yml`, `tools/staging-transform.mjs`) unless asked.
- Don't copy changes from `main` into `staging` by hand; `staging-sync.yml` does it automatically, including the nightly pounds update.
- Forms on the practice copy are real HubSpot forms; don't submit test entries.
- Never merge the `staging` branch itself into `main`. Only the approved draft's own branch goes to `main`; staging can hold other drafts, including rejected ones.
- Don't test donations or payments on the practice copy. Donate buttons lead to the real donation pages.
- Removing or bringing back a draft on `staging`: follow the "Removing a rejected draft", "Bringing back a rejected draft" and "Separate approvals" sections of `AGENTS.md` exactly (identify the exact commits, show Drew the actual changes, get his yes, `git revert`, build and check other drafts, push normally, confirm the deploy for that commit). Never resolve a conflict by bringing back a removed draft or siding with an older draft.
- Never force-push, reset or rewrite `staging`. Always fetch the latest `staging` before changing it.
- Current operational references: `README.md`, `migration/README.md`, `migration/maintenance.md`, `DEPLOYMENT.md`, and `migration/rollback-runbook.md`.

---

## Legacy Free For Charity template instructions — historical and non-operative

# Free For Charity Web Application

Free For Charity is deployed as a pure HTML static website to GitHub Pages at a subpath. The repository maintains both an HTML production version and a Next.js development version.

**ALWAYS reference these instructions first and fallback to search or bash commands only when you encounter unexpected information that does not match the info here.**

## Repository Architecture

### Two-Version System

This repository contains TWO versions of the website:

1. **HTML Static Site** (`html-site/` directory)
   - **Purpose**: PRODUCTION deployment to GitHub Pages
   - **Technology**: Pure HTML, CSS, vanilla JavaScript
   - **Deployment**: Direct upload, no build step
   - **URL**: https://freeforcharity.github.io/FFC-IN-Single_Page_Template_HTML/
   - **Status**: Production-ready with basePath configured
   - **Asset paths**: All paths include `/FFC-IN-Single_Page_Template_HTML/` prefix

2. **Next.js SPA** (`src/` directory)
   - **Purpose**: Development and testing only
   - **Technology**: Next.js 16.0.7, TypeScript, Tailwind CSS
   - **Deployment**: NOT deployed (CI testing only)
   - **Usage**: Local development and automated testing

### Deployment Flow

1. **CI Workflow** (`.github/workflows/ci.yml`): Tests Next.js build for code quality
2. **Deploy Workflow** (`.github/workflows/deploy.yml`): Deploys `html-site/` to GitHub Pages

**Important**: Production uses `html-site/` with basePath `/FFC-IN-Single_Page_Template_HTML/`, NOT the Next.js build output.

## Working Effectively

### Environment Setup

- **Node.js Version**: Requires Node.js 20.x (validated with v20.19.5)
- **Package Manager**: Uses npm with pnpm-lock.yaml

### Bootstrap and Build Process

**Next.js Build Process (Development/Testing Only)**

- `pnpm run build` -- Builds the Next.js static site (~30 seconds)
- Output goes to `./out` directory
- Build is used for CI testing, NOT for deployment
- Google Fonts are NOT used in this project (imports have been removed)
- Build generates 12 static pages (1 homepage + 7 policy pages + 1 not-found page + 2 metadata files: sitemap.xml, robots.txt)
- NEVER CANCEL. Set timeout to 180+ seconds for safety.

**Production Deployment (HTML Static Site)**

- Location: `html-site/` directory
- No build step required
- Pre-built HTML/CSS/JS files ready to serve
- Deployed directly to GitHub Pages

### Core Commands and Timings

1. `pnpm install` -- takes ~17 seconds. NEVER CANCEL. Set timeout to 60+ seconds.
2. `pnpm run lint` -- takes ~2 seconds. Produces 8 warnings about img tags and React hooks (expected). Set timeout to 30+ seconds.
3. `pnpm run build` -- takes ~30 seconds. NEVER CANCEL. Set timeout to 180+ seconds.
4. `pnpm run dev` -- starts in ~1 second with turbopack. NEVER CANCEL. Set timeout to 30+ seconds.
5. `pnpm run preview` -- serves built static files. NEVER CANCEL. Set timeout to 30+ seconds.

### Development Workflow

```bash
# Install dependencies (17 seconds)
pnpm install

# Start development server (1 second startup)
pnpm run dev
# Visit http://localhost:3000

# Lint code (2 seconds, 8 warnings expected)
pnpm run lint

# Build for production (30 seconds)
pnpm run build

# Preview built site
pnpm run preview
# Visit http://localhost:3000
```

## Validation Requirements

### Manual Testing Scenarios

**ALWAYS test application functionality after making changes:**

1. **Homepage Load Test**: Navigate to http://localhost:3000 and verify page loads completely
2. **Navigation Test**: Test mobile hamburger menu and desktop navigation
3. **Popup System Test**: Click "Donate" and "Volunteer" buttons to test global popup functionality
4. **Responsive Design Test**: Verify mobile and desktop layouts work correctly
5. **Static Content Test**: Verify all sections load (Programs, Impact, Team, FAQ)
6. **Logo Rendering Test**: Verify logos display correctly in NavBar (top left) and hero section

### Automated Testing

**Playwright tests are available to validate critical functionality:**

```bash
# Build the site first
pnpm run build

# Install Playwright browsers (first time only)
pnpm exec playwright install chromium

# Run all tests
pnpm test

# Run tests in headed mode (to see browser)
pnpm run test:headed

# Run tests with UI
pnpm run test:ui
```

**Test Suites:**

- `tests/logo.spec.ts` - Verifies logo visibility in NavBar and hero section
- `tests/github-pages.spec.ts` - Validates image loading for GitHub Pages deployment

**Testing Image Rendering for GitHub Pages:**
To test the GitHub Pages deployment locally with basePath:

```bash
# Build with basePath for GitHub Pages
NEXT_PUBLIC_BASE_PATH=/FFC_Single_Page_Template pnpm run build

# Preview the site
pnpm run preview

# Run tests (in another terminal)
pnpm test
```

### Pre-Commit Validation

**ALWAYS run before committing changes:**

```bash
pnpm run lint  # Fix any errors, warnings about img tags are expected
pnpm test     # Run automated tests (requires build first)
```

## Application Architecture

### Key Features

- **Global Popup System**: Centralized Donate/Volunteer modals accessible from any component
  - Provider: `src/app/components/PopupProvider.tsx`
  - Mount: `src/app/components/PopupsRootClient.tsx`
  - Buttons: `DonateButton.tsx`, `VolunteerButton.tsx`
- **Mobile Navigation**: Slide-out panel with overlay in `NavBar.tsx`
- **Static Export**: Configured for GitHub Pages deployment via `next.config.ts`
- **SEO Optimized**: Comprehensive metadata in `layout.tsx`, sitemap, and robots.txt
- **GitHub Pages Image Support**: Assets use `assetPath()` helper to handle basePath for GitHub Pages deployment

### Project Structure

**Note: Folder structure was refactored to use consistent kebab-case naming and remove redundant suffixes.**

**IMPORTANT:** When updating this structure, ALWAYS show all items fully. When new pages or folders are added, explicitly list them here. Do NOT use placeholders like `[other policy pages]` or `[other feature folders]` - show the actual folder names.

```
src/
├── app/                                        # Next.js app directory
│   ├── page.tsx                               # Main homepage entry point
│   ├── layout.tsx                             # Root layout with metadata, providers
│   ├── globals.css                            # Global styles
│   ├── home-page/                             # Homepage components (formerly Figma-Home-page)
│   ├── cookie-policy/                         # Cookie Policy page
│   ├── donation-policy/                       # Donation Policy page
│   ├── free-for-charity-donation-policy/      # Free For Charity Donation Policy page
│   ├── privacy-policy/                        # Privacy Policy page
│   ├── security-acknowledgements/             # Security Acknowledgements page
│   ├── terms-of-service/                      # Terms of Service page
│   ├── vulnerability-disclosure-policy/       # Vulnerability Disclosure Policy page
│   ├── sitemap.ts                             # Dynamic sitemap generation
│   └── robots.ts                              # Robots.txt configuration
├── components/                                # All UI components (kebab-case naming)
│   ├── header/                               # Site header/navigation
│   ├── footer/                               # Site footer
│   ├── cookie-consent/                        # Cookie consent banner
│   ├── google-tag-manager/                    # Analytics integration
│   ├── ui/                                    # Reusable UI components
│   ├── home-page/                             # Homepage-specific components
│   ├── home/                                  # Alternative home components
│   ├── domains/                               # Domain-related components
│   ├── donate/                                # Donation components
│   ├── volunteer/                             # Volunteer components
│   ├── 501c3/                                 # 501c3 charity components
│   ├── about-us/                              # About page components
│   ├── charity-validation-guide/              # Charity validation guide components
│   ├── contact-us/                            # Contact form components
│   ├── endowment-fund/                        # Endowment fund components
│   ├── free-charity-web-hosting/              # Web hosting program components
│   ├── guidestar-guide/                       # GuideStar guide components
│   ├── help-for-charities/                    # Help resources
│   ├── online-impacts-onboarding/             # Online impacts onboarding components
│   ├── pre501c3/                              # Pre-501c3 charity components
│   ├── service-delivery-stages/               # Service delivery stages components
│   ├── techstack/                             # Technology stack components
│   ├── tools-for-success/                     # Tools and resources
│   ├── volunteer-proving-ground/              # Volunteer proving ground components
│   └── web-developer-training-guide/          # Web developer training guide components
├── data/                                      # Static content
│   ├── faqs/                                  # FAQ JSON files
│   ├── team/                                  # Team member data
│   └── testimonials/                          # Testimonial data
└── lib/                                       # Utility functions
    └── assetPath.ts                           # Helper for GitHub Pages basePath support
```

**Naming Conventions:**

**IMPORTANT: All folders MUST use kebab-case (lowercase with hyphens)**

- All component folders use kebab-case (e.g., `home-page`, `cookie-consent`)
- All app route folders use kebab-case (e.g., `cookie-policy`, `privacy-policy`)
- Removed redundant `-components` suffix from folder names
- Removed Figma references from folder names
- Consistent structure makes imports clearer and more maintainable

**Why kebab-case is Required:**

1. **SEO Best Practice**: Search engines prefer kebab-case URLs as they clearly separate words and improve readability
   - Source: Google Search Central - "Use hyphens to separate words in URLs" (https://developers.google.com/search/docs/crawling-indexing/url-structure)
   - Source: Moz SEO Guide - "Hyphens are treated as space by search engines" (https://moz.com/learn/seo/url)

2. **URL Readability**: Kebab-case URLs are more readable to both users and search engines
   - Example: `/cookie-policy` is clearer than `/cookiepolicy` or `/CookiePolicy`
   - Hyphens act as word separators, improving keyword recognition

3. **Industry Standard**: Kebab-case is the web standard for URLs and file paths
   - Used by major frameworks (Next.js, React Router, Vue Router)
   - Consistent with HTTP/REST API conventions

4. **Accessibility**: Screen readers handle hyphenated text better than camelCase or PascalCase

**Never use PascalCase or camelCase for folder names** - it negatively impacts SEO and URL readability.

### Configuration Files

- `next.config.ts` - Static export configuration
- `tsconfig.json` - TypeScript configuration with path aliases
- `eslint.config.mjs` - ESLint with Next.js rules
- `postcss.config.mjs` - Tailwind CSS PostCSS configuration
- `.github/workflows/ci.yml` - CI workflow for testing
- `.github/workflows/deploy.yml` - GitHub Pages deployment
- `.github/workflows/codeql.yml` - Security scanning
- `.github/workflows/lighthouse.yml` - Performance monitoring

## Common Tasks

### Content Updates

- **Homepage content**: Edit `src/app/page.tsx`
- **Navigation links**: Update `src/app/components/NavBar.tsx`
- **Team information**: Modify `src/app/data/team.ts`
- **FAQ content**: Update `src/app/data/faqs.ts`
- **Testimonials**: Edit `src/app/data/testimonials.ts`

### SEO and Metadata

- **Site metadata**: Edit `metadata` object in `src/app/layout.tsx`
- **Sitemap**: Update `src/app/sitemap.ts` for new routes
- **Robots.txt**: Modify `src/app/robots.ts`

### Styling and UI

- **Global styles**: Edit `src/app/globals.css`
- **Component styles**: Use Tailwind classes directly in components
- **Font issues**: Remember to handle Google Fonts limitation when building

### Adding Images and Assets

When adding images or other static assets that need to work on both custom domain and GitHub Pages:

**ALWAYS use the `assetPath()` helper for images:**

```typescript
import { assetPath } from "../lib/assetPath";

// In your component:
<img src={assetPath("/my-image.png")} alt="Description" />
```

**Why this is needed:**

- Custom domain (ffcworkingsite1.org): images at `/my-image.png`
- GitHub Pages: images at `/FFC_Single_Page_Template/my-image.png`
- The helper automatically handles both scenarios based on the `NEXT_PUBLIC_BASE_PATH` environment variable

**Files using assetPath:**

- `src/app/components/NavBar.tsx` - Logo in navigation
- `src/app/page.tsx` - Logo in hero section

### Deployment Process

The site auto-deploys to GitHub Pages via `.github/workflows/deploy.yml` when pushed to main branch:

1. Node.js 20 setup
2. `pnpm install --frozen-lockfile` for clean install
3. `NEXT_PUBLIC_BASE_PATH=/FFC_Single_Page_Template` is set for GitHub Pages deployment
4. `next build` builds the site with proper basePath
5. Playwright tests run to validate the build
6. Static files deployed from `./out` directory

**Dual Deployment:**

- **Custom domain**: https://ffcworkingsite1.org (CNAME configured, no basePath needed)
- **GitHub Pages**: https://freeforcharity.github.io/FFC_Single_Page_Template/ (basePath required)

## Known Issues and Limitations

### Google Fonts Build Failure

- **Issue**: `pnpm run build` fails with "ENOTFOUND fonts.googleapis.com"
- **Cause**: Network restrictions prevent Google Fonts access
- **Workaround**: Temporarily comment out font imports in `src/app/layout.tsx`
- **Files affected**: Lines 2, 9-12, 73 in `src/app/layout.tsx`

### ESLint Warnings

The project currently has 16 ESLint warnings. All have been reviewed and are acceptable:

**1. `@next/next/no-img-element` warnings (6 occurrences)** - ✅ ACCEPTABLE

- **Files**: `header/index.tsx`, `footer/index.tsx`, `endowment-fund/Hero/index.tsx`, `free-charity-web-hosting/About-FFC-Hosting/index.tsx`, `ui/General-Donation-Card.tsx`, `ui/trainingcard.tsx`
- **Cause**: Using `<img>` tags instead of Next.js `<Image />` component
- **Why acceptable**: Static export (`output: "export"`) is incompatible with Next.js Image Optimization. We use `assetPath()` helper to ensure images work on GitHub Pages.
- **Impact**: Images load correctly but without automatic optimization

**2. React Hooks warnings (10 occurrences)** - ⚠️ ACCEPTABLE but technical debt

- `react-hooks/set-state-in-effect` (6): Setting state in `useEffect` for accordion animations and cookie consent - works correctly
- `react-hooks/exhaustive-deps` (2): Missing effect dependencies - intentional for current implementation
- `react-hooks/immutability` (2): Direct mutation in Swiper setup - works correctly but violates best practices

**Running `pnpm run lint` will show these warnings - this is expected and does not indicate a problem.**

## GitHub Community Health Files

This repository includes a comprehensive set of GitHub-recognized community health files that automatically appear in GitHub's navigation interface. See [COMMUNITY_HEALTH_FILES.md](../COMMUNITY_HEALTH_FILES.md) for complete documentation.

### Core Documentation (Automatic GitHub Navigation)

**Files in repository root:**

- `README.md` - Main documentation (always visible in navigation)
- `LICENSE` - Apache 2.0 license (appears in License tab)
- `CODE_OF_CONDUCT.md` - Contributor Covenant 2.1 (appears in Code of conduct tab)
- `CONTRIBUTING.md` - Contribution guidelines (appears in Contributing tab and sidebar)
- `SECURITY.md` - Security policies (appears in Security tab)
- `SUPPORT.md` - Support resources and help (appears in sidebar)
- `CITATION.cff` - Academic citation info (enables "Cite this repository" button)
- `CHANGELOG.md` - Release notes and version history

**Files in .github directory:**

- `.github/FUNDING.yml` - Funding sources (enables "Sponsor" button)
- `.github/CODEOWNERS` - Code ownership (auto-assigns PR reviewers)
- `.github/PULL_REQUEST_TEMPLATE.md` - PR template (auto-populates PR description)
- `.github/ISSUE_TEMPLATE/` - Issue templates:
  - `bug_report.md` - Bug reporting template
  - `feature_request.md` - Feature request template
  - `documentation.md` - Documentation issue template
  - `reviewer-onboarding.md` - Reviewer onboarding template
  - `config.yml` - Issue template configuration with support links

### Verifying Community Health Files

To verify files are recognized by GitHub:

1. Visit: https://github.com/FreeForCharity/FFC_Single_Page_Template/community
2. Check navigation tabs on mobile (README, Code of conduct, Contributing, License, Security, More)
3. Look for "Sponsor" button in repository header
4. Look for "Cite this repository" button
5. Create a new issue to see issue templates
6. Create a new PR to see PR template

### Maintaining Community Health Files

When updating documentation:

- Keep files in their designated locations (root or .github/)
- Follow GitHub's naming conventions exactly
- Update COMMUNITY_HEALTH_FILES.md when adding new files
- Test that files appear in GitHub navigation after updates

## Quick Reference Commands

```bash
# Repository setup
node --version        # Verify Node.js 20.x
pnpm install          # 17 seconds

# Development
pnpm run dev          # http://localhost:3000 (1 second startup)
pnpm run lint         # 2 seconds, warnings expected

# Testing
pnpm run build        # Build first (required for tests)
pnpm test             # Run Playwright tests
pnpm run test:headed  # Run tests in headed mode
pnpm run test:ui      # Run tests with Playwright UI

# Production (requires font workaround)
pnpm run build        # 20 seconds when fonts disabled
pnpm run preview      # http://localhost:3000

# Test GitHub Pages deployment locally
NEXT_PUBLIC_BASE_PATH=/FFC_Single_Page_Template pnpm run build
pnpm run preview      # Test with basePath

# File structure overview
ls -la src/app/      # Main application code
ls -la public/       # Static assets (icons, images)
ls -la tests/        # Playwright test files
ls -la .github/      # GitHub workflows and configs
```

## Troubleshooting

### Build Failures

1. **Google Fonts error**: Apply font workaround in `layout.tsx`
2. **TypeScript errors**: Run `pnpm run lint` to identify issues
3. **Network timeouts**: Increase timeout values as specified above

### Development Server Issues

1. **Port conflicts**: Stop existing servers or use different port
2. **Cache issues**: Delete `.next` directory and rebuild
3. **Font rendering**: Expected to fail without workaround applied

Remember: **NEVER CANCEL** long-running commands. **ALWAYS** test manually after changes. **ALWAYS** apply Google Fonts workaround before building.
