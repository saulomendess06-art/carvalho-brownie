(() => {
 'use strict';
 const $ = s => document.querySelector(s);
 const catLabels = {doces:'Doces & brownies',salgados:'Salgados',refeicoes:'Refeições',bebidas:'Bebidas'};
 const money = c => (c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
 const toInput = c => (c/100).toFixed(2).replace('.',',');
 let products = [], editingId = null;

 async function api(method, path, body) {
  const options = {method, headers:{'X-Requested-With':'admin','Content-Type':'application/json'}, credentials:'same-origin'};
  if (body !== undefined) options.body = JSON.stringify(body);
  const response = await fetch('/api/admin' + path, options);
  let data = {};
  try { data = await response.json(); } catch {}
  if (!response.ok) { const error = new Error(data.error || 'Erro inesperado.'); error.status = response.status; throw error; }
  return data;
 }
 function show(id) { for (const v of ['login-view','list-view','edit-view']) $('#' + v).hidden = v !== id; }
 function el(tag, text, className) { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (className) e.className = className; return e; }
 function parseMoney(text) {
  const clean = String(text).trim().replace(/^R\$\s*/i,'').replace(/\./g,'').replace(',','.');
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return NaN;
  return Math.round(Number(clean) * 100);
 }

 async function load() {
  $('#list-message').textContent = 'Carregando...';
  try {
   products = (await api('GET','/products')).products;
   $('#list-message').textContent = products.length ? '' : 'Nenhum produto cadastrado.';
   renderRows(); show('list-view');
  } catch (e) {
   if (e.status === 401) show('login-view'); else { show('list-view'); $('#list-message').textContent = e.message; }
  }
 }
 function renderRows() {
  $('#rows').replaceChildren(...products.map(p => {
   const tr = el('tr'), actions = el('td','','row-actions');
   const edit = el('button','Editar'), del = el('button','Excluir','danger');
   edit.type = del.type = 'button';
   edit.addEventListener('click', () => openEditor(p));
   del.addEventListener('click', () => remove(p));
   actions.append(edit, del);
   tr.append(el('td',p.name), el('td',catLabels[p.cat] || p.cat), el('td',(p.options ? 'a partir de ' : '') + money(p.price)), el('td',p.featured ? 'Sim' : ''), actions);
   return tr;
  }));
 }
 async function remove(p) {
  if (!confirm('Excluir "' + p.name + '"? Esta ação não pode ser desfeita.')) return;
  try { await api('DELETE','/products/' + p.id); await load(); }
  catch (e) { if (e.status === 401) show('login-view'); else alert(e.message); }
 }

 function addGroup(label = '', values = []) {
  const box = el('div','','group'), name = el('input'), area = el('textarea'), drop = el('button','Remover grupo');
  name.placeholder = 'Nome do grupo (ex.: Sabor)'; name.maxLength = 40; name.setAttribute('aria-label','Nome do grupo'); name.value = label;
  area.rows = 4; area.setAttribute('aria-label','Valores, um por linha');
  area.value = values.map(v => Array.isArray(v) ? v[0] + ' ; ' + toInput(v[1]) : v).join('\n');
  drop.type = 'button'; drop.addEventListener('click', () => box.remove());
  box.append(name, area, drop); $('#groups').append(box);
 }
 function openEditor(p) {
  editingId = p ? p.id : null;
  $('#edit-title').textContent = p ? 'Editar produto' : 'Novo produto';
  $('#f-name').value = p ? p.name : ''; $('#f-cat').value = p ? p.cat : 'doces';
  $('#f-price').value = p ? toInput(p.price) : ''; $('#f-desc').value = p ? p.desc : '';
  $('#f-short').value = p && p.short || ''; $('#f-tag').value = p && p.tag || '';
  $('#f-art').value = p ? p.art : 'brownie'; $('#f-featured').checked = !!(p && p.featured);
  $('#groups').replaceChildren(); (p && p.options || []).forEach(o => addGroup(o.label, o.values));
  $('#form-error').hidden = true; show('edit-view'); window.scrollTo(0,0);
 }
 function collect() {
  const price = parseMoney($('#f-price').value);
  if (Number.isNaN(price)) throw new Error('Preço inválido. Use o formato 22,00.');
  const options = [];
  for (const box of $('#groups').children) {
   const label = box.querySelector('input').value.trim(), lines = box.querySelector('textarea').value.split('\n').map(l => l.trim()).filter(Boolean);
   if (!label && !lines.length) continue;
   if (!label || !lines.length) throw new Error('Cada grupo precisa de um nome e de ao menos um valor.');
   options.push({label, values: lines.map(line => {
    const i = line.lastIndexOf(';');
    if (i === -1) return line;
    const cents = parseMoney(line.slice(i + 1));
    if (Number.isNaN(cents)) throw new Error('Preço inválido na opção: ' + line);
    return [line.slice(0,i).trim(), cents];
   })});
  }
  return {name:$('#f-name').value, cat:$('#f-cat').value, price, desc:$('#f-desc').value, short:$('#f-short').value, tag:$('#f-tag').value, art:$('#f-art').value, featured:$('#f-featured').checked, options};
 }

 $('#login-form').addEventListener('submit', async e => {
  e.preventDefault(); const error = $('#login-error'); error.hidden = true;
  try { await api('POST','/login',{user:$('#login-user').value, password:$('#login-password').value}); $('#login-password').value = ''; await load(); }
  catch (err) { error.textContent = err.message; error.hidden = false; }
 });
 $('#logout').addEventListener('click', async () => { try { await api('POST','/logout',{}); } catch {} products = []; show('login-view'); });
 $('#new-product').addEventListener('click', () => openEditor(null));
 $('#cancel-edit').addEventListener('click', () => show('list-view'));
 $('#add-group').addEventListener('click', () => addGroup());
 $('#product-form').addEventListener('submit', async e => {
  e.preventDefault(); const error = $('#form-error'), button = e.submitter; error.hidden = true; button.disabled = true;
  try {
   const data = collect();
   if (editingId) await api('PUT','/products/' + editingId, data); else await api('POST','/products', data);
   await load();
  } catch (err) {
   if (err.status === 401) show('login-view'); else { error.textContent = err.message; error.hidden = false; }
  } finally { button.disabled = false; }
 });
 load();
})();
