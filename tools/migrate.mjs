import {sharedCssHref} from './asset-version.mjs';
import { JSDOM, VirtualConsole } from 'jsdom';
import { mkdir, readFile, writeFile, stat, rm } from 'node:fs/promises';
import { resolve, dirname, relative, isAbsolute } from 'node:path';
import { createHash } from 'node:crypto';
import { EXCLUDED_ROUTES, sanitizeGiveWpContent, sanitizeLegacyContent } from './legacy-policy.mjs';
import {applyConsentAndPolicyLinks, applyReleasePolicy} from './release-policy.mjs';

export const SOURCE = 'https://slopestohope.com';
export const ROOT = resolve('public');
const CACHE = resolve('.migration-cache/source');
const offline = process.argv.includes('--offline');
const allowHomepageRecapture = process.argv.includes('--allow-homepage-recapture');
const LOCAL_ROUTE_PATHS = ['/coosummit26/','/pickup/'];
const report = { capturedAt: new Date().toISOString(), source: SOURCE, routes: [], assets: [], failures: [], adaptations: ['Hydrate LiteSpeed-delayed resources for static hosting.', 'Remove the LiteSpeed PHP guest probe and WordPress click-tracking POSTs.', 'Preserve original Elementor and theme runtimes; discover their dynamic assets in browser tests.', 'Remove the unused external Elementor Ally accessibility widget.', 'Remove obsolete Community Across America FAQ content and exclude its empty tag archive.', 'Serve locally captured fonts without the legacy Community Across America host dependency.', 'Exclude retired GiveWP workflow pages and route the orphaned Donors call to action to Givebutter.', 'Exclude the owner-approved title-only privacy-policy-2 and terms-of-service-2 shells.', 'Exclude unlinked empty WordPress archive and internal-template routes.', 'Normalize canonical and Open Graph URLs for the .org host and remove WordPress shortlinks.', 'Remove the deterministic 404 Instagram preview image while retaining the reel link and embed.', 'Preserve owner-authored local routes and merge them into the generated inventory after source recapture.'] };
const queue = new Set(), visited = new Set();
const sha = b => createHash('sha256').update(b).digest('hex');
export function within(root, path) {
  const file = resolve(root, decodeURIComponent(path).replace(/^[/\\]+/, ''));
  const rel = relative(root, file);
  if (!rel || rel.startsWith('..') || isAbsolute(rel) || rel.includes(':')) throw new Error(`Unsafe path: ${path}`);
  return file;
}
async function save(path, body) { await mkdir(dirname(path), {recursive:true}); await writeFile(path, body); }
export async function get(url) {
  for (let attempt=0; attempt<3; attempt++) {
    try {
      const res = await fetch(url, {signal:AbortSignal.timeout(30000), headers:{'User-Agent':'SlopesToHopeMigration/1.0 (read-only public snapshot)'}});
      if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) { if(attempt===2) throw e; await new Promise(r=>setTimeout(r,1000)); }
  }
}
const localHost = u => ['slopestohope.com','www.slopestohope.com'].includes(u.hostname);
export function rewrite(text) {
  return text.replace(/https?:\/\/(?:www\.)?slopestohope\.com(?=[/"'\s<]|$)/g, '')
    .replace(/https?:\\\/\\\/(?:www\.)?slopestohope\.com/g, '')
    .replace(/https?%3A%2F%2F(?:www\.)?slopestohope\.com/gi, 'https%3A%2F%2Fslopestohope.org')
    .replace(/https?:\/\/(?:www\.)?communityacrossamerica\.com(?=\/wp-(?:content|includes)\/)/gi, '');
}
export function sanitizeAllyText(text) {
  return text.replace(/\.ea11y[^{}]*\{[^{}]*\}/gi,'');
}
function assetUrl(value, base=SOURCE) {
  try {
    const u=new URL(value,base), legacyHost=['communityacrossamerica.com','www.communityacrossamerica.com'].includes(u.hostname);
    if((localHost(u)||legacyHost)&&/^\/wp-(content|includes)\//.test(u.pathname)&&!u.pathname.endsWith('/')&&u.pathname!=='/wp-content/uploads') return legacyHost?new URL(u.pathname+u.search,SOURCE):u;
  } catch {}
}
function enqueue(value,base) {const u=assetUrl(value,base); if(u) queue.add(u.pathname);}
export function scan(text, base=SOURCE) {
  // Decode Elementor's HTML-entity and JSON-escaped URL values before scanning.
  const decoded=text.replace(/\\\//g,'/').replace(/&(?:quot|apos|#0?3[49]|#x27);/g,'"').replace(/&amp;/g,'&');
  for(const m of decoded.matchAll(/(?:https?:\/\/(?:www\.)?slopestohope\.com)?\/wp-(?:content|includes)\/[^\s"'<>\\(){};,]+/g)) enqueue(m[0],base);
  if(/\.css(?:\?|$)/.test(base)) for(const m of decoded.matchAll(/(?:url\(\s*|@import\s*)["']?([^\s"')]+)["']?/g)) enqueue(m[1],base);
}
async function capture(url, path) {
  const dest=within(CACHE,path);
  if(offline) return readFile(dest);
  const bytes=await get(url); await save(dest,bytes); return bytes;
}
function dom(html,url) { return new JSDOM(html,{url,virtualConsole:new VirtualConsole()}); }
async function page(url) {
  const u=new URL(url), path=u.pathname.endsWith('/')?u.pathname+'index.html':u.pathname;
  const raw=await capture(url,path);
  const doc=dom(raw.toString(),url).window.document;
  const links=[...doc.querySelectorAll('a[href]')].map(a=>({text:a.textContent.trim(),url:a.href}));
  const entry={path:u.pathname,title:doc.title,sourceSha256:sha(raw),navigation:[...doc.querySelectorAll('nav a[href]')].map(a=>({text:a.textContent.trim(),url:a.href})),links,forms:[...doc.querySelectorAll('form')].map(f=>({action:f.action,method:f.method,html:f.outerHTML})),embeds:[...doc.querySelectorAll('iframe,[data-form-id],.hbspt-form')].map(e=>e.outerHTML),scripts:[...doc.scripts].map(s=>({src:s.src||s.getAttribute('data-src')||'',id:s.id})),widgets:[...new Set([...doc.querySelectorAll('[data-widget_type]')].map(e=>e.getAttribute('data-widget_type')))],bodyText:doc.body.textContent.replace(/\s+/g,' ').trim().slice(0,100000)};
  // Remove script/style content from the plain-text baseline without modifying the live document.
  const textDoc=dom(raw.toString(),url).window.document; textDoc.querySelectorAll('script,style').forEach(e=>e.remove()); entry.bodyText=textDoc.body.textContent.replace(/\s+/g,' ').trim();
  report.routes.push(entry);
  for(const s of [...doc.scripts]) {
    if(/track-the-click/.test(s.id+' '+s.src) || /var litespeed_vary=|var litespeed_docref=|window\.litespeed_ui_events=|window\.lazyLoadOptions=/.test(s.textContent) || s.type==='speculationrules') {s.remove(); continue;}
    if(s.type==='litespeed/javascript') {s.type='text/javascript'; if(s.hasAttribute('data-src')){s.src=s.getAttribute('data-src');s.removeAttribute('data-src');}}
  }
  // LiteSpeed places its combined bundle (including jQuery) last. Run separate
  // jQuery-dependent plugin files after that bundle, while keeping config first.
  const combined=[...doc.scripts].findLast(s=>/\/litespeed\/js\//.test(s.src));
  if(combined){
    let after=combined;
    for(const s of [...doc.scripts].filter(s=>/\/plugins\/elementskit-lite\//.test(s.src))){after.after(s);after=s;}
  }
  // Native lazy loading retains all responsive image candidates without PHP/cache dependencies.
  for(const el of doc.querySelectorAll('img,iframe')) {
    for(const [from,to] of [['data-src','src'],['data-litespeed-src','src'],['data-srcset','srcset'],['data-sizes','sizes']]) if(el.hasAttribute(from)){el.setAttribute(to,el.getAttribute(from));el.removeAttribute(from);}
    el.removeAttribute('data-lazyloaded');
  }
  doc.querySelectorAll('link').forEach(e=>{if(/wp-json|xmlrpc\.php|\/feed\//.test(e.href))e.remove();});
  // This loader does not carry content. Clear it even if an external tag is slow.
  const fallback=doc.createElement('script'); fallback.textContent="document.addEventListener('DOMContentLoaded',function(){document.querySelectorAll('.site-loader').forEach(function(e){e.classList.add('loaded');e.style.display='none';});});";doc.head.append(fallback);
  const normalized=doc.documentElement.outerHTML;
  scan(normalized,url);
  let html='<!DOCTYPE html>\n'+rewrite(normalized);
  // Absolute identity URLs must remain URLs, while navigation/assets are origin-relative.
  const final=dom(html,'https://slopestohope.org'+u.pathname).window.document;
  sanitizeLegacyContent(final, u.pathname);
  sanitizeGiveWpContent(final, u.pathname);
  const compatCSS=final.createElement('link');compatCSS.rel='stylesheet';compatCSS.href=sharedCssHref();final.head.append(compatCSS);
  const compatJS=final.createElement('script');compatJS.src='/assets/static-compat.js';final.body.append(compatJS);
  // Elementor also hides lightbox URLs inside base64 action settings. Plain
  // src/href rewriting cannot see them; decode, localize, and re-encode them.
  for(const el of final.querySelectorAll('[data-e-action-hash],a[href*="elementor-action"]'))for(const attr of ['data-e-action-hash','href']){
    const value=el.getAttribute(attr);if(!value?.includes('elementor-action'))continue;
    const decoded=decodeURIComponent(value.replace(/^#/,''));
    const converted=decoded.replace(/settings=([^&]+)/,(_m,b64)=>'settings='+Buffer.from(rewrite(Buffer.from(b64,'base64').toString())).toString('base64'));
    el.setAttribute(attr,'#'+encodeURIComponent(converted));
  }
  final.querySelectorAll('a[href=""]').forEach(a=>a.setAttribute('href','/'));
  final.querySelectorAll('link[rel="canonical"],meta[property="og:url"],meta[name="og:url"]').forEach(e=>{
    e.setAttribute(e.tagName==='LINK'?'href':'content','https://slopestohope.org'+u.pathname);
    if(e.tagName==='META'){e.removeAttribute('name');e.setAttribute('property','og:url');}
  });
  final.querySelectorAll('link[rel="shortlink"]').forEach(e=>e.remove());
  for(const image of final.querySelectorAll('img[src*="www.instagram.com/reel/DXXtI72EU5f/media/"]')){
    const link=image.closest('a');
    if(link&&link.querySelectorAll('img').length===1&&link.textContent.trim()==='')link.remove();
    else image.remove();
  }
  applyConsentAndPolicyLinks(final,u.pathname);
  if(u.pathname==='/'&&!allowHomepageRecapture){
    try{
      const existing=await readFile(within(ROOT,path),'utf8');
      const hasApprovedHomepageAdaptations=/class=["'][^"']*sth-hero|class=["'][^"']*sth-candid|\/assets\/home-visual\.css|\/assets\/hero\.css|\/assets\/hero\.js/.test(existing);
      const capturePreservesThem=final.querySelector('.sth-hero')&&final.querySelector('.sth-candid')&&final.querySelector('link[href^="/assets/home-visual.css"]')&&final.querySelector('link[href="/assets/hero.css"]')&&final.querySelector('script[src="/assets/hero.js"]');
      if(hasApprovedHomepageAdaptations&&!capturePreservesThem)throw new Error('Homepage capture would remove owner-approved migration adaptations. Reconcile the homepage changes explicitly before rerunning with --allow-homepage-recapture.');
    }catch(error){if(error?.code!=='ENOENT')throw error;}
  }
  await save(within(ROOT,path),'<!DOCTYPE html>\n'+final.documentElement.outerHTML);
  console.log('Captured',u.pathname);
  return links;
}
export async function mirrorAsset(path) {
  const url=SOURCE+path;
  const bytes=await capture(url,path);
  const isText=/\.(?:css|js|svg|json|map)$/i.test(path);
  if(isText) scan(bytes.toString(),url);
  const body=isText?sanitizeAllyText(rewrite(bytes.toString())):bytes;
  await save(within(ROOT,path),body);
  return {path,bytes:bytes.length,sourceSha256:sha(bytes)};
}
function localRouteEntry(path,html){
  const url='https://slopestohope.org'+path,doc=dom(html,url).window.document;
  const textDoc=dom(html,url).window.document;
  textDoc.querySelectorAll('script,style,.sth-phone-donate,.sth-season-label,.sth-season-win,.sth-footer-links,.sth-hero__credit,.sth-newsletter-policy,.sth-daf,.sth-footer-ein,footer [data-open-cookie-settings]').forEach(e=>e.remove());
  return {path,title:doc.title,source:'Locally authored promo page using the current Contact Us layout and owner-supplied copy.',sourceSha256:sha(html),navigation:[...doc.querySelectorAll('nav a[href]')].map(a=>({text:a.textContent.trim(),url:a.href})),links:[...doc.querySelectorAll('a[href]')].map(a=>({text:a.textContent.trim(),url:a.href})),forms:[...doc.querySelectorAll('form')].map(f=>({action:f.action,method:f.method,html:f.outerHTML})),embeds:[...doc.querySelectorAll('iframe,[data-form-id],.hbspt-form')].map(e=>e.outerHTML),scripts:[...doc.scripts].map(s=>({src:s.src||s.getAttribute('data-src')||'',id:s.id})),widgets:[...new Set([...doc.querySelectorAll('[data-widget_type]')].map(e=>e.getAttribute('data-widget_type')))],bodyText:textDoc.body.textContent.replace(/\s+/g,' ').trim()};
}
async function main(){
  await mkdir('migration',{recursive:true});
  const localRoutes=await Promise.all(LOCAL_ROUTE_PATHS.map(async path=>({path,html:await readFile(within(ROOT,path+'index.html'),'utf8')})));
  const sitemap=await capture(SOURCE+'/wp-sitemap.xml','wp-sitemap.xml');
  report.capturedAt=(await stat(within(CACHE,'wp-sitemap.xml'))).mtime.toISOString();
  const children=[...sitemap.toString().matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
  const urls=new Set();
  for(const child of children){const xml=await capture(child,new URL(child).pathname);for(const m of xml.toString().matchAll(/<loc>(.*?)<\/loc>/g)) urls.add(m[1]);}
  for(const url of urls){
    try{const links=await page(url);for(const link of links){try{const u=new URL(link.url); if(localHost(u)&&!u.search&&!/^\/wp-|\/feed\//.test(u.pathname)&&!(/\.[a-z0-9]+$/i.test(u.pathname)))urls.add(SOURCE+u.pathname);}catch{}}}
    catch(e){report.failures.push({url,error:offline&&e.code==='ENOENT'?'Not present in source capture; verify HTTP status in migration report':e.message});console.log(e.message);}
    if(urls.size>100)throw new Error('Unexpected route count; inspect inventory before continuing');
  }
  while(queue.size){const batch=[...queue].filter(p=>!visited.has(p)).slice(0,4);if(!batch.length)break;
    batch.forEach(p=>{queue.delete(p);visited.add(p);});
    await Promise.all(batch.map(async p=>{try{report.assets.push(await mirrorAsset(p));}catch(e){report.failures.push({url:SOURCE+p,error:e.message});}}));
    if(visited.size%40===0)console.log('Assets',visited.size);
  }
  for(const local of localRoutes){await save(within(ROOT,local.path+'index.html'),local.html);report.routes=report.routes.filter(route=>route.path!==local.path);report.routes.push(localRouteEntry(local.path,local.html));}
  await save(resolve('migration/inventory.json'),JSON.stringify(report,null,2)+'\n');
  await save(resolve('public/.nojekyll'),'');
  for (const route of EXCLUDED_ROUTES) await rm(within(ROOT,route),{recursive:true,force:true});
  await save(resolve('public/staff/index.html'),'<!doctype html><html lang="en"><meta charset="utf-8"><title>Team – Slopes to Hope</title><meta http-equiv="refresh" content="0;url=/team/"><link rel="canonical" href="https://slopestohope.org/team/"><a href="/team/">Team</a></html>');
  await applyReleasePolicy(ROOT);
  console.log(JSON.stringify({routes:report.routes.length,assets:report.assets.length,failures:report.failures},null,2));
}
if(process.argv[1]&&resolve(process.argv[1])===resolve('tools/migrate.mjs')) await main();
