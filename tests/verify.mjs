import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// Exercise the actual pricing and order-formatting functions without contacting WhatsApp.
const source=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');
const catalog=fs.readFileSync(new URL('../public/catalog.js',import.meta.url),'utf8');
const fields={};
const context=vm.createContext({window:{},localStorage:{setItem(){}},fields});
vm.runInContext(fs.readFileSync(new URL('../public/store.js',import.meta.url),'utf8'),context);
vm.runInContext(catalog,context);
vm.runInContext(fs.readFileSync(new URL('../public/security.js',import.meta.url),'utf8'),context);
vm.runInContext(`const CATALOG=window.CATALOG;const STORE=window.STORE;
let cart=[]; const $=s=>fields[s];const sec=window.OrderSecurity,clean=sec.cleanText;
${source.slice(source.indexOf(' const money ='),source.indexOf(' const normalize ='))}
${source.slice(source.indexOf(' const getProduct ='),source.indexOf(' const artPaths='))}
${source.slice(source.indexOf(' function orderText(){'),source.indexOf(" $('#checkout-form').addEventListener('submit'"))}
`,context);
const run=code=>vm.runInContext(code,context);
assert.equal(run('STORE.whatsapp'),JSON.parse(fs.readFileSync(new URL('../store.config.json',import.meta.url),'utf8')).whatsapp);
assert.equal(run("getPrice(CATALOG.find(p=>p.id==='shake'),[2])"),1600);
assert.equal(run("getPrice(CATALOG.find(p=>p.id==='suco'),[4,2])"),1800);
assert.equal(run("getPrice(CATALOG.find(p=>p.id==='lasanha'),[3])"),4000);
assert.equal(run("getPrice(CATALOG.find(p=>p.id==='refri'),[4])"),600);
run("cart=[{id:'brownie-love',qty:2,choices:[],note:'Sem calda, se possível'},{id:'shake',qty:1,choices:[2],note:''}]");
assert.equal(run('subtotal()'),6000);
Object.assign(fields,{
 '#customer-name':{value:'Cliente de teste'},'input[name="mode"]:checked':{value:'retirada'},
 '#payment':{value:'Pix'},'#change':{value:'100'},'#order-note':{value:'Pedido de teste'},
 '#street':{value:'Rua de teste, 123'},'#neighborhood':{value:'Bairro de teste'},
 '#city':{value:'Carnaíba'},'#reference':{value:'Endereço fictício'}
});
let pickup=run('orderText()');
assert.match(pickup,/RETIRADA NA LOJA/);assert.match(pickup,/2x Brownie Love/);
assert.match(pickup,/Ninho com Nutella/);assert.match(pickup,/60,00/);
assert.ok(!pickup.includes('Endereço:'));assert.ok(!pickup.includes('Troco para:'));
fields['input[name="mode"]:checked'].value='entrega';fields['#payment'].value='Dinheiro';
let delivery=run('orderText()');
assert.match(delivery,/Recebimento: ENTREGA/);assert.match(delivery,/Rua de teste, 123/);
assert.match(delivery,/Taxa e prazo de entrega: a confirmar/);assert.match(delivery,/Troco para: R\$.*100,00/);
const url=new URL(run('`https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(orderText())}`'));
assert.equal(url.pathname,'/'+run('STORE.whatsapp'));assert.equal(url.searchParams.get('text'),delivery);
assert.equal(run('escape("<img onerror=alert(1)>")'),'&lt;img onerror=alert(1)&gt;');
assert.equal(run('new Set(CATALOG.map(p=>p.id)).size===CATALOG.length'),true);
for(const name of ['loja','vitrine-carvalho','ambiente','doces-carvalho'])assert.ok(fs.statSync(new URL(`../public/assets/${name}.jpg`,import.meta.url)).size>1000);
console.log('PASS: destination, variants, cents/subtotal, pickup, delivery, notes, payment/change, encoding and escaping.');
