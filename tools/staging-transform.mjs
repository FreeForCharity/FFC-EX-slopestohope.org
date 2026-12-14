// Turns a normal build in out/ into the practice ("staging") copy.
// Run only by .github/workflows/staging-deploy.yml, after `pnpm run build`.
// It never runs for the live site, so slopestohope.org's build is unchanged.
//
// What it changes in out/:
//   - removes CNAME, so the copy never claims the slopestohope.org address
//   - tells search engines not to list any page (robots meta + X-Robots-Tag header)
//   - removes sitemap.xml
//   - replaces the analytics/HubSpot tracking loader with one that loads nothing
//   - adds a yellow "PRACTICE COPY" bar to the top of every page
//   - removes the "Cookie settings" button (tracking is always off here)
//   - rewrites links/redirects to slopestohope.org so visitors stay on the copy
// The copy is unlisted, not password-protected: anyone with the address can view it.
import {readFile,writeFile,rm} from 'node:fs/promises';
import {resolve,relative} from 'node:path';
import {glob} from 'glob';

const root=resolve('.'),out=resolve('out');
if(relative(root,out)!=='out')throw new Error('Invalid export directory');

await rm(resolve(out,'CNAME'),{force:true});
await rm(resolve(out,'sitemap.xml'),{force:true});
// Crawlers must be allowed to read pages so they see "noindex"; a blocked page can still be listed.
await writeFile(resolve(out,'robots.txt'),'User-agent: *\nAllow: /\n');
// Cloudflare Pages also sends a noindex header on every response, files included.
await writeFile(resolve(out,'_headers'),'/*\n  X-Robots-Tag: noindex, nofollow\n');

// Tracking loader stand-in: keeps page code that calls gtag() from erroring,
// but loads no Google Analytics, HubSpot tracking or Cloudflare analytics.
await writeFile(resolve(out,'assets/consent.js'),
`(function(){'use strict';
window.disableHubSpotCookieBanner=true;
window.dataLayer=window.dataLayer||[];
window.gtag=function(){};
window._hsq=window._hsq||[];window._hsq.push(['doNotTrack']);
document.querySelectorAll('script[src*="cloudflareinsights.com"]').forEach(function(s){s.remove();});
})();
`);

const ROBOTS='<meta name="robots" content="noindex, nofollow">';
const BAR='<div id="sth-staging-bar" style="position:sticky;top:0;z-index:99999;background:#ffd400;color:#111;font:600 14px/1.4 system-ui,sans-serif;text-align:center;padding:6px 12px;">PRACTICE COPY — not the live site. Forms here still send real submissions.</div>';

let pages=0;
for(const file of await glob('**/*.html',{cwd:out,nodir:true})){
  const path=resolve(out,file);
  let html=await readFile(path,'utf8');
  if(!/<head\b[^>]*>/i.test(html))continue; // fragments stay as they are
  html=html.replace(/<meta\s+name=["']robots["'][^>]*>/gi,'');
  html=html.replace(/<head\b[^>]*>/i,m=>m+ROBOTS);
  html=html.replace(/<script[^>]*static\.cloudflareinsights\.com[^>]*>\s*<\/script>/gi,'');
  // Tracking is always off here, so the footer's "Cookie settings" button has nothing to open.
  html=html.replace(/<button\b[^>]*data-open-cookie-settings[^>]*>[\s\S]*?<\/button>/gi,'');
  // Keep visitors on the practice copy: links and redirects to slopestohope.org
  // (including the QR-code redirect pages) become same-site links here.
  html=html.replace(/https?:\/\/(?:www\.)?slopestohope\.org(?=[\/"'?#&\s<)]|$)\/?/gi,'/');
  if(/<body\b[^>]*>/i.test(html))html=html.replace(/<body\b[^>]*>/i,m=>m+BAR);
  await writeFile(path,html);
  pages++;
}
console.log(`Staging copy prepared: ${pages} pages marked practice-only, tracking off, CNAME and sitemap removed`);
