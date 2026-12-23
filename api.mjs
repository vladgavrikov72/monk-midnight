import {club} from './club.mjs';
import {favorites} from './atlas.mjs';
// Public WoW Retail character profiles only. Never accept player login data.
import {createServer} from 'node:http';
import {watches,validJob} from './watches.mjs';
import {raiderClient} from './rio.mjs';
import {atlasOfficialRoute} from './official.mjs';
import {atlasLogsRoute} from './wcl.mjs';
const domains=new Set(['https://vladgavrikov72.github.io','https://monk-midnight.vladgavrikov72.chatgpt.site']);
const regions=new Set(['eu','us','kr','tw']);
const codes={
  EXPIRED:410, INVALID_INPUT:400, NOT_FOUND:404, PRIVATE:403, NOT_MONK:422, INCOMPLETE:422,
  INVALID_RESPONSE:502, UNAVAILABLE:502,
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
async function readInput(req){
 if(req.headers['content-type']?.split(';')[0].trim().toLowerCase()!=='application/json')throw fail('UNSUPPORTED');
 if(+req.headers['content-length']>1024)throw fail('TOO_LARGE');
 const chunks=[];let n=0;
 for await(const b of req){n+=b.length;if(n>1024)throw fail('TOO_LARGE');chunks.push(b)}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw fail('INVALID_INPUT')}
}
export function app(opts={}){
 const publicGear=atlasOfficialRoute({validate,delayOf,fail,request:opts.request,now:opts.now});
 const publicLogs=atlasLogsRoute({request:opts.request,now:opts.now,...opts.wcl,validate,smallJSON,delayOf,fail});
 const rio=raiderClient({request:opts.request,now:opts.now,validate,smallJSON,delayOf,fail});
 const saved=watches({db:opts.db,rio,now:opts.now});
 let job=null;
 let limit=new Map(),end=0,total=0,running=0;
 const allow=req=>{
  if(Date.now()>=end){limit=new Map();end=Date.now()+60000;total=0}
  const bucket=String(req.headers['x-forwarded-for']||req.socket.remoteAddress||'unknown').split(',').at(-1).trim().slice(0,64);
  const count=1+(limit.get(bucket)||0);
  if(count>16||++total>360||running>=12)throw fail('TOO_MANY',Math.ceil((end-Date.now())/1000));
  limit.set(bucket,count)
 };
 const members=club();
 const sync=favorites({allow,db:opts.db,readInput,fail});
 return createServer({requestTimeout:12000,headersTimeout:8000,maxHeaderSize:8192},async(req,res)=>{
  res.setHeader('Cache-Control','private, no-store');res.setHeader('Vary','Origin');
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'");
  const reply=(status,data)=>{
   if(!res.destroyed&&!res.writableEnded){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(data==null?'':JSON.stringify(data))}
  };
  try{
   if(req.url.startsWith('/api/atlas/club/')){allow(req);return await members(req,res,reply)}
   if(req.url==='/api/atlas/favorites')return await sync(req,res,reply);
   if(req.url.split('?',1)[0]==='/api/atlas/blizzard')return await publicGear(req,res,reply);
   if(req.url.split('?',1)[0]==='/api/atlas/logs')return await publicLogs(req,res,reply);
   const origin=req.headers.origin;
   if(origin&&!domains.has(origin))throw fail('WRONG_ORIGIN');
   if(origin)res.setHeader('Access-Control-Allow-Origin',origin);
   // The compatibility flag keeps older, cached pages on Raider.IO.
   if(req.method==='GET'&&req.url==='/healthz')return reply(200,{ok:true,source:'rio',blizzardConfigured:false});
   if(req.url==='/v1/tick'&&req.method==='POST'&&!origin&&validJob(req.headers.authorization,opts.secret)){
    if(!job)job=saved.tick().finally(()=>{job=null});
    return reply(200,await job)
   }
   if(!['/v1/raider','/v1/watch','/v1/saved','/v1/forget'].includes(req.url))return reply(404,{error:'NOT_FOUND'});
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
   try{return reply(200,await saved.query(req.url,payload,signal))}finally{running--}
  }catch(e){
   const code=Object.hasOwn(codes,e?.code)?e.code:e?.name==='TimeoutError'?'TIMEOUT':'UNAVAILABLE';
   const retryAfter=code==='TOO_MANY'?(e.retryAfter||60):undefined;
   if(retryAfter)res.setHeader('Retry-After',retryAfter);
   reply(codes[code],{error:code,retryAfter})
  }
 })
}
