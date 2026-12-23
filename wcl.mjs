import {fightReport} from './atlas.mjs';
import {gearQuery, reportGear} from './wcl-gear.mjs';
// https://www.archon.gg/wow/articles/help/API-documentation
// Shared service credentials grant access only to the public v2 client endpoint.
// The browser supplies an identity, never an access token or GraphQL document.
const origins=new Set(['https://atlaswow.ru','https://atlaswow.vladgavrikov72.chatgpt.site','https://azeroth-atlas-ru.vladgavrikov72.chatgpt.site','https://vladgavrikov72.github.io']);
const base='https://www.warcraftlogs.com';
const query='query AtlasPublicLogs($name:String!,$realm:String!,$region:String!){characterData{character(name:$name,serverSlug:$realm,serverRegion:$region){name hidden recentReports(limit:8,page:1){data{code visibility title startTime endTime zone{name}}}}}}';
const clean=(s,n)=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim().slice(0,n):'';
const reportCode=/^[A-Za-z0-9]{8,32}$/;
function publicReports(body,person,fail){
 if(!body||typeof body!=='object'||body.errors?.length||!Object.hasOwn(body.data?.characterData||{},'character'))throw fail('INVALID_RESPONSE');
 const hero=body.data.characterData.character;
 if(hero===null||hero?.hidden===true)return [];
 if(hero?.hidden!==false||typeof hero.name!=='string'||hero.name.normalize('NFC').toLowerCase()!==person.name)throw fail('INVALID_RESPONSE');
 const rows=hero.recentReports?.data;
 if(hero.recentReports===null)return [];
 if(!Array.isArray(rows))throw fail('INVALID_RESPONSE');
 const unique=new Map();
 for(const r of rows.slice(0,8)){
  if(r?.visibility!=='public'||typeof r.code!=='string'||!reportCode.test(r.code)||unique.has(r.code))continue;
  const start=r.startTime,end=r.endTime;
  if(!Number.isSafeInteger(start)||start<1e12||start>1e13)continue;
  unique.set(r.code,{code:r.code,title:clean(r.title,140),zone:clean(r.zone?.name,90),startTime:start,
   endTime:Number.isSafeInteger(end)&&end>start&&end<=1e13?end:null})
 }
 return [...unique.values()].sort((a,b)=>b.startTime-a.startTime)
}
export function atlasLogsRoute({validate,smallJSON,delayOf,fail,request=fetch,now=Date.now,
 id=process.env.WCL_CLIENT_ID,secret=process.env.WCL_CLIENT_SECRET}){
 const basic=id?.trim()&&secret?.trim()?Buffer.from(id.trim()+':'+secret.trim()).toString('base64'):'';
 const cache=new Map(),pending=new Map(),buckets=new Map();
 let token=null,getting,resetAt=0,total=0,tooManyUntil=0,authUntil=0;
 function limit(req){
  if(now()>=resetAt){resetAt=now()+60000;total=0;buckets.clear()}
  const address=String(req.headers['x-forwarded-for']||req.socket.remoteAddress||'unknown').split(',').at(-1).trim().slice(0,64);
  const hits=(buckets.get(address)||0)+1;
  if(hits>12||++total>80)throw fail('TOO_MANY',Math.max(1,Math.ceil((resetAt-now())/1000)));
  buckets.set(address,hits)
 }
 async function send(path,authorization,content,body){
  const res=await request(base+path,{method:'POST',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(7000),
   headers:{Accept:'application/json',Authorization:authorization,'Content-Type':content},body});
  if(res.status===429){
   tooManyUntil=now()+delayOf(res)*1000;
   throw fail('TOO_MANY',delayOf(res))
  }
  if(path==='/oauth/token'&&[400,401,403].includes(res.status)||res.status===403){
   authUntil=now()+60000;
   throw fail('WCL_AUTH_FAILED')
  }
  if(res.status===401)throw fail('WCL_EXPIRED');
  if(!res.ok)throw fail('UNAVAILABLE');
  return smallJSON(res)
 }
 function authorize(){
  if(token&&token.expires>now())return token;
  if(!getting)getting=send('/oauth/token','Basic '+basic,'application/x-www-form-urlencoded','grant_type=client_credentials').then(data=>{
   if(typeof data?.access_token!=='string'||!/^[\x21-\x7e]{1,8192}$/.test(data.access_token)||!(Number(data.expires_in)>0))throw fail('INVALID_RESPONSE');
   return token={value:data.access_token,expires:now()+Math.max(0,Math.min(86400,Number(data.expires_in))-60)*1000}
  }).finally(()=>{getting=null});
  return getting
 }
 async function authorized(query,variables){
  for(let turn=0;turn<2;turn++){
   const auth=await authorize();
   try{
    const body=await send('/api/v2/client','Bearer '+auth.value,'application/json',JSON.stringify({query,variables}));
    return body
   }catch(error){
    if(error.code!=='WCL_EXPIRED')throw error;
    if(token===auth)token=null
   }
  }
  authUntil=now()+60000;
  throw fail('WCL_AUTH_FAILED')
 }

 async function load(person,latest){
  const checkedAt=new Date(now()).toISOString();
  if(latest){
   const data=await authorized(gearQuery,{code:latest.code});
   if(data?.errors?.length)throw fail('INVALID_RESPONSE');
   return {source:'warcraftlogs',checkedAt,gear:reportGear(data,person,latest)}
  }
  const body=await authorized(query,{...person,region:person.region.toUpperCase()});
  return {source:'warcraftlogs',checkedAt,reports:publicReports(body,person,fail)}
 }
 function lookup(person,latest){
  const key=[person.region,person.realm,person.name,latest?.code||'',latest?.startTime||''].join('/');
  for(const [k,v]of cache)if(v.until<=now())cache.delete(k);
  if(cache.has(key))return cache.get(key).value;
  if(pending.has(key))return pending.get(key);
  if(now()<authUntil)throw fail('WCL_AUTH_FAILED');
  if(now()<tooManyUntil)throw fail('TOO_MANY',Math.ceil((tooManyUntil-now())/1000));
  if(pending.size>=4)throw fail('TOO_MANY',10);
  const work=load(person,latest).then(value=>{
   if(cache.size>=240)cache.delete(cache.keys().next().value);
   cache.set(key,{value,until:now()+(value.reports?.length||value.gear?300000:60000)});
   return value
  }).finally(()=>pending.delete(key));
  pending.set(key,work);
  return work
 }
 return async(req,res,reply)=>{
  const origin=req.headers.origin;
  if(origin&&!origins.has(origin))throw fail('WRONG_ORIGIN');
  if(origin)res.setHeader('Access-Control-Allow-Origin',origin);
  res.setHeader('Access-Control-Expose-Headers','Retry-After');
  if(req.method==='OPTIONS'){
   res.setHeader('Access-Control-Allow-Methods','GET, OPTIONS');
   res.setHeader('Access-Control-Max-Age','600');
   return reply(204)
  }
  if(req.method!=='GET')return reply(405,{error:'METHOD_NOT_ALLOWED'});
  limit(req);
  if(req.url.length>1024)throw fail('INVALID_INPUT');
  const params=new URL(req.url,'http://localhost').searchParams;
  if(params.has('report')){
   if(!basic)return reply(503,{error:'WCL_NOT_CONFIGURED'});
   if(now()<authUntil||now()<tooManyUntil)throw fail('TOO_MANY',60);
   try{return reply(200,await fightReport(params,authorized,fail))}
   catch(e){if(e.code==='WCL_AUTH_FAILED')return reply(503,{error:e.code});throw e}
  }
  const history=params.get('gear')==='latest'&&params.getAll('gear').length===1;
  if(history)params.delete('gear');
  if(params.size!==3)throw fail('INVALID_INPUT');
  const person=validate(Object.fromEntries(params));
  if(!basic)return reply(503,{error:'WCL_NOT_CONFIGURED'});
  try{
   const listing=await lookup(person);
   if(!history)return reply(200,listing);
   // Clients cannot choose or provide an arbitrary report code.
   const latest=listing.reports[0];
   if(!latest)return reply(200,{source:listing.source,checkedAt:listing.checkedAt,gear:null});
   return reply(200,await lookup(person,latest))
  }
  catch(err){
   if(err.code==='WCL_AUTH_FAILED')return reply(503,{error:'WCL_AUTH_FAILED'});
   throw err
  }
 }
}
