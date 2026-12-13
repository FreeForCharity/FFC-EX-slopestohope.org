import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {collectImageUrls,judge,checkSite} from './verify-live-images.mjs';

test('collects same-site picture files from src, srcset and lightbox links',()=>{
  const html='<img src="/a.jpg" srcset="/a-300.jpg.webp 300w, /a-768.jpg.webp 768w"><img src="https://other.example/x.png"><img src="data:image/png;base64,AA"><source srcset="/b.webp 1x"><a href="/c.jpg">c</a><a href="/partners/">p</a>';
  assert.deepEqual(collectImageUrls(html,'https://slopestohope.org/'),[
    'https://slopestohope.org/a-300.jpg.webp','https://slopestohope.org/a-768.jpg.webp','https://slopestohope.org/a.jpg','https://slopestohope.org/b.webp','https://slopestohope.org/c.jpg']);
});

test('flags empty, truncated and failed responses',()=>{
  assert.equal(judge({status:200,bytes:5000,expectedBytes:5000}),null);
  assert.match(judge({status:200,bytes:0,expectedBytes:5000}),/empty/);
  assert.match(judge({status:200,bytes:4999,expectedBytes:5000}),/wrong size/);
  assert.match(judge({status:404,bytes:10}),/404/);
});

test('every request uses a unique cache-busting query so visitor URLs are never touched',async()=>{
  const seen=[];
  const fetchImpl=async url=>{
    seen.push(String(url));
    const path=new URL(url).pathname;
    const body=path==='/'?'<img src="/wp-content/uploads/2025/05/CBM.jpg.webp">':path.endsWith('CBM.jpg.webp')?new Uint8Array(0):'';
    return new Response(body,{status:200});
  };
  const r=await checkSite({routes:['/'],fetchImpl,localRoot:'public'});
  assert.equal(r.imagesChecked,1);
  assert.equal(r.imageProblems.length,1);
  assert.match(r.imageProblems[0].problem,/empty/);
  assert.ok(seen.every(u=>new URL(u).searchParams.has('sth-img-check')));
});

test('workflow republishes at most once and alerts when pictures stay broken',()=>{
  const wf=readFileSync('.github/workflows/post-deploy-images.yml','utf8');
  assert.match(wf,/workflows: \['Deploy to GitHub Pages'\]/);
  assert.match(wf,/gh workflow run deploy\.yml/);
  assert.match(wf,/github-actions\[bot\]/);
  assert.match(wf,/sth-live-picture-check/);
  assert.match(wf,/@drewrobertssth/);
});
