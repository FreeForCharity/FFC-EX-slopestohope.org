import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';

// Shared header styles are cached by browsers. The link carries a fingerprint of
// the file, so any style change gives it a new address and returning visitors
// never see a new page with old styles. Validation enforces the match.
export const SHARED_CSS='/assets/static-compat.css';
export function sharedCssHref(root='public'){
  const css=readFileSync(resolve(root,'.'+SHARED_CSS),'utf8').replaceAll('\r\n','\n');
  return SHARED_CSS+'?v='+createHash('sha256').update(css).digest('hex').slice(0,10);
}

if(process.argv[1]?.endsWith('asset-version.mjs'))console.log(sharedCssHref());
