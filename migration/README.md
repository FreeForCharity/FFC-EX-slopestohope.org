# Current migration runbook

Updated November 10, 2026. This supersedes the [September 11 checkpoint](history/september-11-checkpoint.md). The September 18 audit recorded .org serving the static release independently of .com; initial cutover was complete.

On November 10, 2026, slopestohope.com returned a path-preserving HTTP 301 to the matching .org path on every URL tested, including WordPress-only paths such as /wp-login.php and /?p=1. Cutover is therefore complete in both directions as observed from outside: .com serves none of its own content.

**What generates that 301 is undetermined.** The response carries `server: cloudflare`, a `cf-ray` header and Cloudflare NEL reporting, but Cloudflare adds those to everything it proxies, including responses an origin produced, so they place Cloudflare in the request path and prove nothing about where the redirect is applied. Two observations lean weakly the other way — toward an origin generating it — and neither is proof: the response sets `content-type: text/html; charset=UTF-8`, which a Cloudflare redirect rule does not normally do, and time-to-first-byte measured 170–350 ms across three requests, longer than an edge rule would typically take. Settling this needs account access, not more probing from outside, and it has a retirement consequence recorded under [domain fallback and retirement](rollback-runbook.md#domain-fallback-and-retirement). Verify current routing before future production work.

## Architecture

`public/` is the maintained source tree. `tools/validate.mjs` checks captured wording, links, assets, legacy-residue exclusions, metadata, exact HubSpot embeds, consent wiring, and accessibility invariants. `tools/build.mjs` copies public to out and generates sitemap.xml and robots.txt. Pages publishes only out.

### Route classes

`out/` holds 22 `index.html` files in three classes. Each class is defined by a signal carried in the file, so membership can be re-derived from a build instead of trusted from this list. Prefer re-deriving it. These counts have now drifted twice: the published figure read 11 from launch until November 10, 2026, because /pickup/ was added on October 26 without reaching the prose, and it changed again when FAQ and Donors were retired. Re-measure before quoting any number here.

**Published pages — 10.** Indexable, listed in `sitemap.xml`, `robots` meta `max-image-preview:large`. Home, Contact Us, Our Story, Team, Gallery, Partners, Pickup, COO Summit 2026, Privacy Policy, Terms of Service. This is what "published pages" means everywhere in these docs.

Note this is not the same set as the 9 **captured** pages named elsewhere. The two differ by /pickup/, which was authored for .org around its HubSpot form rather than cloned from .com, so it is published but not captured. Both figures are right; they count different things. Do not reconcile one to the other.

**Unlisted pages — 11.** `noindex,nofollow` and absent from `sitemap.xml`, in three kinds. Eight are QR redirect shims — /card, /flyer, /tote, /banner, /thanks, /poster, /tr, /slides — each a title-only document whose body is a three-layer redirect (meta refresh, `location.replace`, and a visible link) to the homepage carrying the UTM tags in [qr-redirects.json](qr-redirects.json). They exist so printed material can use a short URL, and they live in the repo as GitHub fallbacks while Cloudflare account rules stay unverified. The ninth is /coosummit26confirm/, the COO Summit form confirmation page. The last two are /faq/ and /donors/, retired in November 2026 because nothing linked to them and now redirecting to the homepage; they are kept as routes so their published URLs do not 404.

**Compatibility redirect — 1.** /staff/ is an HTML browser redirect to /team/, not a server-side 301. It is the only route carrying no `robots` meta at all; the QR shims are `noindex` and it is not, which is an inconsistency, not a decision anyone recorded.

Retired archives, GiveWP pages, policy shells, and the empty Volunteer page remain excluded.

`qr-redirects.json` is a written record, not an input: no tool reads it, so it and the eight shim files can disagree without anything failing. PR #138 existed to fix exactly that drift, after /presentation was renamed to /slides but kept `utm_content=presentation` and would have misreported the item in analytics.

Original Elementor/BuddyX runtimes and mirrored media preserve presentation. Approved .org changes include the hero, Candid integration, Partners and FAQ cleanup, policies, analytics behavior, exact form embeds, and COO page. Blind recapture of .com can overwrite these changes.

## Integrations

| Integration | Configuration |
|---|---|
| Newsletter | HubSpot `9a181260-20a9-408c-8591-cca3093d7e3f` |
| Contact | HubSpot `f35f941a-7978-41cc-aabc-4dc669ac9a0a` |
| COO Summit | HubSpot `05a4b6fe-6b23-433e-bf08-e667071c8d3b` |
| Portal | `244348981`, region `na2`, exact adjacent loader/frame snippet |
| Measurement | Google tag `GT-MKTP8299`, GA4 `G-XEWDW3TYVZ` |
| Preferences | Region-aware: analytics is enabled by default where prior consent is not required; EEA/UK-region visitors are prompted before optional analytics loads; footer settings permit decline/re-enable everywhere; advertising consent remains denied |
| Giving | Givebutter and RallyUp are the approved website fundraising providers. Do not add another provider without Drew's explicit approval. |
| Other content | Captured maps, social links, Instagram, and other third-party embeds |

Owner decisions September 19-20, 2026: declining analytics must suppress optional client-side analytics and performance telemetry, including Cloudflare RUM. Analytics should otherwise be enabled wherever prior consent is not required, with a consent prompt shown before optional analytics in the EEA/UK-region set. The site resolves country from Cloudflare's same-origin `/cdn-cgi/trace` endpoint before enabling analytics for a visitor without a saved preference; if location cannot be resolved, it fails closed and shows the consent prompt. Saved choices take precedence. The site-side guard blocks Cloudflare RUM while analytics is denied or regional consent is pending and stores explicit choices in the first-party `sth_analytics` cookie. The remaining Cloudflare account configuration must disable RUM (`disable_rum=true`) both when `sth_analytics=denied` and for first-time visitors in the prior-consent region set until `sth_analytics=granted`; the exact combined dashboard expression still requires authenticated Cloudflare configuration and verification. This documents implementation behavior, not a legal-compliance determination.

## Maintenance and evidence

Follow [maintenance](maintenance.md), [deployment](../DEPLOYMENT.md), and [rollback](rollback-runbook.md). Preserve unresolved facts, recipient settings, and provider choices. Intentional .com email addresses are not asset dependencies.

`tools/release-policy.mjs` reapplies exact embeds, consent/footer markup, accessibility adaptations, and verified link repairs; it also generates the two policies. Gallery descriptions are in `migration/gallery-descriptions.json`. Explicit link exceptions are in `tools/link-policy.mjs`, preserving historical inventory URLs.

`pnpm run capture` is an import/recovery tool, not publishing. Run it only in a disposable branch, reviewing the complete diff. Do not bypass the homepage recapture guard as routine maintenance.

Beginning September 27, 2026, homepage collection totals are maintained from the authoritative Google Drive `Storage Unit - Inventory` FY27 sheet. The sync is limited to the displayed FY27/current-goal pounds, the cumulative pounds since December 2023, the 20,000-pound progress percentage, and the matching maintained inventory baseline. The source sheet is read-only to the sync; unrelated website content and functionality must remain unchanged.

See [current verification](closeout/README.md) and [owner decisions](owner-decisions.md). Older reports describe their own route counts and consent behavior. Generic Free For Charity template/conversion documents elsewhere in the repository are historical reference only; references there to Zeffy, Microsoft Forms, Clarity, Meta Pixel, or other template integrations do not describe the Slopes to Hope production site. Render tests do not prove CRM storage, inbox delivery, payment completion, indexing, or private backup restorability.
