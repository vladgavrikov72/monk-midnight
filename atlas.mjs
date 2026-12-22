import {randomBytes,createHash} from 'node:crypto';
const ids=new Set([102,103,104,105,1467,1468,1473,1480,250,251,252,253,254,255,256,257,258,259,260,261,262,263,264,265,266,267,268,269,270,577,581,62,63,64,65,66,70,71,72,73]);
const origins=new Set(['https://azeroth-atlas-ru.vladgavrikov72.chatgpt.site','https://vladgavrikov72.github.io']);
export function favorites({db,readInput,allow,fail}){
 return async function(req,res,reply){
  const origin=req.headers.origin;
  if(origin&&!origins.has(origin))throw fail('WRONG_ORIGIN');
  if(origin)res.setHeader('Access-Control-Allow-Origin',origin);
  if(req.method==='OPTIONS'){
   res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Content-Type');return reply(204)
  }
  if(req.method!=='POST')return reply(405,{error:'METHOD_NOT_ALLOWED'});
  allow(req);
  if(!db?.sync)return reply(503,{error:'NO_STORE'});
  const data=await readInput(req),{op,token,values,rev}=data||{};
  if(!['create','get','update','delete'].includes(op))throw fail('INVALID_INPUT');
  if(op!=='create'&&(typeof token!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(token)))throw fail('INVALID_INPUT');
  if(op==='update'&&(!Number.isSafeInteger(rev)||rev<1))throw fail('INVALID_INPUT');
  if(['create','update'].includes(op)&&(!Array.isArray(values)||values.length>40||values.some(i=>!ids.has(i))))throw fail('INVALID_INPUT');
  const code=op==='create'?randomBytes(32).toString('base64url'):token;
  const key='atlas:fav:'+createHash('sha256').update(code).digest('hex');
  const value=JSON.stringify({rev:op==='update'?rev+1:1,values:Array.isArray(values)?[...new Set(values)]:[]});
  const out=await db.sync(key,op,op==='update'?rev:0,value);
  if(out===null)throw fail('EXPIRED');
  if(out===0)return reply(409,{error:'CONFLICT'});
  if(out===-1)throw fail('TOO_MANY',60);
  if(op==='delete')return reply(200,{removed:true});
  const record=JSON.parse(out);
  return reply(200,{...record,...(op==='create'?{token:code}:{})})
 }
}
const catalog=`query AtlasReport($code:String!){
 reportData{report(code:$code,allowUnlisted:false){
 code visibility fights{ id name startTime endTime encounterID kill }
 masterData{ actors(type:"Player"){id name subType} }
 }}}`;
const reportQuery=`query AtlasFight($code:String!,$fight:Int!,$actor:Int!){
 reportData{report(code:$code,allowUnlisted:false){
 code visibility
 casts:events(fightIDs:[$fight],dataType:Casts,sourceID:$actor,limit:1600){data nextPageTimestamp}
 buffs:events(fightIDs:[$fight],dataType:Buffs,targetID:$actor,limit:1200){data nextPageTimestamp}
 deaths:events(fightIDs:[$fight],dataType:Deaths,targetID:$actor,limit:30){data nextPageTimestamp}
 hits:events(fightIDs:[$fight],dataType:DamageTaken,targetID:$actor,limit:1400){data nextPageTimestamp}
 }}}`;
export async function fightReport(params,authorized,fail){
 const code=params.get('report'),actor=+params.get('actor'),fight=+params.get('fight');
 const details=params.size===3;
 if(!/^[a-zA-Z0-9]{8,32}$/.test(code||'')||(!details&&params.size!==1)||details&&[actor,fight].some(x=>!Number.isSafeInteger(x)||x<=0||x>100000))throw fail('INVALID_INPUT');
 const body=await authorized(details?reportQuery:catalog,details?{code,actor,fight}:{code});
 const report=body?.data?.reportData?.report;
 if(!report||report.visibility!=='public'||report.code!==code)throw fail('NOT_FOUND');
 if(body.errors?.length)throw fail('INVALID_RESPONSE');
 if(!details){
  const fights=(report.fights||[]).filter(f=>f.id>0&&Number.isFinite(f.startTime)&&Number.isFinite(f.endTime)).slice(-300).map(({id,name,startTime,endTime,kill})=>({id,name:String(name).slice(0,100),startTime,endTime,kill:!!kill}));
  const actors=(report.masterData?.actors||[]).filter(a=>a.id>0).slice(0,150).map(({id,name,subType})=>({id,name:String(name).slice(0,48),subType:String(subType||'').slice(0,32)}));
  return {code,fights,actors}
 }
 const events=[];let partial=false;
 for(const field of ['casts','buffs','deaths','hits']){
  const page=report[field];if(!Array.isArray(page?.data))throw fail('INVALID_RESPONSE');
  if(page.nextPageTimestamp!=null)partial=true;
  for(const e of page.data){
   if(!Number.isFinite(e.timestamp)||e[field==='casts'?'sourceID':'targetID']!==actor)continue;
   events.push({timestamp:e.timestamp,type:String(e.type).slice(0,28),sourceID:+e.sourceID||0,targetID:+e.targetID||0,abilityGameID:+e.abilityGameID||0,amount:+e.amount||0,waste:+e.waste||0})
  }
 }
 return {code,partial,actor,fight,events:events.sort((a,b)=>a.timestamp-b.timestamp)}
}
