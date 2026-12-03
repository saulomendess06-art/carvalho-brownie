import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import worker from '../dist/server/index.js';
const fetch=(route='/',options={})=>worker.fetch(new Request('https://site.example'+route,options));
const policies=JSON.parse(readFileSync(new URL('../build/security-headers.json',import.meta.url),'utf8'));
for(const route of ['/','/app.js','/security.js','/style.css','/assets/loja.jpg','/.git/config','/.openai/hosting.json','/_headers','/README.md','/scripts/build-secure-site.mjs','/admin.html','/%2e%2e/.git/config']){
 const response=await fetch(route);
 assert.equal(response.status,route.startsWith('/assets/')||['/','/app.js','/security.js','/style.css'].includes(route)?200:404,route);
 for(const [name,value] of Object.entries(policies))assert.equal(response.headers.get(name),value,route+': '+name);
}
for(const method of ['POST','PUT','PATCH','DELETE','OPTIONS']){const r=await fetch('/catalog.js',{method});assert.equal(r.status,405);assert.equal(r.headers.get('Allow'),'GET, HEAD');}
const response=await fetch('/app.js');
const bytes=Buffer.from(await response.arrayBuffer());
assert.deepEqual(bytes,readFileSync(new URL('../public/app.js',import.meta.url)));
assert.match(response.headers.get('Content-Type'),/^text\/javascript/);
const head=await fetch('/app.js',{method:'HEAD'});assert.equal(await head.text(),'');assert.equal(Number(head.headers.get('Content-Length')),bytes.length);
assert.equal((await fetch('/app.js',{headers:{'If-None-Match':response.headers.get('ETag')}})).status,304);
console.log('PASS: enforced HTTP headers, read-only methods, exact asset bytes, HEAD/cache behavior, private-source/admin paths return 404.');
