// Public WoW Retail character profiles only. Never accept player login data.
import {createServer} from 'node:http';
import {normalize} from './blizzard-normalize.mjs';
import {raiderClient} from './rio.mjs';
const domains=new Set(['https://vladgavrikov72.github.io','https://monk-midnight.vladgavrikov72.chatgpt.site']);
const regions=new Map([['eu','ru_RU'],['us','en_US'],['kr','ko_KR'],['tw','zh_TW']]);
const codes={
  INVALID_INPUT:400, NOT_FOUND:404, PRIVATE:403, NOT_MONK:422, INCOMPLETE:422,
  INVALID_RESPONSE:502, AUTH_FAILED:503, NOT_CONFIGURED:503, UNAVAILABLE:502,
  TOO_MANY:429, TIMEOUT:504, WRONG_ORIGIN:403, TOO_LARGE:413, UNSUPPORTED:415
};
const fail=(code,retryAfter=0)=>Object.assign(new Error(code),{code,retryAfter});
const delayOf=res=>Math.max(1,Math.min(86400,Number.parseInt(res.headers.get('retry-after'),10)||60));
function validate(raw){
 if(!raw||Array.isArray(raw)||Object.keys(raw).sort().join()!=='name,realm,region'||!Object.values(raw).every(x=>typeof x==='string')) throw fail('INVALID_INPUT');
 const [region,realm,name]=[raw.region,raw.realm,raw.name].map(x=>x.normalize('NFC').trim().toLowerCase());
 if(!regions.has(region)||!/^[\p{L}][\p{L}\p{M}]{1,23}$/u.test(name)||!/^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u.test(realm)||realm.length>82)throw fail('INVALID_INPUT');
 return {region,realm,name};
}
async function smallJSON(res){
 if(!res.body||Number(res.headers.get('content-length'))>2000000) throw fail('INVALID_RESPONSE');
 const chunks=[];let n=0;
 for await (const chunk of res.body){
  n+=chunk.length;if(n>2000000) throw fail('INVALID_RESPONSE'); chunks.push(chunk)
 }
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw fail('INVALID_RESPONSE')}
}
export function client({env=process.env,request=fetch,now=Date.now}={}){
 const id=env.BLIZZARD_CLIENT_ID?.trim(),secret=env.BLIZZARD_CLIENT_SECRET?.trim();
 const configured=!!(id&&secret);
 let session,refresh,cooldown=0;
 function backoff(res){
  if(res.status===429){
   const seconds=delayOf(res);cooldown=now()+seconds*1000;throw fail('TOO_MANY',seconds)
  }
 }
 async function grant(){
  const auth=Buffer.from(id+':'+secret,'utf8').toString('base64');
  const res=await request('https://oauth.battle.net/token',{
   method:'POST',redirect:'error',headers:{Authorization:'Basic '+auth,'Content-Type':'application/x-www-form-urlencoded',Accept:'application/json'},
   body:'grant_type=client_credentials',signal:AbortSignal.timeout(7000)
  });
  backoff(res);
  if(!res.ok)throw fail(res.status>=500?'UNAVAILABLE':'AUTH_FAILED');
  const value=await smallJSON(res);
  if(!value||typeof value.access_token!=='string'||!value.access_token||!(Number(value.expires_in)>0))throw fail('AUTH_FAILED');
  session={bearer:value.access_token,expires:now()+Math.max(1,Math.min(86400,Number(value.expires_in))-90)*1000};
  return session
 }
 async function token(){
  if(!configured)throw fail('NOT_CONFIGURED');
  if(now()<cooldown)throw fail('TOO_MANY',Math.ceil((cooldown-now())/1000));
  if(session?.expires>now())return session;
  if(!refresh)refresh=grant().finally(()=>{refresh=null});
  return refresh
 }
 async function lookup(raw,signal){
  const q=validate(raw);
  const {region,realm,name}=q;
  async function part(path,again=true){
   const current=await token();
   const url=new URL('https://'+region+'.api.blizzard.com/profile/wow/character/'+encodeURIComponent(realm)+'/'+encodeURIComponent(name)+path);
   url.searchParams.set('namespace','profile-'+region);url.searchParams.set('locale',regions.get(region));
   const res=await request(url.href,{signal,redirect:'error',cache:'no-store',headers:{Authorization:'Bearer '+current.bearer,Accept:'application/json'}});
   backoff(res);
   if(res.status===401){
    if(session===current)session=null;
    if(again)return part(path,false);
    throw fail('AUTH_FAILED')
   }
   if(res.status===403)throw fail('PRIVATE');
   if(res.status===404)throw fail(path?'INCOMPLETE':'NOT_FOUND');
   if(!res.ok)throw fail('UNAVAILABLE');
   return {data:await smallJSON(res),modified:res.headers.get('last-modified')}
  }
  const main=await part('');
  if(!main.data?.id||!main.data.character_class?.id)throw fail('INVALID_RESPONSE');
  if(main.data.character_class.id!==10)throw fail('NOT_MONK');
  if(main.data.is_valid===false)throw fail('NOT_FOUND');
  const [eq,specs]=await Promise.all([part('/equipment'),part('/specializations').catch(e=>{
   if(e.code==='INCOMPLETE')return null;throw e;
  })]);
  for(const entry of [eq,specs]){
   if(entry?.data?.character?.id&&entry.data.character.id!==main.data.id)throw fail('INVALID_RESPONSE')
  }
  const p=normalize({...q,summary:main.data,equipment:eq.data,specializations:specs?.data,lastModified:eq.modified||main.modified});
  return {profile:p,source:'blizzard',fetchedAt:new Date(now()).toISOString()}
 }
 return {configured,lookup}
}
async function readInput(req){
 if(req.headers['content-type']?.split(';')[0].trim().toLowerCase()!=='application/json')throw fail('UNSUPPORTED');
 if(+req.headers['content-length']>1024)throw fail('TOO_LARGE');
 const chunks=[];let n=0;
 for await(const b of req){n+=b.length;if(n>1024)throw fail('TOO_LARGE');chunks.push(b)}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw fail('INVALID_INPUT')}
}
export function app(opts={}){
 const api=client(opts);
 const rio=raiderClient({request:opts.request,now:opts.now,validate,smallJSON,delayOf,fail});
 let limit=new Map(),end=0,total=0,running=0;
 const allow=req=>{
  if(Date.now()>=end){limit=new Map();end=Date.now()+60000;total=0}
  const bucket=String(req.headers['x-forwarded-for']||req.socket.remoteAddress||'unknown').split(',').at(-1).trim().slice(0,64);
  const count=1+(limit.get(bucket)||0);
  if(count>16||++total>360||running>=12)throw fail('TOO_MANY',Math.ceil((end-Date.now())/1000));
  limit.set(bucket,count)
 };
 return createServer({requestTimeout:12000,headersTimeout:8000,maxHeaderSize:8192},async(req,res)=>{
  res.setHeader('Cache-Control','private, no-store');res.setHeader('Vary','Origin');
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'");
  const reply=(status,data)=>{
   if(!res.destroyed&&!res.writableEnded){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(data==null?'':JSON.stringify(data))}
  };
  try{
   const origin=req.headers.origin;
   if(origin&&!domains.has(origin))throw fail('WRONG_ORIGIN');
   if(origin)res.setHeader('Access-Control-Allow-Origin',origin);
   if(req.method==='GET'&&req.url==='/healthz')return reply(200,{ok:true,blizzardConfigured:api.configured});
   const provider=req.url==='/v1/character'?api:req.url==='/v1/raider'?rio:null;
   if(!provider)return reply(404,{error:'NOT_FOUND'});
   if(req.method==='OPTIONS'){
    res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers','Content-Type');res.setHeader('Access-Control-Max-Age','600');
    return reply(204)
   }
   if(req.method!=='POST')return reply(405,{error:'METHOD_NOT_ALLOWED'});
   allow(req);
   const payload=await readInput(req);
   const controller=new AbortController();
   res.once('close',()=>controller.abort());
   const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(17000)]);
   running++;
   try{return reply(200,await provider.lookup(payload,signal))}finally{running--}
  }catch(e){
   const code=Object.hasOwn(codes,e?.code)?e.code:e?.name==='TimeoutError'?'TIMEOUT':'UNAVAILABLE';
   const retryAfter=code==='TOO_MANY'?(e.retryAfter||60):undefined;
   if(retryAfter)res.setHeader('Retry-After',retryAfter);
   reply(codes[code],{error:code,retryAfter})
  }
 })
}
