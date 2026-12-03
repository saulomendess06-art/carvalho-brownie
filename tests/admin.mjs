import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import worker from '../dist/server/index.js';

// Minimal D1 emulation on top of node:sqlite.
function fakeD1(){
 const sqlite=new DatabaseSync(':memory:');
 const stmt=(sql,args=[])=>({
  bind:(...a)=>stmt(sql,a),
  first:async()=>sqlite.prepare(sql).get(...args)??null,
  all:async()=>({results:sqlite.prepare(sql).all(...args)}),
  run:async()=>{sqlite.prepare(sql).run(...args);return {success:true};},
  _run:()=>sqlite.prepare(sql).run(...args)
 });
 return {prepare:sql=>stmt(sql),batch:async list=>{for(const s of list)s._run();return [];}};
}
const env={DB:fakeD1(),ADMIN_USER:'carvalho',ADMIN_PASSWORD:'senha-de-teste-123',SESSION_SECRET:'x'.repeat(48)};
const call=(route,{method='GET',body,cookie,headers={}}={})=>worker.fetch(new Request('https://site.example'+route,{method,body:body===undefined?undefined:JSON.stringify(body),headers:{...(body!==undefined||method!=='GET'?{'Content-Type':'application/json','X-Requested-With':'admin'}:{}),...(cookie?{Cookie:cookie}:{}),...headers}}),env);
const catalogText=async()=>{const r=await call('/catalog.js');return {r,text:await r.text()};};

// Public catalogue falls back to the packaged file until the first admin write.
let {r,text}=await catalogText();assert.equal(r.status,200);assert.match(text,/brownie-love/);
// Admin page is served with its own CSP; the raw .html path stays hidden.
const page=await call('/admin');assert.equal(page.status,200);assert.match(page.headers.get('Content-Security-Policy'),/connect-src 'self'/);
assert.equal((await call('/admin.html')).status,404);
// Unauthenticated access and CSRF guards.
assert.equal((await call('/api/admin/products')).status,401);
assert.equal((await call('/api/admin/products',{method:'POST',body:{}})).status,401);
assert.equal((await worker.fetch(new Request('https://site.example/api/admin/login',{method:'POST',body:'{}'}),env)).status,400);
assert.equal((await call('/api/admin/login',{method:'POST',body:{user:'carvalho',password:'x'},headers:{Origin:'https://evil.example'}})).status,403);
// Wrong password, then lockout after 5 failures (even with the right password).
for(let i=0;i<5;i++)assert.equal((await call('/api/admin/login',{method:'POST',body:{user:'carvalho',password:'errada'}})).status,401);
assert.equal((await call('/api/admin/login',{method:'POST',body:{user:'carvalho',password:'senha-de-teste-123'}})).status,429);
env.DB.prepare('DELETE FROM attempts').run();
// Login.
const login=await call('/api/admin/login',{method:'POST',body:{user:' Carvalho ',password:'senha-de-teste-123'}});
assert.equal(login.status,200);
const setCookie=login.headers.get('Set-Cookie');assert.match(setCookie,/^__Host-admin=v1\./);assert.match(setCookie,/HttpOnly; Secure; SameSite=Strict/);
const cookie=setCookie.split(';')[0];
assert.equal((await call('/api/admin/products',{cookie:cookie.slice(0,-3)+'abc'})).status,401);
// List seeds the 21 original products.
const listed=await (await call('/api/admin/products',{cookie})).json();assert.equal(listed.products.length,21);
// Create, validate, update, delete.
const novo={name:'Brownie de Pistache',cat:'doces',price:2400,desc:'Brownie com pistache.',art:'brownie',featured:true,options:[{label:'Tamanho',values:[['Pequeno',2400],['Grande',3200]]}]};
const created=await call('/api/admin/products',{method:'POST',cookie,body:novo});assert.equal(created.status,201);
const product=(await created.json()).product;assert.equal(product.id,'brownie-de-pistache');
assert.equal((await call('/api/admin/products',{method:'POST',cookie,body:novo})).status,201);
assert.equal((await (await call('/api/admin/products',{cookie})).json()).products.at(-1).id,'brownie-de-pistache-2');
for(const bad of [{...novo,price:-1},{...novo,price:12.5},{...novo,cat:'x'},{...novo,name:' '},{...novo,art:'x'},{...novo,options:[{label:'a',values:[]}]},{...novo,options:[{label:'a',values:[['b','1']]}]}])
 assert.equal((await call('/api/admin/products',{method:'POST',cookie,body:bad})).status,400);
const updated=await call('/api/admin/products/brownie-de-pistache',{method:'PUT',cookie,body:{...novo,price:2600}});assert.equal((await updated.json()).product.price,2600);
// Public catalogue now comes from the database and stays safe to embed.
({r,text}=await catalogText());assert.match(r.headers.get('Content-Type'),/^text\/javascript/);
assert.match(text,/^window\.CATALOG = \[/);assert.match(text,/Brownie de Pistache/);
await call('/api/admin/products',{method:'POST',cookie,body:{...novo,name:'</script><b>',desc:'</script>'}});
({text}=await catalogText());assert.ok(!text.includes('</script>'));
assert.equal((await call('/api/admin/products/brownie-de-pistache',{method:'DELETE',cookie})).status,200);
({text}=await catalogText());assert.ok(!text.includes('brownie-de-pistache"'));
assert.equal((await call('/api/admin/products/nao-existe',{method:'DELETE',cookie})).status,404);
// Logout clears the cookie; admin disabled without secrets.
assert.match((await call('/api/admin/logout',{method:'POST',cookie,body:{}})).headers.get('Set-Cookie'),/Max-Age=0/);
assert.equal((await worker.fetch(new Request('https://site.example/api/admin/session'),{DB:env.DB})).status,503);
console.log('PASS: admin auth, lockout, CSRF guards, product CRUD, validation, seeding and safe catalogue output.');
