(() => {
 'use strict';
 const $ = s => document.querySelector(s);
 const categories = [['destaques','Destaques'],['todos','Tudo'],['doces','Doces & brownies'],['salgados','Salgados'],['refeicoes','Refeições'],['bebidas','Bebidas']];
 const money = cents => (cents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
 const escape = v => String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const normalize = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const sec=window.OrderSecurity, clean=sec.cleanText;
 let cart = [], category='destaques', currentProduct, productQty=1, toastTimer;
 try { cart=sec.restoreCart(localStorage.getItem('carvalho-cart-v2')||localStorage.getItem('carvalho-cart-v1')||'[]',CATALOG); } catch {}
 let lastCount=cart.reduce((n,l)=>n+l.qty,0);
 const validLine=line=>sec.validLine(line,CATALOG);
 const getProduct = line => CATALOG.find(p=>p.id===line.id);
 function getPrice(p,choices=[]){let price=p.price;(p.options||[]).forEach((o,i)=>{const v=o.values[choices[i]||0];if(Array.isArray(v))price=v[1];});return price;}
 const linePrice = line => getPrice(getProduct(line),line.choices);
 const subtotal = () => cart.reduce((n,l)=>n+linePrice(l)*l.qty,0);
 function variant(line){return (getProduct(line).options||[]).map((o,i)=>{const v=o.values[line.choices[i]];return Array.isArray(v)?v[0]:v;}).join(' · ');}
 function persist(){try{localStorage.setItem('carvalho-cart-v2',JSON.stringify({version:2,savedAt:Date.now(),items:sec.normalizeCart(cart,CATALOG)}));localStorage.removeItem('carvalho-cart-v1');}catch{}}
 const artPaths={brownie:'<ellipse cx="50" cy="74" rx="40" ry="11"/><path d="m20 46 42-13 20 15-42 14Z M20 46v19l20 15 42-14V48 M40 62v18 M20 54l20 15 42-13"/><path d="m27 43 7 4m7-8 7 4m7-8 7 4m1 9 7 3m-31 2 7 4"/>',sweet:'<path d="M24 38h52L66 70H34Z M50 70v14m-15 0h30"/><ellipse cx="50" cy="38" rx="27" ry="7"/><path d="M30 33c-5-15 16-21 21-10 6-17 27-8 20 9 M51 23c-3-11 4-15 11-16"/>',savory:'<ellipse cx="50" cy="74" rx="41" ry="11"/><path d="M21 67c-10-13 10-25 13-39 0 15 22 24 11 39-6 8-19 8-24 0Z M51 65c-9-10 10-20 12-34 0 15 22 22 12 34-6 8-19 8-24 0Z"/>',meal:'<ellipse cx="50" cy="59" rx="41" ry="24"/><ellipse cx="50" cy="59" rx="31" ry="17"/><path d="M31 60c3-18 16 15 20-3s16 15 20-3 M32 24c-8-9 8-10 0-20m18 20c-8-9 8-10 0-20m18 20c-8-9 8-10 0-20"/>',drink:'<path d="M30 27h40L63 83H37Z M29 27c0-16 42-16 42 0 M53 18 62 3h15 M34 52c12-8 21 7 32 0"/><path d="m43 38 4 2m9 1 3-2m-13 24 5 2"/>'};
 // Never interpret catalogue text or user notes as HTML.
 function el(tag,className,text){const element=document.createElement(tag);if(className)element.className=className;if(text!==undefined)element.textContent=text;return element;}
 function art(kind){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 100 95');
  for(const match of (artPaths[kind]||artPaths.brownie).matchAll(/<(ellipse|path)([^>]*?)\/>/g)){
   const shape=document.createElementNS('http://www.w3.org/2000/svg',match[1]);
   for(const attr of match[2].matchAll(/(d|cx|cy|rx|ry)="([^"]*)"/g))shape.setAttribute(attr[1],attr[2]);svg.append(shape);
  }return svg;
 }
 function renderProducts(){
  const q=normalize(clean($('#search').value,100));
  const products=CATALOG.filter(p=>(q?true:category==='todos'||category==='destaques'&&p.featured||p.cat===category)&&(!q||normalize(p.name+' '+p.desc+' '+(p.options||[]).map(o=>o.values.flat().join(' ')).join(' ')).includes(q)));
  $('.categories').replaceChildren(...categories.map(([id,label])=>{const b=el('button','',label);b.type='button';b.dataset.category=id;b.setAttribute('aria-pressed',String(category===id&&!q));return b;}));
  $('#result-count').textContent=`${products.length} opções para a sua pausa`;$('#empty-search').hidden=products.length!==0;
  $('#products').replaceChildren(...products.map(p=>{
   const card=el('article','product-card'),illustration=el('div','product-art '+p.art);illustration.setAttribute('aria-hidden','true');illustration.append(art(p.art));
   if(p.tag)illustration.append(el('span','product-tag',p.tag));illustration.append(el('span','art-caption','CARVALHO BROWNIE'),el('span','art-word',p.cat==='doces'?'doce pausa.':p.cat==='bebidas'?'refresque.':'aproveite.'));
   const content=el('div','product-content'),bottom=el('div','product-bottom'),price=el('div');if(p.options)price.append(el('small','','a partir de'));price.append(el('strong','',money(p.price)));
   const add=el('button','add-button','+');add.type='button';add.dataset.add=p.id;add.setAttribute('aria-label','Adicionar '+p.name);bottom.append(price,add);
   content.append(el('h3','',p.name),el('p','',p.short||p.desc),bottom);card.append(illustration,content);return card;
  }));
 }
 function openDialog(id){const d=document.getElementById(id);d.showModal();document.body.classList.add('modal-open');}
 function closeDialog(id){document.getElementById(id).close();}
 document.querySelectorAll('dialog').forEach(d=>{d.addEventListener('close',()=>{if(!document.querySelector('dialog[open]'))document.body.classList.remove('modal-open');});d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});});
 function selection(){return Array.from($('#product-options').querySelectorAll('select')).map(s=>Number(s.value));}
 function updateProductPrice(){$('#product-price').textContent=money(getPrice(currentProduct,selection())*productQty);$('#product-qty').textContent=productQty;$('#product-minus').disabled=productQty===1;$('#product-plus').disabled=productQty===99;}
 function showProduct(id){
  currentProduct=CATALOG.find(p=>p.id===id);if(!currentProduct)return;productQty=1;
  $('#product-name').textContent=currentProduct.name;$('#product-category').textContent=categories.find(([key])=>key===currentProduct.cat)[1];$('#product-desc').textContent=currentProduct.desc;$('#item-note').value='';
  $('#product-options').replaceChildren(...(currentProduct.options||[]).map((o,i)=>{
   const label=el('label','field',o.label),select=el('select');select.setAttribute('aria-label',o.label);select.dataset.option=String(i);
   o.values.forEach((v,j)=>{const option=el('option','',Array.isArray(v)?v[0]+' · '+money(v[1]):v);option.value=String(j);select.append(option);});label.append(select);return label;
  }));updateProductPrice();openDialog('product-dialog');
 }
 function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2300);}
 function renderCart(){
  const count=cart.reduce((n,l)=>n+l.qty,0);document.querySelectorAll('[data-count]').forEach(e=>e.textContent=count);if(count>lastCount)document.querySelectorAll('[data-count]').forEach(e=>{e.classList.remove('bump');void e.offsetWidth;e.classList.add('bump');});lastCount=count;document.querySelectorAll('[data-total]').forEach(e=>e.textContent=money(subtotal()));$('#mobile-cart').hidden=count===0;$('#cart-empty').hidden=count>0;$('#checkout-form').hidden=count===0;$('#checkout-total').textContent=money(subtotal());
  $('#cart-items').replaceChildren(...cart.map((line,i)=>{
   const p=getProduct(line),row=el('article','cart-line'),description=el('div');description.append(el('h3','',p.name));
   if(variant(line))description.append(el('p','variant',variant(line)));if(line.note)description.append(el('p','line-note','Obs.: '+line.note));
   const qty=el('div','quantity');
   for(const delta of [-1,1]){const b=el('button','',delta===-1?'−':'+');b.type='button';b.dataset.adjust=String(i);b.dataset.delta=String(delta);b.setAttribute('aria-label',(delta===-1?'Diminuir ':'Aumentar ')+p.name);if(delta===1)b.disabled=line.qty>=99;qty.append(b);if(delta===-1)qty.append(el('output','',line.qty));}
   const remove=el('button','remove','Remover');remove.type='button';remove.dataset.remove=String(i);remove.setAttribute('aria-label','Remover '+p.name);row.append(description,el('strong','',money(linePrice(line)*line.qty)),qty,remove);return row;
  }));
 }
 document.addEventListener('click',e=>{
   if(!(e.target instanceof Element))return;
   const close=e.target.closest('[data-close]');if(close)closeDialog(close.dataset.close);
   const open=e.target.closest('[data-open-cart]');if(open){renderCart();openDialog('cart-dialog');}
   const add=e.target.closest('[data-add]');if(add)showProduct(add.dataset.add);
   const cat=e.target.closest('[data-category]');if(cat){category=cat.dataset.category;$('#search').value='';renderProducts();}
   const adjust=e.target.closest('[data-adjust]');if(adjust){const index=Number(adjust.dataset.adjust);if(!Number.isSafeInteger(index)||!cart[index]||!['-1','1'].includes(adjust.dataset.delta))return;cart[index].qty=Math.min(99,cart[index].qty+Number(adjust.dataset.delta));if(cart[index].qty<=0)cart.splice(index,1);persist();renderCart();}
   const remove=e.target.closest('[data-remove]');if(remove){const index=Number(remove.dataset.remove);if(!Number.isSafeInteger(index)||index<0||!cart[index])return;cart.splice(index,1);persist();renderCart();}
 });
 $('#product-form').addEventListener('submit',e=>{e.preventDefault();const line={id:currentProduct.id,choices:selection(),qty:productQty,note:clean($('#item-note').value,200)};if(!validLine(line)){toast('Revise as opções e a quantidade do produto.');return;}const existing=cart.find(l=>l.id===line.id&&l.note===line.note&&JSON.stringify(l.choices)===JSON.stringify(line.choices));if(existing){if(existing.qty+line.qty>99){toast('Limite de 99 unidades por item.');return;}existing.qty+=line.qty;}else{if(cart.length>=sec.MAX_LINES){toast('A sacola aceita até 20 opções diferentes.');return;}cart.push(line);}persist();renderCart();closeDialog('product-dialog');toast('Adicionado à sua sacola ♡');});
 $('#product-plus').addEventListener('click',()=>{productQty=Math.min(99,productQty+1);updateProductPrice();});$('#product-minus').addEventListener('click',()=>{productQty=Math.max(1,productQty-1);updateProductPrice();});$('#product-options').addEventListener('change',updateProductPrice);
 $('#search').addEventListener('input',renderProducts);$('#reset-search').addEventListener('click',()=>{category='todos';$('#search').value='';renderProducts();});$('#credits-button').addEventListener('click',()=>openDialog('credits-dialog'));
 function updateDelivery(){const delivery=$('input[name="mode"]:checked').value==='entrega';$('#delivery-fields').hidden=!delivery;$('#delivery-summary').hidden=!delivery;['street','neighborhood','city'].forEach(id=>{$('#'+id).required=delivery;});$('#delivery-fields').querySelectorAll('input').forEach(input=>{input.disabled=!delivery;if(!delivery)input.setCustomValidity('');});}
 document.querySelectorAll('input[name="mode"]').forEach(i=>i.addEventListener('change',updateDelivery));function updatePayment(){const cash=$('#payment').value==='Dinheiro';$('#change-field').hidden=!cash;$('#change').disabled=!cash;$('#change').setCustomValidity('');}$('#payment').addEventListener('change',updatePayment);
 function orderText(){
  const delivery=$('input[name="mode"]:checked').value==='entrega';const payment=$('#payment').value;
  const lines=[STORE.test?'*PEDIDO DE TESTE · CARVALHO BROWNIE*':'*PEDIDO · CARVALHO BROWNIE*','',`Cliente: ${clean($('#customer-name').value,80)}`,'',...cart.flatMap(l=>[`${l.qty}x ${getProduct(l).name}${variant(l)?' — '+variant(l):''} · ${money(linePrice(l)*l.qty)}`,...(l.note?[`  Obs.: ${clean(l.note,200)}`]:[])]),'',`*Subtotal dos produtos: ${money(subtotal())}*`,`Recebimento: ${delivery?'ENTREGA':'RETIRADA NA LOJA'}`];
  if(delivery)lines.push(`Endereço: ${clean($('#street').value,160)}`,`Bairro: ${clean($('#neighborhood').value,80)}`,`Cidade: ${clean($('#city').value,80)}`,...(clean($('#reference').value,160)?[`Complemento/referência: ${clean($('#reference').value,160)}`]:[]),'Taxa e prazo de entrega: a confirmar (não incluídos no subtotal).');
  lines.push(`Pagamento desejado: ${payment}`);if(payment==='Dinheiro'&&$('#change').value)lines.push(`Troco para: ${money(Math.round(Number($('#change').value)*100))}`);if(clean($('#order-note').value,500))lines.push(`Observações: ${clean($('#order-note').value,500)}`);lines.push('','Aguardo confirmação de disponibilidade, valor final e prazo.');if(STORE.test)lines.push('Este é um teste do site.');return lines.join('\n');
 }
 $('#checkout-form').addEventListener('submit',e=>{e.preventDefault();if(!cart.length)return;if(cart.length>sec.MAX_LINES||!cart.every(validLine)){cart=sec.normalizeCart(cart,CATALOG);persist();renderCart();toast('A sacola foi revisada. Confira os itens antes de continuar.');return;}if(!['retirada','entrega'].includes($('input[name="mode"]:checked')?.value)||!['A combinar','Pix','Cartão','Dinheiro'].includes($('#payment').value))return;const required=['customer-name',...($('input[name="mode"]:checked').value==='entrega'?['street','neighborhood','city']:[])];for(const id of required){const input=$('#'+id);input.value=clean(input.value,input.maxLength>0?input.maxLength:160);input.setCustomValidity(input.value?'':'Preencha este campo.');if(!input.reportValidity())return;}if($('#payment').value==='Dinheiro'&&$('#change').value&&(!Number.isFinite(Number($('#change').value))||Number($('#change').value)>1000000||Number($('#change').value)*100<subtotal())){$('#change').setCustomValidity('O valor para troco deve cobrir o subtotal dos produtos.');$('#change').reportValidity();return;}if(!/^55[1-9]\d{10}$/.test(STORE.whatsapp)){toast('Destino do pedido indisponível.');return;}const url=`https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(orderText())}`;if(url.length>10000){toast('O resumo ficou extenso. Reduza as observações ou os itens.');return;}window.location.assign(url);});
 $('#checkout-form').addEventListener('input',e=>{if(e.target.setCustomValidity)e.target.setCustomValidity('');});
 $('#year').textContent=new Date().getFullYear();persist();renderProducts();renderCart();updateDelivery();updatePayment();
 if('IntersectionObserver' in window){const io=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');io.unobserve(e.target);}}),{threshold:.12});document.querySelectorAll('.reveal').forEach(e=>io.observe(e));}else document.querySelectorAll('.reveal').forEach(e=>e.classList.add('visible'));
})();
