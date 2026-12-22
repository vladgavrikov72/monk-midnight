// Run from the Pages checkout. Read only JSON from feeds, never evaluate remote data.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const [, ,newsFile,buildFile]=process.argv;
const read=p=>fs.readFileSync(p,'utf8');
const readJSON=p=>JSON.parse(read(p));
const now=new Date().toISOString(), patch='12.1.7';
const existing=fs.existsSync('daily.json')?readJSON('daily.json'):{};
const prior=existing.patch===patch?existing:{};
const next={...prior,patch,checkedAt:now,buildsOK:false,newsOK:false};
const dictionary=fs.existsSync('.github/monk/ru.json')?readJSON('.github/monk/ru.json'):{};
const gameData=file=>JSON.parse(read(file).replace(/^const\s+\w+\s*=\s*/,'').trim().replace(/;$/,''));
const library=gameData('library.js');
const client=read('plan.js');
const decoder=client.slice(client.indexOf('function monkTree('),client.indexOf('const slotsRU='));
const differences=(a,b)=>Object.entries(a).flatMap(([k,x])=>{
 const rank=x.rank-(b[k]?.spellId===x.spellId?b[k].rank:0);
 return rank>0?[{id:x.spellId,rank}]:[]
});
try{
 const releases=readJSON(buildFile),staged={},delta=[];
 let count=0;
 for(const file of ['data','brewmaster','windwalker']){
  const {spec,trees,spells,builds}=gameData(file+'.js');
  const parse=Function('LIBRARY','spec','trees',decoder+'\nreturn monkTree')(library,spec,trees);
  const remote=releases[spec];
  assert.equal(remote.patch,patch);assert.equal(remote.url,builds[0].source);assert.equal(remote.builds.length,builds.length);
  staged[spec]={};
  for(const build of builds){
   const {id}=build, entry=remote.builds.find(x=>x.id===id);
   assert(entry&&/^[a-zA-Z0-9+/]{26,2048}$/.test(entry.code));
   const tree=parse(entry.code),baseline=trees.builds[id];
   assert(tree&&tree.hero===baseline.hero,'Incompatible tree or hero for '+spec+'/'+id);
   assert.deepEqual(parse(build.code),baseline);
   assert(Object.values(tree.selected).every(x=>spells[x.spellId]));
   const last=prior.builds?.[spec]?.[id]||{code:build.code,changedAt:null};
   const before=parse(last.code);
   assert(before&&before.hero===tree.hero);
   const take=differences(tree.selected,before.selected),drop=differences(before.selected,tree.selected);
   const changed=take.length+drop.length>0;
   if(changed)delta.push({at:now,spec,id,take,drop});
   staged[spec][id]={code:entry.code,changedAt:changed?now:last.changedAt};
   count++
  }
 }
 assert.equal(count,15);
 Object.assign(next,{builds:staged,buildsOK:true,buildsAt:now,history:delta.concat(prior.history||[]).slice(0,120)});
 console.log('Validated',count,'loadouts. Changes:',delta.length);
}catch(e){console.warn('::warning::Build update skipped. Previous snapshot retained.');console.warn(e.message.slice(0,160))}
try{
 const incoming=readJSON(newsFile);
 assert(Array.isArray(incoming)&&incoming.length>0&&incoming.length<600);
 const seen=new Map();
 for(const x of [...incoming,...(prior.news||[])]){
  assert(['Wowhead','Icy Veins'].includes(x.source));
  assert(/^https:\/\/www\.(?:wowhead\.com\/(?:wow\/retail\/)?news[=/]|icy-veins\.com\/wow\/news\/)[\w~/-]+$/.test(x.url));
  assert(typeof x.title==='string'&&x.title.length<=400&&Array.isArray(x.topics)&&Array.isArray(x.specs));
  const when=Date.parse(x.publishedAt);
  if(!Number.isFinite(when)||when<Date.now()-30*86400000||when>Date.now()+600000)continue;
  const key=x.url.match(/news=(\d+)/)?.[1]||x.url.replace(/\/$/,'');
  if(!seen.has(key))seen.set(key,{...x,ru:dictionary[x.url]||x.ru||''})
 }
 const news=[...seen.values()].sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)).slice(0,350);
 assert(news.length);
 const newsOK=['Icy Veins','Wowhead'].every(s=>incoming.some(x=>x.source===s));
 const refreshed={...prior.refreshed};
 for(const source of ['Icy Veins','Wowhead'])if(incoming.some(x=>x.source===source))refreshed[source]=now;
 Object.assign(next,{news,newsOK,newsAt:now,refreshed});
 console.log('News:',news.length,'Both feeds available:',newsOK)
}catch(e){console.warn('::warning::News update skipped. Previous snapshot retained.');console.warn(e.message.slice(0,160))}
assert(next.builds&&next.news,'Missing initial data');
fs.writeFileSync('daily.json.tmp',JSON.stringify(next,null,1)+'\n');
fs.renameSync('daily.json.tmp','daily.json');
