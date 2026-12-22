'use strict';
const MonkBudget=(()=>{
 const currency=n=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:4}).format(n/10000)+' зол.';
 const fmt=n=>n==null?'':String(n/10000).replace('.',',');
 const num=s=>{const val=s.trim().replace(/\s/g,'').replace(',','.');if(!/^\d{1,8}([.]\d{1,4})?$/.test(val))return null;const [a,b='']=val.split('.');return Number(a)*10000+Number(b.padEnd(4,'0'))};
 const coin=x=>Number.isSafeInteger(x)&&x>=0&&x<=999999999999?x:null;
 const units=n=>Number.isInteger(n)&&n>=0&&n<=999?n:0;
 const known=()=>[...new Map([...gear.enchants,...gear.gems,...gear.consumables,...gear.craft].filter(t=>t.id).map(t=>[t.id,t])).values()];
 function clean(raw){
  if(!raw?.rows||typeof raw.rows!=='object'||raw.season!=='midnight-2')return;
  const rows={};
  for(const x of known()){
   const r=raw.rows[x.id];if(r&&typeof r==='object')rows[x.id]={qty:units(r.qty),cost:coin(r.cost)}
  }
  return {season:'midnight-2',limit:coin(raw.limit),rows}
 }
 function initial(ctx){
  const rows={};
  for(const x of known()){
   const qty=ctx.data.needs.filter(y=>y.item.id===x.id).length;
   rows[x.id]={qty,cost:null}
  }
  return {season:'midnight-2',limit:null,rows}
 }
 function state(ctx){
  const a=initial(ctx),b=clean(ctx.p.budget);
  if(b){Object.assign(a.rows,b.rows);a.limit=b.limit}
  return a
 }
 const removeSpaces=v=>v.replaceAll('\u00a0',' ');
 function totals(b){
  let count=0,total=0,unpriced=0;
  for(const row of Object.values(b.rows)){
   if(!row.qty)continue;
   count+=row.qty;if(row.cost===null)unpriced++;else total+=row.qty*row.cost
  }
  const exact=Number.isSafeInteger(total);
  const knownValue=exact?currency(total):'Слишком большая сумма';
  const remain=b.limit==null?'Лимит не задан':!exact?'Уменьши сумму':total>b.limit?'Сверх лимита на '+currency(total-b.limit):unpriced?'До лимита без неизвестных цен · '+currency(b.limit-total):'В запасе · '+currency(b.limit-total);
  return {count,total,unpriced,knownValue,remain,over:b.limit!=null&&total>b.limit,exact}
 }
 function summary(ctx){
  if(!ctx.p.budget)return '';
  const b=state(ctx),s=totals(b);
  return removeSpaces(['Аукцион · ручные цены'+(b.limit==null?'':' · лимит '+currency(b.limit)),...known().filter(x=>b.rows[x.id].qty).map(x=>{
   const row=b.rows[x.id];
   return row.qty+' × '+x.name+(row.cost==null?' · уточнить цену':' · '+currency(row.cost)+' за шт. · '+currency(row.cost*row.qty))+'\n'+x.url
  }),'По известным ценам · '+s.knownValue+' · без цены '+s.unpriced,s.remain].join('\n'))
 }
 function render(host,ctx){
  let b=state(ctx);
  const list=known();
  host.innerHTML='<div class="market"><div class="line jrLine"><h3>Бюджет на аукцион</h3><label>Лимит в золоте<input id="goldLimit" inputmode="decimal" maxlength="14" placeholder="Без лимита" value="'+fmt(b.limit)+'"></label></div>'+
  '<p class="small">Цены вводятся вручную в золоте за одну штуку. 0,01 зол. = 1 серебряная монета. В начале отмечены чары, отсутствие которых подтверждено экспортом. Проверь запасы, качество и гнёзда в игре.</p>'+
  '<div class="mTotals" aria-live="polite"></div><div class="line"><label>Категория<select id="marketCat"><option value="">Всё</option><option value="enchants">Чары</option><option value="gems">Камни</option><option value="consumables">Расходники</option><option value="craft">Крафт и реагенты</option></select></label><label class="priceToggle"><input type="checkbox" id="pricedOnly"> Мой список</label></div>'+
  '<div class="marketRows">'+list.map(x=>{
    const row=b.rows[x.id];
    return '<div class="marketRow" data-mitem="'+x.id+'"><div>'+itemName(x)+'<small>'+esc(x.slot)+'</small></div><label>Штук<input class="mQty" inputmode="numeric" maxlength="3" value="'+row.qty+'" aria-label="Количество · '+esc(x.name)+'"></label><label>Цена за 1<input class="mCost" inputmode="decimal" maxlength="14" value="'+fmt(row.cost)+'" placeholder="Не введена" aria-label="Цена · '+esc(x.name)+'"></label><b class="mSum"></b></div>'
  }).join('')+'</div><p class="empty" hidden>Пока нет выбранных товаров в этой категории.</p><div class="line marketActions"><button class="btn primary" id="marketCopy">'+ic('copy')+'Скопировать покупки</button><button class="btn secondary" id="marketReset">Сбросить цены и количество</button></div></div>';
  const market=host.querySelector('.market'),find=q=>market.querySelector(q);
  const rows=Array.from(market.querySelectorAll('.marketRow'));
  function update(){
   const data=totals(b);
   for(const node of rows){
    const row=b.rows[node.dataset.mitem];
    node.querySelector('.mSum').textContent=!row.qty?'—':row.cost===null?'Без цены':currency(row.cost*row.qty)
   }
   const bad=market.querySelector('[aria-invalid=true]');
   find('.mTotals').innerHTML='<div><small>Выбрано, шт.</small><b>'+data.count+'</b></div><div><small>По известным ценам</small><b>'+data.knownValue+'</b></div><div><small>Без цены · '+data.unpriced+' поз.</small><b class="'+(data.over?'warning':'')+'">'+data.remain+'</b></div>'+(bad?'<p class="warning">Исправь выделенные поля. Допустимо до 999 шт., до 8 цифр в целой части цены и до 4 после запятой.</p>':'');
   find('#marketCopy').disabled=!!bad||!data.exact||!data.count
  }
  function filter(){
   const key=find('#marketCat').value;
   for(const node of rows)node.hidden=(key&&!gear[key].some(t=>t.id===Number(node.dataset.mitem)))||(find('#pricedOnly').checked&&!b.rows[node.dataset.mitem].qty);
   find('.empty').hidden=rows.some(x=>!x.hidden)
  }
  find('#marketCat').onchange=filter;find('#pricedOnly').onchange=filter;
  market.addEventListener('input',e=>{
   const t=e.target,field=t.closest('.marketRow');
   if(t.id!=='goldLimit'&&!field)return;
   const qty=t.matches('.mQty'),v=qty?(/^\d{0,3}$/.test(t.value)?Number(t.value):null):num(t.value);
   t.setAttribute('aria-invalid',String(v==null&&t.value.trim()!==''));
   if(!field)b.limit=v;else b.rows[field.dataset.mitem][qty?'qty':'cost']=qty?units(v):v;
   ctx.p.budget=b;update();ctx.details()
  });
  find('#marketCopy').onclick=()=>copyText(summary({...ctx,p:{...ctx.p,budget:b}}),'Список покупок скопирован');
  find('#marketReset').onclick=e=>{
   const el=e.currentTarget;
   if(!el.dataset.again){el.dataset.again='yes';el.textContent='Подтвердить сброс';return}
   delete ctx.p.budget;render(host,ctx);ctx.details()
  };
  update()
 }
 return {summary,render,clean,state,totals,num}
})();
