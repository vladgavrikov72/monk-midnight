'use strict';
// A single user-initiated read of the public documents linked from Larias' homepage.
// Never render remote markup or cache it. Store only a verified URL and week numbers.
window.LariasWatch=(()=>{
 const home='https://lariasguide.com/',docs='https://docs.google.com',key='atlas.larias.midnight.s3.v1';
 const day=86400000,retry=10*60000;
 let running,memory;
 function sourceUrl(raw,kind){
  try{
   const u=new URL(raw);
   if(u.origin!==docs||u.username||u.password)return '';
   if(kind==='guide'){
    const id=u.pathname.match(/^\/document\/d\/e\/([\w-]{20,180})\/pub\/?$/)?.[1];
    return id?docs+'/document/d/e/'+id+'/pub?embedded=true':''
   }
   if(kind==='checklist'){
    const id=u.pathname.match(/^\/spreadsheets\/d\/([\w-]{20,100})(?:\/(?:edit|view|copy)?)?$/)?.[1];
    return id?docs+'/spreadsheets/d/'+id+'/':''
   }
  }catch{}
  return ''
 }
 function read(){
  let data=memory;
  try{data=JSON.parse(localStorage.getItem(key))||memory}catch{}
  if(!data||!['waiting','error','found'].includes(data.status)||typeof data.checkedAt!=='string')return;
  const age=Date.now()-Date.parse(data.checkedAt),ttl=data.status==='error'?retry:day;
  if(!Number.isFinite(age)||age<0||age>=ttl||new Date(data.checkedAt).toISOString()!==data.checkedAt)return;
  const found=data.status==='found',source=found?data.source:'larias';
  const url=found?sourceUrl(data.url,source):home;
  if(!url||url!==data.url||!Array.isArray(data.weeks)||data.weeks.length>52||!!data.weeks.length!==found)return;
  if(!data.weeks.every((n,i,a)=>Number.isInteger(n)&&n>=1&&n<=52&&(!i||n>a[i-1])))return;
  return {status:data.status,url,source,checkedAt:data.checkedAt,weeks:[...data.weeks],partial:!!data.partial,cached:true}
 }
 async function load(url,format,max){
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10500);
  try{
   const response=await fetch(url,{signal:ctrl.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',mode:'cors',cache:'no-store'});
   if(!response.ok||!response.headers.get('content-type')?.toLowerCase().startsWith(format)||+response.headers.get('content-length')>max)throw Error('Unavailable');
   const body=await response.text();
   if(!body||body.length>max)throw Error('Unexpected size');
   return body
  }finally{clearTimeout(timer)}
 }
 function inert(html){
  // Template contents stay disconnected. This avoids requests from images and frames.
  const template=document.createElement('template');
  template.innerHTML=html;
  const tree=template.content;
  tree.querySelectorAll('script,style,svg,template,noscript,[hidden],[aria-hidden=true]').forEach(n=>n.remove());
  tree.querySelectorAll('[style]').forEach(n=>{if(n.style.display==='none'||n.style.visibility==='hidden')n.remove()});
  return tree
 }
 const clean=s=>String(s||'').normalize('NFKC').replace(/[\u200b-\u200f\ufeff]/g,'').replace(/[‐‑‒–—−]/g,'-').replace(/\s+/g,' ').trim();
 function discover(html){
  const tree=inert(html),urls={};
  const one=list=>{const values=[...new Set(list.filter(Boolean))];return values.length===1?values[0]:''};
  urls.guide=one([...tree.querySelectorAll('iframe[src]')].map(e=>sourceUrl(e.getAttribute('src'),'guide')));
  urls.checklist=one([...tree.querySelectorAll('a[href]')].filter(e=>/^(?:weekly\s+)?check\s*list(?:\s+[-(]?\s*(?:midnight\s+)?(?:s(?:eason)?\s*\d+)\)?)?$/i.test(clean(e.textContent))).map(e=>sourceUrl(e.getAttribute('href'),'checklist')));
  return urls
 }
 // Read only the first two columns. Version history, notes and unrelated links stay out.
 function csvRows(text){
  const rows=[];let row=[],cell='',quote=false;
  for(let i=0;i<text.length;i++){
   const c=text[i];
   if(c==='"'){
    if(quote&&text[i+1]==='"'){cell+='"';i++}else quote=!quote
   }else if(!quote&&(c===','||c==='\n'||c==='\r')){
    if(row.length<2)row.push(clean(cell));
    cell='';
    if(c!==','){rows.push(row);row=[];if(c==='\r'&&text[i+1]==='\n')i++}
   }else cell+=c
  }
  if(quote)throw Error('Invalid CSV');
  if(row.length||cell){if(row.length<2)row.push(clean(cell));rows.push(row)}
  return rows.filter(r=>r[0]).map(([text,flag])=>({text,task:/^(true|false)$/i.test(flag)}))
 }
 function paragraphs(html){
  const tree=inert(html);
  return [...tree.querySelectorAll('p,h1,h2,h3,h4,h5,h6,li')].filter(el=>!el.querySelector('a[href^="#"]')).map(el=>{
   const text=clean(el.textContent);
   return {text,heading:el.matches('h1,h2,h3,h4,h5,h6'),task:el.matches('li')||/^(?:[-•*▪►✓]|\(?optional\)?\s|(?:open|do|get|gain|collect|kill|complete|finish|defeat|run|clear|earn|spend|upgrade|craft|keep|save|buy|farm|start|unlock|equip|claim|pick|use|check|obtain|reach|make|level|loot|turn|take|choose|visit|queue|enter|raid|go|talk|push|continue|avoid|don['’]t)\b)/i.test(text)}
  }).filter(r=>r.text)
 }
 const seasonTags=s=>[...s.matchAll(/\bS(?:eason)?\s*#?(\d{1,2})\b/ig)].map(m=>Number(m[1]));
 const draft=/\b(?:ptr|beta|wip|draft|preview|tbd|tba|placeholder|changelog|upcoming|tentative|provisional|unconfirmed|archive[d]?|planned|unreleased|soon|work in progress|not (?:yet|final)|test realm|subject to change|the war within|tww)\b/i;
 const weekTitle=/^(?:midnight\s*[-:|]?\s*)?(?:s(?:eason)?\s*#?(\d{1,2})\s*[-:|]?\s*)?week\s*#?([1-9]\d?)\+?(?=\s*(?:$|[-:|,(]))/i;
 function scan(rows,sheet){
  const weeks=new Set();
  const head=rows.slice(0,6).filter(r=>!r.task).map(r=>r.text).filter(s=>s.length<175&&/\bmidnight\b/i.test(s)&&(/\b(?:guide|check\s*list|larias)\b/i.test(s)||/^midnight\s*[-:|]?\s*s(?:eason)?\s*\d+|^s(?:eason)?\s*\d+\s*[-:|]?\s*midnight/i.test(s)));
  const tags=head.flatMap(seasonTags);
  const titleS3=tags.includes(3),midnight=head.length>0;
  let section=sheet,recognized=midnight,blocked=head.some(s=>draft.test(s))||tags.some(n=>n!==3),pending=0;
  for(const row of rows){
   const s=row.text;
   if(/^(?:(?:old|latest)\s*[-:]\s*)?(?:change\s*log|version history|archived? weeks?|update history|version\s+\d+\b)\b/i.test(s))break;
   if(!row.task&&s.length<120&&/^(?:midnight\s+)?(?:12\.\d(?:\.\d+)?\s+)?(?:ptr|beta|wip|draft|preview|test realm)\b/i.test(s)){blocked=true;break}
   if(/^week by week\b|^weekly check\s*list\b/i.test(s)){section=true;pending=0;continue}
   const h=s.length<=165&&s.match(weekTitle);
   if(h&&(!sheet||!row.task)){
    recognized=true;pending=0;
    const ids=seasonTags(s),explicit=ids.includes(3);
    if(ids.some(n=>n!==3)){blocked=true;continue}
    if(draft.test(s)||+h[2]>52)continue;
    if(explicit||titleS3&&(section||row.heading))pending=+h[2];
    continue
   }
   if(!pending)continue;
   if(row.heading||draft.test(s)||/^(?:version \d+|week\s*\d|season\s*\d)/i.test(s)){pending=0;continue}
   if(row.task&&s.length>=6){weeks.add(pending);pending=0}
  }
  return {recognized,blocked,midnight,titleS3,weeks:blocked?[]:[...weeks].sort((a,b)=>a-b)}
 }
 async function probe(){
  const url=discover(await load(home,'text/html',150000));
  const [g,s]=await Promise.all([
   url.guide?load(url.guide,'text/html',2200000).then(text=>scan(paragraphs(text),false)).catch(()=>null):null,
   url.checklist?load(url.checklist+'gviz/tq?tqx=out:csv&headers=0&range=A1:J120','text/csv',500000).then(text=>scan(csvRows(text),true)).catch(()=>null):null
  ]);
  const partial=!g?.recognized||!s?.recognized;
  // Do not infer the sheet's season from a guide or from its version counter.
  if(g?.midnight&&g.weeks.length)return {status:'found',source:'guide',url:url.guide,weeks:g.weeks,partial};
  if(s?.weeks.length&&(s.midnight||g?.midnight&&g.titleS3&&!g.blocked))return {status:'found',source:'checklist',url:url.checklist,weeks:s.weeks,partial};
  if(!g?.recognized&&!s?.recognized)throw Error('No matching sources');
  return {status:'waiting',source:'larias',url:home,weeks:[],partial}
 }
 function check(force=false){
  if(running)return running;
  const old=read();
  if(!force&&old)return Promise.resolve(old);
  running=probe().catch(()=>({status:'error',source:'larias',url:home,weeks:[],partial:true})).then(answer=>{
   const result={...answer,checkedAt:new Date().toISOString(),cached:false};
   if(answer.status!=='error'||!old){
    memory=result;
    try{localStorage.setItem(key,JSON.stringify(result))}catch{}
   }
   return result
  }).finally(()=>{running=null});
  return running
 }
 return Object.freeze({check})
})();

