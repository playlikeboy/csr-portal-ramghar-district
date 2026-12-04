// Post-build patch for the OpenNext Cloudflare bundle.
// Next 16.5 reads functions-config-manifest.json with a dynamic require(), which Workers cannot do and which
// @opennextjs/cloudflare 1.20 does not rewrite. This app has no middleware/proxy file, so the lookup is always
// empty; short-circuit it. Remove this script once the adapter handles the manifest itself.
import {readFileSync, writeFileSync, existsSync} from 'node:fs';

if (existsSync('src/middleware.ts') || existsSync('src/proxy.ts') || existsSync('middleware.ts') || existsSync('proxy.ts')) {
  console.error('patch-open-next: a middleware/proxy file exists; this patch would disable it. Aborting.');
  process.exit(1);
}
const file = '.open-next/server-functions/default/handler.mjs';
const src = readFileSync(file, 'utf8');
const needle = 'getMiddlewareConfig(){';
const count = src.split(needle).length - 1;
if (count !== 1) {
  console.error(`patch-open-next: expected exactly 1 "${needle}" in ${file}, found ${count}. Aborting.`);
  process.exit(1);
}
writeFileSync(file, src.replace(needle, `${needle}return;`));
console.log('patch-open-next: getMiddlewareConfig short-circuited.');
