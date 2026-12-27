// Checks that every picture on the published pages comes back from GitHub Pages
// with real content. On 2026-12-13 a GitHub Pages deployment served some image
// files as 0-byte responses at random; Cloudflare then kept those empty copies
// for hours, so pictures showed blank for visitors. A fresh deployment fixed it.
//
// Every request here carries a unique query string, so it always reaches
// GitHub's copy and never stores anything under the URLs visitors use.
import {stat,appendFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {JSDOM,VirtualConsole} from 'jsdom';

const IMAGE_EXT=/\.(?:avif|gif|jpe?g|png|svg|webp)$/i;

export function collectImageUrls(html,pageUrl){
  const document=new JSDOM(html,{url:pageUrl,virtualConsole:new VirtualConsole()}).window.document;
  const origin=new URL(pageUrl).origin,urls=new Set();
  const add=value=>{
    if(!value||value.startsWith('data:'))return;
    let u;try{u=new URL(value,pageUrl);}catch{return;}
    if(u.origin===origin&&IMAGE_EXT.test(u.pathname))urls.add(u.origin+u.pathname);
  };
  for(const el of document.querySelectorAll('img,source')){
    add(el.getAttribute('src'));
    for(const part of (el.getAttribute('srcset')||'').split(','))add(part.trim().split(/\s+/)[0]);
  }
  // Full-size originals opened by gallery/lightbox links.
  for(const a of document.querySelectorAll('a[href]'))add(a.getAttribute('href'));
  return [...urls].sort();
}

export function judge({status,bytes,expectedBytes}){
  if(status!==200)return `HTTP ${status}`;
  if(bytes===0)return 'empty file (0 bytes)';
  if(expectedBytes&&bytes!==expectedBytes)return `wrong size (${bytes} bytes served, ${expectedBytes} expected)`;
  return null;
}

async function localSize(root,pathname){
  try{return (await stat(resolve(root,'.'+decodeURIComponent(pathname)))).size;}catch{return null;}
}

async function fetchFresh(fetchImpl,url,tag){
  const u=new URL(url);u.searchParams.set('sth-img-check',`${Date.now()}-${tag}`);
  const r=await fetchImpl(u,{headers:{'user-agent':'STH-Image-Check/1.0 (+gh-actions)','cache-control':'no-cache'},signal:AbortSignal.timeout(20000)});
  const body=await r.arrayBuffer();
  return {status:r.status,bytes:body.byteLength,finalUrl:r.url||String(u),text:()=>new TextDecoder().decode(body)};
}

export async function checkSite({base='https://slopestohope.org',routes,localRoot='public',fetchImpl=fetch,concurrency=4}={}){
  const pages=[],images=new Map();
  for(const route of routes){
    const pageUrl=new URL(route,base).href;
    let page;
    try{page=await fetchFresh(fetchImpl,pageUrl,'page');}catch(e){pages.push({url:pageUrl,problem:`request failed (${e.message})`});continue;}
    if(page.status!==200||page.bytes===0){pages.push({url:pageUrl,problem:judge({status:page.status,bytes:page.bytes})||'empty page'});continue;}
    // QR short links redirect off-site; only pictures on our own pages are checked.
    const finalUrl=new URL(page.finalUrl);
    if(finalUrl.origin!==new URL(base).origin)continue;
    finalUrl.search='';
    for(const img of collectImageUrls(page.text(),finalUrl.href))if(!images.has(img))images.set(img,route);
  }
  const queue=[...images.keys()],problems=[];
  let n=0;
  async function worker(){
    while(queue.length){
      const url=queue.shift(),i=n++;
      let problem;
      try{
        const r=await fetchFresh(fetchImpl,url,i);
        problem=judge({status:r.status,bytes:r.bytes,expectedBytes:await localSize(localRoot,new URL(url).pathname)});
      }catch(e){problem=`request failed (${e.message})`;}
      if(problem)problems.push({url,page:images.get(url),problem});
    }
  }
  await Promise.all(Array.from({length:concurrency},worker));
  return {pagesChecked:routes.length,imagesChecked:images.size,pageProblems:pages,imageProblems:problems.sort((a,b)=>a.url.localeCompare(b.url))};
}

// Every page the build publishes: tools/build.mjs copies all of public/.
async function publishedRoutes(root='public'){
  const {glob}=await import('glob');
  const files=await glob('**/index.html',{cwd:root,nodir:true,posix:true});
  return files.map(f=>'/'+f.replace(/index\.html$/,'')).sort();
}

if(process.argv[1]?.endsWith('verify-live-images.mjs')){
  const result=await checkSite({base:process.env.SITE_URL||'https://slopestohope.org',routes:await publishedRoutes()});
  const bad=result.pageProblems.length+result.imageProblems.length;
  console.log(`Checked ${result.pagesChecked} pages and ${result.imagesChecked} picture files: ${bad} problem(s).`);
  for(const p of result.pageProblems)console.log(`::error::Page ${p.url}: ${p.problem}`);
  for(const p of result.imageProblems)console.log(`::error::Picture ${p.url} (on ${p.page}): ${p.problem}`);
  if(process.env.GITHUB_OUTPUT)await appendFile(process.env.GITHUB_OUTPUT,`problems=${bad}\n`);
  if(process.env.GITHUB_STEP_SUMMARY){
    const lines=[`### Live picture check`,'',`Checked ${result.pagesChecked} pages and ${result.imagesChecked} picture files: **${bad} problem(s)**.`,''];
    for(const p of [...result.pageProblems,...result.imageProblems])lines.push(`- ${p.url}${p.page?` (on ${p.page})`:''}: ${p.problem}`);
    await appendFile(process.env.GITHUB_STEP_SUMMARY,lines.join('\n')+'\n');
  }
  process.exit(bad?1:0);
}
