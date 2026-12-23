import {randomBytes,createHash} from 'node:crypto'
import {gunzipSync} from 'node:zlib'
const site='https://atlaswow.ru', root='/api/atlas/club/', callback='https://monk-midnight-api.onrender.com'+root+'callback'
const client_id='1585288702333165568',guild='1585288463689715893'
const roles=['1585289417885618410','1585290238304198676','1585290453451014385']
const nonce=()=>randomBytes(32).toString('base64url')
export function club({request=fetch,content=process.env.ATLAS_MATERIALS,now=Date.now}={}){
 const pending=new Map(),tickets=new Map(),sessions=new Map()
 const prune=()=>{for(const m of [pending,tickets,sessions])for(const [k,v] of m)if(now()>=v.until)m.delete(k)}
 let bundles
 try{bundles=JSON.parse(gunzipSync(Buffer.from(content,'base64')))}catch{}
 const ready=Array.isArray(bundles)&&bundles.length===3&&Array.isArray(bundles[0])&&!!bundles[1]?.maps&&!!bundles[1]?.notes&&Array.isArray(bundles[2])
 return async(req,res,reply)=>{
  const url=new URL(req.url,site),op=url.pathname.slice(root.length),origin=req.headers.origin
  const redirect=location=>{res.writeHead(303,{Location:location});res.end()}
  prune()
  if(!ready)return reply(503,{error:'offline'})
  if(op==='login'&&req.method==='GET'){
   if(pending.size>=500)return reply(429,{})
   const state=nonce(),verifier=nonce()
   pending.set(state,{verifier,until:now()+600000})
   res.setHeader('Set-Cookie','__Host-aw='+state+'; Path=/; Max-Age=600; HttpOnly; Secure; SameSite=Lax')
   return redirect('https://discord.com/oauth2/authorize?'+new URLSearchParams({response_type:'code',client_id,redirect_uri:callback,scope:'guilds.members.read',state,code_challenge_method:'S256',code_challenge:createHash('sha256').update(verifier).digest('base64url')}))
  }
  if(op==='callback'&&req.method==='GET'){
   const state=url.searchParams.get('state'),code=url.searchParams.get('code'),p=pending.get(state)
   const denied=()=>redirect(site+'/#support/denied')
   if(!p||!req.headers.cookie?.split(/; */).includes('__Host-aw='+state))return denied()
   pending.delete(state)
   res.setHeader('Set-Cookie','__Host-aw=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax')
   if(!code)return denied()
   try{
    const r=await request('https://discord.com/api/v10/oauth2/token',{method:'POST',signal:AbortSignal.timeout(8000),body:new URLSearchParams({client_id,code,redirect_uri:callback,grant_type:'authorization_code',code_verifier:p.verifier})})
    if(!r.ok)return denied()
    const {access_token,expires_in}=await r.json()
    if(!access_token||!(expires_in>0))return denied()
    const ticket=nonce()
    tickets.set(ticket,{token:access_token,until:now()+60000,expires:now()+Math.min(1800,expires_in)*1000})
    return redirect(site+'/#support/login/'+ticket)
   }catch{return denied()}
  }
  if(origin!==site)return reply(403,{})
  res.setHeader('Access-Control-Allow-Origin',site)
  if(req.method==='OPTIONS'){
   res.setHeader('Access-Control-Allow-Headers','Authorization')
   res.setHeader('Access-Control-Allow-Methods','POST')
   return reply(204,null)
  }
  if(req.method!=='POST')return reply(405,{})
  const id=/^Bearer ([\w-]{43})$/.exec(req.headers.authorization||'')?.[1]
  if(op==='exchange'){
   const ticket=tickets.get(id);tickets.delete(id)
   if(!ticket||ticket.expires<=now())return reply(401,{})
   const session=nonce()
   sessions.set(session,{token:ticket.token,until:ticket.expires})
   return reply(200,{session})
  }
  if(op==='logout'){sessions.delete(id);return reply(200,{ok:true})}
  const s=sessions.get(id)
  if(!s)return reply(401,{})
  if(!/^(status|[123])$/.test(op))return reply(404,{})
  try{
   const r=await request('https://discord.com/api/v10/users/@me/guilds/'+guild+'/member',{headers:{Authorization:'Bearer '+s.token},signal:AbortSignal.timeout(8000)})
   if(r.status===401){sessions.delete(id);return reply(401,{})}
   if([403,404].includes(r.status))return reply(403,{})
   if(!r.ok)return reply(503,{})
   const member=await r.json()
   const tier=member.pending?0:roles.findLastIndex(role=>member.roles?.includes(role))+1
   if(!tier||Number(op)>tier)return reply(403,{})
   if(sessions.get(id)!==s||s.until<=now())return reply(401,{})
   return reply(200,op==='status'?{tier}:{tier,data:bundles[Number(op)-1]})
  }catch{return reply(503,{})}
 }
}
