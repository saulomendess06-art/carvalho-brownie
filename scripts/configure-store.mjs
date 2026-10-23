import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
export function validateStoreConfig(value){
 if(!value||typeof value.whatsapp!=='string'||!/^55[1-9]\d{10}$/.test(value.whatsapp)||typeof value.testMode!=='boolean')throw new Error('Configure whatsapp com 55 + DDD + celular (somente dígitos), e testMode como true ou false.');
 return {whatsapp:value.whatsapp,test:value.testMode};
}
export function applyStoreConfig(html,value){
 const config=validateStoreConfig(value),phone=config.whatsapp.slice(2),display=`(${phone.slice(0,2)}) ${phone.slice(2,7)}-${phone.slice(7)}`;
 const disclaimer=config.test?`Ambiente de teste: o WhatsApp de finalização é ${display}. Produtos e valores foram transcritos de fotos do cardápio no Google Maps e precisam ser validados pela loja.`:'Consulte a disponibilidade, os valores finais e as condições de entrega com a loja antes de confirmar seu pedido.';
 return html.replace(/<div class="test-banner"[^>]*>/,`<div class="test-banner"${config.test?'':' hidden'}>`)
  .replace(/<p class="test-disclosure">[^<]*<\/p>/,`<p class="test-disclosure">${disclaimer}</p>`)
  .replace(/<p class="test-checkout">[^<]*<\/p>/,`<p class="test-checkout">${config.test?'TESTE · Destino: ':'WhatsApp: '}${display}</p>`)
  .replace(/Carvalho Brownie · (Modelo de apresentação|Cardápio digital)/g,`Carvalho Brownie · ${config.test?'Modelo de apresentação':'Cardápio digital'}`);
}
export function configureStore(){
 const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
 const value=JSON.parse(readFileSync(path.join(root,'store.config.json'),'utf8'));
 const config=validateStoreConfig(value);
 writeFileSync(path.join(root,'public/store.js'),`// Generated from store.config.json. Edit the source configuration and rebuild.\nObject.defineProperty(window,'STORE',{value:Object.freeze(${JSON.stringify(config)}),writable:false,configurable:false});\n`);
 const htmlPath=path.join(root,'public/index.html');
 writeFileSync(htmlPath,applyStoreConfig(readFileSync(htmlPath,'utf8'),value));
}
