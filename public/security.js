/* Defensive parsing for untrusted browser storage and order fields. No network access. */
(() => {
 'use strict';
 const MAX_LINES=20, MAX_STORAGE=65536, MAX_AGE=7*24*60*60*1000;
 const cleanText=(value,max)=>typeof value==='string'?value.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g,' ').replace(/\s+/gu,' ').trim().slice(0,max):'';
 function validLine(line,catalog){
  if(!line||typeof line!=='object'||!Number.isSafeInteger(line.qty)||line.qty<1||line.qty>99||typeof line.note!=='string'||line.note.length>200||!Array.isArray(line.choices))return false;
  const product=catalog.find(p=>p.id===line.id);
  if(!product||line.choices.length!==(product.options||[]).length)return false;
  return (product.options||[]).every((option,i)=>Number.isSafeInteger(line.choices[i])&&line.choices[i]>=0&&line.choices[i]<option.values.length);
 }
 function normalizeCart(items,catalog){
  if(!Array.isArray(items))return [];
  const result=[];
  for(const line of items.slice(0,MAX_LINES)){
   if(!validLine(line,catalog))continue;
   const safe={id:line.id,qty:line.qty,choices:[...line.choices],note:cleanText(line.note,200)};
   const previous=result.find(l=>l.id===safe.id&&l.note===safe.note&&l.choices.join(',')===safe.choices.join(','));
   if(previous)previous.qty=Math.min(99,previous.qty+safe.qty);else result.push(safe);
  }
  return result;
 }
 function restoreCart(raw,catalog,now=Date.now()){
  if(typeof raw!=='string'||raw.length>MAX_STORAGE)return [];
  try{
   const saved=JSON.parse(raw);
   // Migrate the original array format without accepting stored prices or unknown keys.
   if(Array.isArray(saved))return normalizeCart(saved,catalog);
   if(!saved||saved.version!==2||!Number.isSafeInteger(saved.savedAt)||saved.savedAt>now+60000||now-saved.savedAt>MAX_AGE)return [];
   return normalizeCart(saved.items,catalog);
  }catch{return [];}
 }
 function freeze(value){if(value&&typeof value==='object'&&!Object.isFrozen(value)){Object.values(value).forEach(freeze);Object.freeze(value);}return value;}
 freeze(window.CATALOG);freeze(window.STORE);
 Object.defineProperty(window,'OrderSecurity',{value:Object.freeze({MAX_LINES,MAX_STORAGE,MAX_AGE,cleanText,validLine,normalizeCart,restoreCart}),writable:false,configurable:false});
})();
