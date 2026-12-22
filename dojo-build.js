'use strict';
// An imported tree determines the actual spells. A guide build of the same
// hero path supplies only the situational variants (step.only).
window.DojoBuild=(()=>{
 const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 const invalid='Код неполный или дерево не подходит для 12.1.7. Скопируй все таланты активной специализации в игре.';
 const rules=new Map();
 function legalBranch(branch,selected){
  if(!rules.has(branch)){
   const nodes=trees[branch];
   if(!Array.isArray(nodes))return false;
   rules.set(branch,nodes.map(node=>({
    node,parents:nodes.filter(n=>n.next.includes(node.id)),
    previous:node.requires?nodes.filter(n=>!n.free&&n.requires<node.requires):[]
   })));
  }
  for(const {node,parents,previous} of rules.get(branch)){
   const pick=selected[node.id];
   if(node.free){if(!pick)return false;continue}
   if(!pick)continue;
   if(parents.length&&!parents.some(n=>selected[n.id]?.rank===n.max))return false;
   if(node.requires&&previous.reduce((count,n)=>count+(selected[n.id]?.rank||0),0)<node.requires)return false;
  }
  return true
 }
 function parse(value){
  if(typeof value!=='string'||!value)return {error:'Вставь строку экспорта талантов из игры.'};
  if(value.length>2048)return {error:'Вставь только код талантов. Полный текст /simc можно загрузить в личном кабинете.'};
  const code=value.trim().replace(/^talents\s*=\s*/i,'').replace(/[ \n\t\r]/g,'');
  if(!/^[a-zA-Z0-9+/]{26,2048}$/.test(code))return {error:'Проверь код. Нужна полная строка талантов из игры без ссылки и комментариев.'};
  let header=0;
  for(let i=0;i<4;i++)header|=alphabet.indexOf(code[i])<<(6*i);
  if((header&255)!==2)return {error:'Эта версия кода не поддерживается. Используй экспорт талантов из WoW 12.1.7.'};
  const owner=Object.keys(LIBRARY.orders).find(key=>LIBRARY.orders[key].id===(header>>>8));
  if(!owner)return {error:'Код другой специализации или класса. Нужны таланты монаха.'};
  if(owner!==spec)return {error:'Открой специализацию «'+guideTitles[owner]+'» и вставь код там.',spec:owner};
  if(typeof monkTree!=='function')return {error:'Дерево талантов ещё загружается. Повтори попытку.'};
  const tree=monkTree(code);
  if(!tree||!['class','spec',tree.hero].every(branch=>legalBranch(branch,tree.selected)))return {error:invalid};
  const candidates=builds.filter(b=>modeOf(b)===mode&&trees.builds[b.id]?.hero===tree.hero);
  if(!candidates.length)return {error:'Для этой ветки героя нет тренировки в выбранном режиме.'};
  // Keep the correct Mistweaver replacement even when differences in other
  // points make a guide without that spell look closer.
  const replacement=mode==='raid'?399491:467307;
  const hasReplacement=t=>Object.values(t.selected).some(x=>x.spellId===replacement);
  const variants=mw?candidates.filter(b=>hasReplacement(trees.builds[b.id])===hasReplacement(tree)):[];
  const score=b=>changes(trees.builds[b.id].selected,tree.selected).reduce((sum,t)=>sum+t.rank,0);
  const reference=(variants.length?variants:candidates).sort((a,b)=>score(a)-score(b)||Number(b.code===code)-Number(a.code===code)||Number(!!b.recommended)-Number(!!a.recommended))[0];
  return {title:'Свой билд',hero:reference.hero,tree,code,id:reference.id,reference,exact:score(reference)===0}
 }
 function fromProfile(){
  if(typeof monkTree!=='function'||typeof profile==='undefined'||!profile)return null;
  if(!profile.talents)return {error:'В профиле нет кода талантов. Вставь строку экспорта из игры.'};
  const result=parse(profile.talents);
  if(!result.error)result.title=profile.name||'Мой персонаж';
  return result
 }
 function match(row,source){
  if(!source||source.error||!Array.isArray(row?.steps))return [];
  const tree=source.tree||trees.builds[source.id];
  if(!tree?.selected)return [];
  const known=new Set(Object.values(tree.selected).map(t=>t.spellId));
  return row.steps.filter(x=>(!x.only||x.only.includes(source.id))&&(known.has(x.id)||x.base)&&
   !(mw&&((x.id===116670&&known.has(399491))||(x.id===107428&&known.has(467307)))))
 }
 return {profile:fromProfile,parse,match}
})();
