import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareEdits, verifyInventory, synchronize, fundraisingReconciles } from './sync-homepage-from-sheets.mjs';
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const html = '<b>26,620 pounds</b> - Collected and Redistributed' +
  '<span>$9,123 raised</span><span>$25,000 goal</span></span></div><div data-value="36.49"></div>'.repeat(2) +
  '<div class="eael-progressbar eael-progressbar-circle" data-count="28.82">' +
  '<div class="eael-progressbar-circle-pie"></div>' +
  '<div class="eael-progressbar-title">' +
  'Goal:<br>5,765/20,000</div>';
const inventory = JSON.stringify({ pages: [{ bodyText:
  'Since December 2023… 26,620 pounds - Collected and Redistributed ' +
  'Goal:5,765/20,000'
}] });
test('updates only the three approved homepage values and two baseline values', () => {
  const updated = prepareEdits(html, inventory, 5839.3, 26694.7, 9123.03);
  assert.match(updated.html, /26,695 pounds/);
  assert.match(updated.html, /Goal:<br>5,839\/20,000/);
  assert.match(updated.html, /data-count="29.20"/);
  assert.match(updated.html, /\$9,123 raised/);
  assert.match(updated.inventory, /26,695 pounds/);
  assert.match(updated.inventory, /Goal:5,839\/20,000/);
  assert.equal(prepareEdits(updated.html, updated.inventory,
    5839.3, 26694.7, 9123.03).html, updated.html);
});
test('stops on unexpected or duplicate fields', () => {
  assert.throws(() => prepareEdits(html + html, inventory, 5839.3,
    26694.7, 9123.03));
  assert.throws(() => prepareEdits(html.replace('Goal:<br>', 'BAD'),
    inventory, 5839.3, 26694.7, 9123.03));
  assert.throws(() => prepareEdits(html, inventory, 5839.3, 26694.7, NaN));
  assert.throws(() => prepareEdits(html.replace('$9,123 raised', ''),
    inventory, 5839.3, 26694.7, 9123.03));
});
test('a higher verified fundraising total updates both labels and both bars', () => {
  const result = prepareEdits(html, inventory, 5839.3, 26694.7, 17448.03);
  assert.equal(result.fundraisingDiverged, false);
  assert.equal((result.html.match(/\$17,448 raised/g) || []).length, 2);
  assert.equal((result.html.match(/data-value="69\.79"/g) || []).length, 2);
  assert.equal((prepareEdits(html, inventory, 5839.3, 26694.7, 30000).html.match(/data-value="100\.00"/g) || []).length, 2);
});
test('an unreconciled or lower fundraising total is held without blocking collection', () => {
  for (const result of [prepareEdits(html, inventory, 5839.3, 26694.7, 17448.03, false),
    prepareEdits(html, inventory, 5839.3, 26694.7, 5000)]) {
    assert.equal(result.fundraisingDiverged, true);
    assert.equal(result.fundraisingLabel, '9,123');
    assert.equal((result.html.match(/\$9,123 raised/g) || []).length, 2);
    assert.equal((result.html.match(/data-value="36\.49"/g) || []).length, 2);
    assert.match(result.html, /26,695 pounds/);
  }
});
test('fundraising must equal the sum of every listed amount', () => {
  assert.equal(fundraisingReconciles(1178.03, [[1000], [178.03], [], [1178.03]]), true);
  assert.equal(fundraisingReconciles(1178.03, [[1000], [178.03], [50], [1178.03]]), false);
  assert.equal(fundraisingReconciles(1178.03, [[1000], [178.03], [1178.03], [50]]), false);
  assert.equal(fundraisingReconciles(1178.03, [[1000], ['178.03'], [1178.03]]), false);
  assert.equal(fundraisingReconciles(1178.03, []), false);
});
test('validates independent sum, historical baseline, and source layout', () => {
  const summary = [[],[],['FY27 Total', 5839.3],[],['Overall',26694.7]];
  const rows = [[,,,,,,,2000],[,,,,,,,3839.3],
    [,,,,,,'-------------------------']];
  assert.equal(verifyInventory(summary, rows).fy27, 5839.3);
  assert.throws(() => verifyInventory(summary,
    [[,,,,,,,2000],[,,,,,,'-------------------------']]));
  assert.throws(() => verifyInventory(summary,
    [[,,,,,,,2000],[,,,,,,,3839.3]]));
  assert.throws(() => verifyInventory([[],[],['FY27 Total', 5839.3],
    [],['Overall',26694.8]], rows));
});
test('reconciliation permits floating-point accumulation but rejects rounding-boundary discrepancies', () => {
  const summary = fy => [[], [], ['FY27 Total', fy], [], ['Overall', fy + 20855.4]];
  const rows = value => [[,,,,,,,value], [,,,,,,'----']];
  assert.throws(() => verifyInventory(summary(5839.495), rows(5839.505)), /Independent/);
  assert.throws(() => verifyInventory(summary(5839.3), rows(5839.3001)), /Independent/);
  assert.throws(() => verifyInventory(summary(5838.99999999999), rows(5839.00000000001)), /Independent/);
  assert.throws(() => verifyInventory(summary(5839.49999999999), rows(5839.50000000001)), /Independent/);
  assert.equal(verifyInventory(summary(5943.2), rows(5943.200000000001)).fy27, 5943.2);
  const badLifetime = summary(5839.3); badLifetime[4][1] += .001;
  assert.throws(() => verifyInventory(badLifetime, rows(5839.3)), /Historical/);
});
test('a changed write followed by an identical run is a no-change operation; denied auth writes nothing',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'sth-sync-test-'));
  const htmlPath=join(dir,'index.html'),invPath=join(dir,'inventory.json');
  writeFileSync(htmlPath,html);writeFileSync(invPath,inventory);
  const weights=[['',5839.3],['----'],['FY27 Total',5839.3],[],['Overall',26694.7]];
  const formulas=[...weights];formulas[2]=['FY27 Total','=SUM(H6:H7)'];formulas[4]=['Overall','=SUM(H9, 20855.4)'];
  const fetchImpl=async address=>{
    const url=new URL(address),range=decodeURIComponent(url.pathname.split('/values/')[1]);
    const values=range==='FY27!A1:B5'?[[],[],['FY27 Total',5839.3],[],['Overall',26694.7]]:
      range==='FY27!A1:B1'?[['Total for Website',9123.03]]:range==='FY27!D3:D1000'?[[9000],[123.03],[],[9123.03]]:url.searchParams.get('valueRenderOption')==='FORMULA'?formulas:weights;
    return {ok:true,json:async()=>({values})};
  };
  try {
    const options={token:'local-test-only',fetchImpl,htmlPath,invPath,dryRun:false};
    assert.equal((await synchronize(options)).changed,true);
    const before=[readFileSync(htmlPath),readFileSync(invPath)];
    assert.equal((await synchronize(options)).changed,false);
    assert.deepEqual([readFileSync(htmlPath),readFileSync(invPath)],before);
    const noAmounts=async address=>decodeURIComponent(address).includes('D3:D1000')?{ok:false,status:500}:fetchImpl(address);
    const heldRun=await synchronize({...options,fetchImpl:noAmounts});
    assert.equal(heldRun.fundraisingDiverged,true);assert.equal(heldRun.publishedFY27,'5,839');
    await assert.rejects(synchronize({...options,fetchImpl:async()=>({ok:false,status:403})}));
    assert.deepEqual([readFileSync(htmlPath),readFileSync(invPath)],before);
  }finally{assert.ok(dir.startsWith(join(tmpdir(),'sth-sync-test-')));rmSync(dir,{recursive:true,force:true});}
});

test('Our Story total follows the lifetime figure and never blocks the homepage', async () => {
  const { prepareStoryEdit } = await import('./sync-homepage-from-sheets.mjs');
  const story = '<p>Since December 2023, we have recovered and redistributed <strong data-start="1">28,795 pounds</strong> of clothing</p>';
  const inv = JSON.stringify({ bodyText: 'Since December 2023, we have recovered and redistributed 28,795 pounds of clothing' });
  const updated = prepareStoryEdit(story, inv, 29001.4);
  assert.equal(updated.skipped, false);
  assert.match(updated.html, /<strong data-start="1">29,001 pounds<\/strong>/);
  assert.match(updated.inventory, /redistributed 29,001 pounds of clothing/);
  assert.equal(prepareStoryEdit(updated.html, updated.inventory, 29001.4).html, updated.html);
  for (const [s, i] of [[story + story, inv], [story, '{}'], [undefined, inv], [story.replace('Since', 'As of'), inv]]) {
    const skipped = prepareStoryEdit(s, i, 29001.4);
    assert.equal(skipped.skipped, true); assert.equal(skipped.html, s); assert.equal(skipped.inventory, i);
  }
  assert.throws(() => prepareStoryEdit(story, inv, NaN));
});
test('the real Our Story page and baseline each contain the total exactly once', async () => {
  const { prepareStoryEdit } = await import('./sync-homepage-from-sheets.mjs');
  const story = readFileSync('public/our-story/index.html', 'utf8'), inv = readFileSync('migration/inventory.json', 'utf8');
  const result = prepareStoryEdit(story, inv, 99999);
  assert.equal(result.skipped, false);
  assert.equal(result.html.length - story.length, '99,999'.length - (story.match(/redistributed <strong[^>]*>([\d,]+) pounds/)[1]).length);
});
test('a nightly run writes the Our Story total when that page is present', async () => {
  const { mkdirSync } = await import('node:fs');
  const dir = mkdtempSync(join(tmpdir(), 'sth-sync-test-'));
  const htmlPath = join(dir, 'index.html'), invPath = join(dir, 'inventory.json'), storyPath = join(dir, 'our-story', 'index.html');
  mkdirSync(join(dir, 'our-story'));
  writeFileSync(htmlPath, html);
  const withStory = JSON.parse(inventory);
  withStory.pages.push({ bodyText: 'Since December 2023, we have recovered and redistributed 1 pounds of clothing' });
  writeFileSync(invPath, JSON.stringify(withStory));
  writeFileSync(storyPath, 'Since December 2023, we have recovered and redistributed <strong>1 pounds</strong>');
  const weights = [['', 5839.3], ['----'], ['FY27 Total', 5839.3], [], ['Overall', 26694.7]];
  const formulas = [...weights]; formulas[2] = ['FY27 Total', '=SUM(H6:H7)']; formulas[4] = ['Overall', '=SUM(H9, 20855.4)'];
  const fetchImpl = async address => {
    const url = new URL(address), range = decodeURIComponent(url.pathname.split('/values/')[1]);
    const values = range === 'FY27!A1:B5' ? [[], [], ['FY27 Total', 5839.3], [], ['Overall', 26694.7]] :
      range === 'FY27!A1:B1' ? [['Total for Website', 9123.03]] : range === 'FY27!D3:D1000' ? [[9000], [123.03], [], [9123.03]] :
      url.searchParams.get('valueRenderOption') === 'FORMULA' ? formulas : weights;
    return { ok: true, json: async () => ({ values }) };
  };
  try {
    const result = await synchronize({ token: 'local-test-only', fetchImpl, htmlPath, invPath, dryRun: false });
    assert.equal(result.storySkipped, false);
    assert.match(readFileSync(storyPath, 'utf8'), /<strong>26,695 pounds<\/strong>/);
    assert.match(readFileSync(invPath, 'utf8'), /redistributed 26,695 pounds of clothing/);
  } finally { assert.ok(dir.startsWith(join(tmpdir(), 'sth-sync-test-'))); rmSync(dir, { recursive: true, force: true }); }
});
