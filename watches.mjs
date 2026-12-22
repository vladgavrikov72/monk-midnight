import {createHash,timingSafeEqual} from 'node:crypto';
import {createConnection} from 'node:net';

// Single command over the Render private network. Responses are restricted to
// RESP2 integers, bulk strings and nil. No user-provided hosts or commands.
export function privateStore(host){
 if(!/^red-[a-z0-9]+$/.test(host||''))return null;
 const run=(script,...values)=>new Promise((resolve,reject)=>{
  const args=['EVAL',script,'1','monk:due',...values.map(String)];
  const wire='*'+args.length+'\r\n'+args.map(a=>'$'+Buffer.byteLength(a)+'\r\n'+a+'\r\n').join('');
  const socket=createConnection({host,port:6379});
  const stop=()=>{socket.destroy();reject(new Error('cache unavailable'))};
  socket.setTimeout(3000,stop);socket.on('error',stop);socket.on('end',stop);
  socket.on('connect',()=>socket.write(wire));
  let buf=Buffer.alloc(0);
  socket.on('data',data=>{
   buf=Buffer.concat([buf,data]);if(buf.length>100000)return stop();
   const n=buf.indexOf('\r\n');if(n<0)return;
   const size=Number(buf.toString('ascii',1,n));
   if(!Number.isSafeInteger(size)||size < -1)return stop();
   if(buf[0]===58)resolve(size);
   else if(buf[0]===36){
    if(size===-1)resolve(null);
    else if(buf.length<n+4+size)return;
    else resolve(buf.toString('utf8',n+2,n+2+size));
   }else return stop();
   socket.destroy()
  })
 });
 return {
  sync:(key,op,rev,data)=>run(`
   local old=redis.call('GET',ARGV[1])
   if ARGV[2]=='create' then
    local stamp=redis.call('TIME')[1]
    redis.call('ZREMRANGEBYSCORE','atlas:favorites',0,stamp)
    if old or redis.call('ZCARD','atlas:favorites')>=5000 then return -1 end
   elseif not old then return nil
   elseif ARGV[2]=='delete' then
    redis.call('ZREM','atlas:favorites',ARGV[1])
    return redis.call('DEL',ARGV[1])
   elseif ARGV[2]=='get' then return old
   elseif cjson.decode(old).rev~=tonumber(ARGV[3]) then return 0 end
   redis.call('SET',ARGV[1],ARGV[4],'EX',2592000)
   redis.call('ZADD','atlas:favorites',tonumber(redis.call('TIME')[1])+2592000,ARGV[1])
   return ARGV[4]`,key,op,rev,data),
  // Preserve the subscription TTL during background jobs. Compare-and-set
  // prevents a concurrent refresh from resurrecting a forgotten character.
  put:(key,value,due,prev='')=>run(`
   if ARGV[4]~='' and redis.call('GET',ARGV[1])~=ARGV[4] then return 0 end
   if ARGV[4]=='' then
    if redis.call('EXISTS',ARGV[1]..':closed')==1 then return 0 end
    if redis.call('ZCARD',KEYS[1])>=1200 and not redis.call('ZSCORE',KEYS[1],ARGV[1]) then return 0 end
    redis.call('SET',ARGV[1],ARGV[2],'EX',2592000)
   else redis.call('SET',ARGV[1],ARGV[2],'KEEPTTL') end
   redis.call('ZADD',KEYS[1],ARGV[3],ARGV[1])
   return 1`,key,value,due,prev),
  get:(key,renew=false)=>run(`
   local r=redis.call('GET',ARGV[1])
   if r and ARGV[2]=='1' then redis.call('EXPIRE',ARGV[1],2592000) end
   return r`,key,renew?1:0),
  del:(key,prev='')=>run(`
   if ARGV[2]~='' and redis.call('GET',ARGV[1])~=ARGV[2] then return 0 end
   if ARGV[2]=='' then redis.call('SET',ARGV[1]..':closed','1','EX',120) end
   redis.call('ZREM',KEYS[1],ARGV[1])
   return redis.call('DEL',ARGV[1])`,key,prev),
  take:now=>run(`
   for i=1,1201 do
    local k=redis.call('ZRANGEBYSCORE',KEYS[1],0,ARGV[1],'LIMIT',0,1)[1]
    if not k then return nil end
    if redis.call('EXISTS',k)==1 then
     redis.call('ZADD',KEYS[1],ARGV[1]+120000,k)
     return k
    end
    redis.call('ZREM',KEYS[1],k)
   end
   return nil`,now)
 }
}
export const nextDaily=ms=>{
 const day=86400000,t=3*3600000+37*60000;
 return (Math.floor((ms-t)/day)+1)*day+t
};
export function validJob(header,secret){
 if(!secret||secret.length<32||typeof header!=='string')return false;
 const a=Buffer.from(header),b=Buffer.from('Bearer '+secret);
 return a.length===b.length&&timingSafeEqual(a,b)
}
const fault=code=>Object.assign(new Error(code),{code});
export function watches({db,rio,now=Date.now}){
 const keyOf=token=>{
  if(typeof token!=='string'||!/^[0-9a-f]{64}$/.test(token))throw fault('INVALID_INPUT');
  return 'monk:p:'+createHash('sha256').update(token).digest('hex')
 };
 const record=(query,data)=>({query,data:{...data,remembered:true,nextAt:new Date(nextDaily(now())).toISOString()}});
 async function query(route,body,signal){
  if(route==='/v1/raider')return rio.lookup(body,signal);
  const {token,...args}=body||{},key=keyOf(token);
  if(route==='/v1/watch'){
   let data;
   try{data=await rio.lookup(args,signal)}
   catch(error){
    if(db&&['PRIVATE','NOT_FOUND','NOT_MONK'].includes(error.code))await db.del(key).catch(()=>{});
    throw error
   }
   const item=record(args,data);
   if(db&&!signal.aborted){
    try{if(await db.put(key,JSON.stringify(item),Date.parse(item.data.nextAt)))return item.data}catch{}
   }
   return {...data,remembered:false}
  }
  if(Object.keys(args).length)throw fault('INVALID_INPUT');
  if(!db)throw fault('UNAVAILABLE');
  if(route==='/v1/forget'){await db.del(key);return {ok:true}}
  const raw=await db.get(key,true);
  if(!raw)throw fault('EXPIRED');
  return JSON.parse(raw).data
 }
 async function tick(){
  if(!db)throw fault('UNAVAILABLE');
  const start=Date.now(),out={updated:0,skipped:0,removed:0,more:true};
  while(Date.now()-start<12000&&out.updated+out.removed+out.skipped<20){
   const key=await db.take(now());
   if(!key){out.more=false;break}
   const raw=await db.get(key);
   if(!raw)continue;
   const old=JSON.parse(raw);
   try{
    const data=await rio.lookup(old.query,AbortSignal.timeout(14000));
    const item=record(old.query,data);
    if(await db.put(key,JSON.stringify(item),Date.parse(item.data.nextAt),raw))out.updated++
   }catch(e){
    if(['PRIVATE','NOT_FOUND','NOT_MONK','INVALID_INPUT'].includes(e.code)){
     await db.del(key,raw);out.removed++;continue
    }
    const limited=e.code==='TOO_MANY',delay=limited?(e.retryAfter||60):1800;
    old.data.issue=limited?'TOO_MANY':'UNAVAILABLE';old.data.retryAt=new Date(now()+delay*1000).toISOString();
    await db.put(key,JSON.stringify(old),Date.parse(old.data.retryAt),raw);out.skipped++;
    if(limited){out.retryAfter=delay;break}
   }
  }
  return out
 }
 return {query,tick}
}
