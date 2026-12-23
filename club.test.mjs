import {gzipSync} from 'node:zlib'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {club} from './club.mjs'
test('No member data if materials missing',async()=>{await club({content:''})({url:'/api/atlas/club/status',headers:{}},{},status=>assert.equal(status,503))})
test('PKCE, single exchange, tiers, revocation and expiry',async()=>{
 let time=0,roles=[],status=200
 const origin='https://atlaswow.ru'
 const app=club({content:gzipSync('[[1],{"maps":[],"notes":[]},[3]]').toString('base64'),now:()=>time,request:async(url,opts)=>{
 if(url.endsWith('/token')){assert.equal(opts.body.get('code_verifier').length,43);return Response.json({access_token:'test',expires_in:3600})}
 assert.equal(opts.headers.Authorization,'Bearer test')
 return Response.json({roles},{status})
 }})
 async function run(op,id='',cookie='',from=origin){
 const res={setHeader(k,v){this[k]=v},writeHead(s,v){this.location=v.Location},end(){}}
 await app({method:id?'POST':'GET',headers:{origin:from,cookie,authorization:'Bearer '+id},url:'/api/atlas/club/'+op},res,(s,data)=>Object.assign(res,{s,data}))
 return res
 }
 const l=await run('login'),q=new URL(l.location).searchParams
 assert.equal(q.get('scope'),'guilds.members.read')
 const cb='callback?code=ok&state='+q.get('state')
 assert.match((await run(cb)).location,/denied$/)
 const token=(await run(cb,'',l['Set-Cookie'].split(';')[0])).location.split('/').pop()
 const id=(await run('exchange',token)).data.session
 assert.equal((await run('exchange',token)).s,401)
 assert.equal((await run('1',id)).s,403)
 assert.equal((await run('status',id,'','https://example.com')).s,403)
 for(const [i,role] of ['1585289417885618410','1585290238304198676','1585290453451014385'].entries()){
 roles=[role];assert.equal((await run('status',id)).data.tier,i+1)
 for(let j=1;j<=3;j++){const r=await run(String(j),id);assert.equal(r.s,j<=i+1?200:403);assert.equal(!!r.data.data,j<=i+1)}
 }
 roles=[];assert.equal((await run('1',id)).s,403)
 status=429;assert.equal((await run('status',id)).s,503)
 time=1800001;assert.equal((await run('1',id)).s,401)
})
