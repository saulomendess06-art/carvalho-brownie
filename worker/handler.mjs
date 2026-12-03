// Worker ESM. Public site is read-only (GET/HEAD). The only write surface is /api/admin/*,
// which requires a signed session cookie and stores products in Cloudflare D1 (binding DB).
export function createHandler(assets,securityHeaders,seed=[]){
 const CATS=['doces','salgados','refeicoes','bebidas'],ARTS=['brownie','sweet','savory','meal','drink'];
 const ADMIN_CSP="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
 const COOKIE='__Host-admin',SESSION_SECONDS=8*60*60,MAX_FAILS=5,LOCK_SECONDS=15*60;
 const enc=new TextEncoder();
 const clean=(v,max)=>typeof v==='string'?v.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g,' ').replace(/\s+/gu,' ').trim().slice(0,max):'';
 const cents=v=>Number.isSafeInteger(v)&&v>=0&&v<=1000000;
 const b64u=buf=>btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 async function hmac(secret,msg){const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);return new Uint8Array(await crypto.subtle.sign('HMAC',key,enc.encode(msg)));}
 function same(a,b){if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a[i]^b[i];return d===0;}
 async function credentialsMatch(env,user,password){
  const e=await same(await hmac(env.SESSION_SECRET,'e:'+clean(user,100).toLowerCase()),await hmac(env.SESSION_SECRET,'e:'+String(env.ADMIN_USER).trim().toLowerCase()));
  const p=await same(await hmac(env.SESSION_SECRET,'p:'+String(password).slice(0,200)),await hmac(env.SESSION_SECRET,'p:'+env.ADMIN_PASSWORD));
  return e&&p;
 }
 async function makeSession(env){const exp=Math.floor(Date.now()/1000)+SESSION_SECONDS;return 'v1.'+exp+'.'+b64u(await hmac(env.SESSION_SECRET,'s:'+exp));}
 async function hasSession(request,env){
  const raw=(request.headers.get('Cookie')||'').split(/;\s*/).find(c=>c.startsWith(COOKIE+'='));if(!raw)return false;
  const [v,exp,sig]=raw.slice(COOKIE.length+1).split('.');if(v!=='v1'||!/^\d{1,12}$/.test(exp||'')||Number(exp)<Date.now()/1000||!sig)return false;
  return same(enc.encode(sig),enc.encode(b64u(await hmac(env.SESSION_SECRET,'s:'+exp))));
 }
 const cookie=(value,age)=>`${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
 function slug(name){return name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)||'produto';}
 function validate(input,id){
  if(!input||typeof input!=='object'||Array.isArray(input))return {error:'Dados inválidos.'};
  const name=clean(input.name,80),desc=clean(input.desc,300),short=clean(input.short,80),tag=clean(input.tag,30);
  if(!name)return {error:'Informe o nome do produto.'};if(!desc)return {error:'Informe a descrição.'};
  if(!CATS.includes(input.cat))return {error:'Categoria inválida.'};if(!ARTS.includes(input.art))return {error:'Ilustração inválida.'};
  if(!cents(input.price))return {error:'Preço inválido.'};
  const p={id,name,cat:input.cat,desc,price:input.price};
  if(tag)p.tag=tag;if(input.featured===true)p.featured=true;p.art=input.art;if(short)p.short=short;
  if(input.options!==undefined){
   if(!Array.isArray(input.options)||input.options.length>4)return {error:'No máximo 4 grupos de opções.'};
   const options=[];
   for(const o of input.options){
    const label=clean(o&&o.label,40);if(!label||!Array.isArray(o.values)||o.values.length<1||o.values.length>40)return {error:'Cada grupo precisa de nome e de 1 a 40 valores.'};
    const values=[];
    for(const v of o.values){
     if(typeof v==='string'){const s=clean(v,60);if(!s)return {error:'Valor de opção vazio.'};values.push(s);}
     else if(Array.isArray(v)&&v.length===2){const s=clean(v[0],60);if(!s||!cents(v[1]))return {error:'Valor de opção inválido.'};values.push([s,v[1]]);}
     else return {error:'Valor de opção inválido.'};
    }
    options.push({label,values});
   }
   if(options.length)p.options=options;
  }
  return {product:p};
 }
 let ready;
 function schema(db){return ready||(ready=db.batch([
  db.prepare('CREATE TABLE IF NOT EXISTS products(id TEXT PRIMARY KEY, position INTEGER NOT NULL, data TEXT NOT NULL)'),
  db.prepare('CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY, value TEXT NOT NULL)'),
  db.prepare('CREATE TABLE IF NOT EXISTS attempts(key TEXT PRIMARY KEY, count INTEGER NOT NULL, until INTEGER NOT NULL)')
 ]).catch(e=>{ready=undefined;throw e;}));}
 async function seeded(db){await schema(db);return !!(await db.prepare("SELECT 1 AS x FROM meta WHERE key='seeded'").first());}
 async function ensureSeed(db){
  if(await seeded(db))return;
  await db.batch([...seed.map((p,i)=>db.prepare('INSERT OR IGNORE INTO products(id,position,data) VALUES(?,?,?)').bind(p.id,i+1,JSON.stringify(p))),db.prepare("INSERT OR IGNORE INTO meta(key,value) VALUES('seeded','1')")]);
 }
 async function list(db){const r=await db.prepare('SELECT data FROM products ORDER BY position, id').all();return r.results.map(x=>JSON.parse(x.data));}
 function respond(request,headers,body,status=200){return new Response(request.method==='HEAD'?null:body,{status,headers});}
 function json(data,status=200,extra){const h=new Headers(securityHeaders);h.set('Content-Type','application/json; charset=utf-8');h.set('Cache-Control','no-store');if(extra)for(const[k,v]of extra)h.append(k,v);return new Response(JSON.stringify(data),{status,headers:h});}
 async function admin(request,env,url){
  if(!env.DB||!env.ADMIN_USER||!env.ADMIN_PASSWORD||!env.SESSION_SECRET||String(env.SESSION_SECRET).length<32)return json({error:'Administração não configurada.'},503);
  const route=url.pathname.slice('/api/admin'.length)||'/';
  if(request.method!=='GET'){
   if(request.headers.get('X-Requested-With')!=='admin'||!/^application\/json/i.test(request.headers.get('Content-Type')||(request.method==='DELETE'?'application/json':'')))return json({error:'Requisição inválida.'},400);
   const origin=request.headers.get('Origin');if(origin&&origin!==url.origin)return json({error:'Origem não permitida.'},403);
  }
  const db=env.DB;await schema(db);
  if(route==='/login'&&request.method==='POST'){
   const ip=request.headers.get('CF-Connecting-IP')||'unknown',now=Math.floor(Date.now()/1000);
   const row=await db.prepare('SELECT count,until FROM attempts WHERE key=?').bind(ip).first();
   if(row&&row.count>=MAX_FAILS&&row.until>now)return json({error:'Muitas tentativas. Aguarde 15 minutos.'},429);
   let body;try{body=await request.json();}catch{return json({error:'Dados inválidos.'},400);}
   if(!body||typeof body.user!=='string'||typeof body.password!=='string'||!(await credentialsMatch(env,body.user,body.password))){
    const count=row&&row.until>now?row.count+1:1;
    await db.prepare('INSERT INTO attempts(key,count,until) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET count=excluded.count, until=excluded.until').bind(ip,count,now+LOCK_SECONDS).run();
    return json({error:'Usuário ou senha incorretos.'},401);
   }
   await db.prepare('DELETE FROM attempts WHERE key=?').bind(ip).run();
   return json({ok:true},200,[['Set-Cookie',cookie(await makeSession(env),SESSION_SECONDS)]]);
  }
  if(route==='/logout'&&request.method==='POST')return json({ok:true},200,[['Set-Cookie',cookie('',0)]]);
  if(!(await hasSession(request,env)))return json({error:'Faça login.'},401);
  if(route==='/session'&&request.method==='GET')return json({ok:true});
  if(route==='/products'&&request.method==='GET'){await ensureSeed(db);return json({products:await list(db)});}
  if(route==='/products'&&request.method==='POST'){
   let body;try{body=await request.json();}catch{return json({error:'Dados inválidos.'},400);}
   await ensureSeed(db);
   const name=clean(body&&body.name,80),base=slug(name);let id=base;
   for(let n=2;await db.prepare('SELECT 1 AS x FROM products WHERE id=?').bind(id).first();n++)id=base.slice(0,36)+'-'+n;
   const v=validate(body,id);if(v.error)return json({error:v.error},400);
   if((await db.prepare('SELECT COUNT(*) AS n FROM products').first()).n>=200)return json({error:'Limite de 200 produtos.'},400);
   await db.prepare('INSERT INTO products(id,position,data) VALUES(?,(SELECT COALESCE(MAX(position),0)+1 FROM products),?)').bind(id,JSON.stringify(v.product)).run();
   return json({product:v.product},201);
  }
  const m=route.match(/^\/products\/([a-z0-9-]{1,40})$/);
  if(m){
   const id=m[1];await ensureSeed(db);
   if(!(await db.prepare('SELECT 1 AS x FROM products WHERE id=?').bind(id).first()))return json({error:'Produto não encontrado.'},404);
   if(request.method==='PUT'){
    let body;try{body=await request.json();}catch{return json({error:'Dados inválidos.'},400);}
    const v=validate(body,id);if(v.error)return json({error:v.error},400);
    await db.prepare('UPDATE products SET data=? WHERE id=?').bind(JSON.stringify(v.product),id).run();return json({product:v.product});
   }
   if(request.method==='DELETE'){await db.prepare('DELETE FROM products WHERE id=?').bind(id).run();return json({ok:true});}
  }
  return json({error:'Não encontrado.'},404);
 }
 return {
  async fetch(request,env){
   const url=new URL(request.url),pathname=url.pathname;
   if(env&&pathname.startsWith('/api/admin/')){try{return await admin(request,env,url);}catch{return json({error:'Erro interno.'},500);}}
   const headers=new Headers(securityHeaders);
   headers.set('Content-Type','text/plain; charset=utf-8');
   if(!['GET','HEAD'].includes(request.method)){
    headers.set('Allow','GET, HEAD');return new Response('Método não permitido.',{status:405,headers});
   }
   if(pathname==='/catalog.js'&&env&&env.DB){
    try{
     if(await seeded(env.DB)){
      headers.set('Content-Type','text/javascript; charset=utf-8');
      return respond(request,headers,'window.CATALOG = '+JSON.stringify(await list(env.DB)).replace(/</g,'\\u003c')+';\n');
     }
    }catch{/* fall back to the packaged catalogue */}
   }
   const asset=assets.get(pathname==='/'?'/index.html':pathname==='/admin'?'/admin.html':pathname);
   if(!asset||pathname==='/admin.html')return new Response(request.method==='HEAD'?null:'Não encontrado.',{status:404,headers});
   headers.set('Content-Type',asset.type);headers.set('ETag',asset.etag);
   if(pathname==='/admin')headers.set('Content-Security-Policy',ADMIN_CSP);
   if(request.headers.get('If-None-Match')===asset.etag)return new Response(null,{status:304,headers});
   headers.set('Content-Length',String(asset.length));
   const body=request.method==='HEAD'?null:Uint8Array.from(atob(asset.body),c=>c.charCodeAt(0));
   return new Response(body,{status:200,headers});
  }
 };
}
