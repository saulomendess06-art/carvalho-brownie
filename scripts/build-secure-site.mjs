import {readFileSync,writeFileSync,mkdirSync,readdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {configureStore} from './configure-store.mjs';
configureStore();
await import('./security-assets.mjs');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const publicRoot=path.join(root,'public');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const assets=[];
function walk(directory,prefix=''){
 for(const entry of readdirSync(directory,{withFileTypes:true})){
  if(entry.isSymbolicLink())throw new Error('Symlinks are not publishable');
  if(entry.name.startsWith('.')||entry.name.startsWith('_'))continue;
  const relative=prefix+entry.name;
  if(entry.isDirectory()){if(relative!=='assets')throw new Error('Unexpected public directory');walk(path.join(directory,entry.name),relative+'/');continue;}
  const type=types[path.extname(entry.name)];if(!type)throw new Error('Unexpected public asset: '+relative);
  const bytes=readFileSync(path.join(directory,entry.name));
  assets.push(['/'+relative,{type,length:bytes.length,etag:'"'+createHash('sha256').update(bytes).digest('hex')+'"',body:bytes.toString('base64')}]);
 }
}
walk(publicRoot);
const headers=JSON.parse(readFileSync(path.join(root,'build/security-headers.json'),'utf8'));
const handler=readFileSync(path.join(root,'worker/handler.mjs'),'utf8').replace('export function createHandler','function createHandler');
mkdirSync(path.join(root,'dist/server'),{recursive:true});
const sandbox=vm.createContext({window:{}});vm.runInContext(readFileSync(path.join(publicRoot,'catalog.js'),'utf8'),sandbox);
const seed=JSON.parse(JSON.stringify(sandbox.window.CATALOG));
writeFileSync(path.join(root,'dist/server/index.js'),handler+'\nexport default createHandler(new Map('+JSON.stringify(assets)+'),'+JSON.stringify(headers)+','+JSON.stringify(seed)+');\n');
console.log('Built read-only Worker with '+assets.length+' explicitly packaged public assets and enforced response headers.');
