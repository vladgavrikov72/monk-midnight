#!/usr/bin/env python3
"""Atlas M+ leaders and WoW.GG observations. Python 3.9+, no packages.
Run from the public repo root with python3 .github/monk/atlas-meta.py.
Each valid source replaces only its own previous sample. Every snapshot
is attributed and timestamped. No rankings are inferred from errors.
"""
from pathlib import Path
import argparse, concurrent.futures, datetime, html, json, os, re, tempfile, time
from urllib.request import build_opener, HTTPRedirectHandler, Request
from urllib.error import HTTPError, URLError
from urllib.parse import quote,unquote
from http.client import HTTPException

# Murlok's published character rankings and WoW.GG's all-dungeons summary
# have different sampling methods. Do not combine their measurements.
SEASON="Midnight Season 2"
HEROES=dict(line.split('=',1) for line in """
Rider Of The Apocalypse=Всадник апокалипсиса
Sunfury=Ярость солнца
Flameshaper=Ваятель огня
Hellcaller=Призыватель огня
San'layn=Сан’лейн
Scalecommander=Дракомандир
Frostfire=Ледяной огонь
Fel Scarred=Истерзанный Скверной
Mountain Thane=Горный тан
Soul Harvester=Пожинатель душ
Annihilator=Разрушитель
Conduit Of The Celestials=Проводник Небожителей
Archon=Архонт
Diabolist=Демонопоклонник
Spellslinger=Чаромет
Void Scarred=Зараженные Бездной
Totemic=Тотемист
Deathbringer=Вестник Смерти
Voidweaver=Ткач Бездны
Dark Ranger=Темный следопыт
Shado Pan=Шадо-Пан
Slayer=Истребитель
Keeper Of The Grove=Хранитель рощи
Sentinel=Часовой
Herald Of The Sun=Вестник солнца
Aldrachi Reaver=Альдрахийский разоритель
Chronowarden=Хроностраж
Elune's Chosen=Избранник Элуны
Master Of Harmony=Мастер гармонии
Lightsmith=Кузнец Света
Fatebound=Служитель судьбы
Trickster=Ловкач
Deathstalker=Ловчий смерти
Stormbringer=Вестник шторма
Druid Of The Claw=Друид-хищник
Wildstalker=Следопыт
Pack Leader=Вожак стаи
Farseer=Предсказатель
Templar=Храмовник
Oracle=Оракул
Colossus=Колосс
""".strip().splitlines())
# IDs from the release's specialization books.
SPECS=['warrior/arms', 'warrior/fury', 'warrior/protection', 'paladin/holy', 'paladin/protection', 'paladin/retribution', 'hunter/beast-mastery', 'hunter/marksmanship', 'hunter/survival', 'rogue/assassination', 'rogue/outlaw', 'rogue/subtlety', 'priest/discipline', 'priest/holy', 'priest/shadow', 'shaman/elemental', 'shaman/enhancement', 'shaman/restoration', 'mage/arcane', 'mage/fire', 'mage/frost', 'warlock/affliction', 'warlock/demonology', 'warlock/destruction', 'monk/brewmaster', 'monk/mistweaver', 'monk/windwalker', 'druid/balance', 'druid/feral', 'druid/guardian', 'druid/restoration', 'death-knight/blood', 'death-knight/frost', 'death-knight/unholy', 'demon-hunter/havoc', 'demon-hunter/vengeance', 'demon-hunter/devourer', 'evoker/devastation', 'evoker/preservation', 'evoker/augmentation']
GROUPS={'warrior/arms': 'dps', 'warrior/fury': 'dps', 'warrior/protection': 'tank', 'paladin/holy': 'healer', 'paladin/protection': 'tank', 'paladin/retribution': 'dps', 'hunter/beast-mastery': 'dps', 'hunter/marksmanship': 'dps', 'hunter/survival': 'dps', 'rogue/assassination': 'dps', 'rogue/outlaw': 'dps', 'rogue/subtlety': 'dps', 'priest/discipline': 'healer', 'priest/holy': 'healer', 'priest/shadow': 'dps', 'shaman/elemental': 'dps', 'shaman/enhancement': 'dps', 'shaman/restoration': 'healer', 'mage/arcane': 'dps', 'mage/fire': 'dps', 'mage/frost': 'dps', 'warlock/affliction': 'dps', 'warlock/demonology': 'dps', 'warlock/destruction': 'dps', 'monk/brewmaster': 'tank', 'monk/mistweaver': 'healer', 'monk/windwalker': 'dps', 'druid/balance': 'dps', 'druid/feral': 'dps', 'druid/guardian': 'tank', 'druid/restoration': 'healer', 'death-knight/blood': 'tank', 'death-knight/frost': 'dps', 'death-knight/unholy': 'dps', 'demon-hunter/havoc': 'dps', 'demon-hunter/vengeance': 'tank', 'demon-hunter/devourer': 'dps', 'evoker/devastation': 'dps', 'evoker/preservation': 'healer', 'evoker/augmentation': 'dps'}
def ensure(condition,message):
 if not condition:raise ValueError(message)
def text(s):
 return ' '.join(html.unescape(re.sub('<[^>]+>',' ',s)).split())
def parse_murlok(s,slug):
 title=re.search('<title[^>]*>(.*?)</title>',s,re.S|re.I)
 ensure(title and SEASON in text(title[1]) and 'Mythic+' in text(title[1]),'season')
 words=slug.replace('/','-').split('-')
 ensure(all(x in text(title[1]).lower() for x in words),'spec')
 players=[]; seen=set()
 for block in re.findall(r'<a [^>]*top-ratings-item[^>]*>.+?</a>',s,re.S):
  detail=re.fullmatch(r'(\d+) (\S+) (.+?) \(([A-Z]+)\) .+? \| (.+?) \| (\d+) ilvl (\d+)',text(block))
  link=re.search(r'href="(/character/(eu|us|kr|tw)/[^"/]+/[^"/]+/pve)"',block)
  ensure(detail and link,'incomplete row')
  rank,name,realm,region,hero,level,rating=detail.groups()
  loc=unquote(link[1])
  ensure(loc not in seen and re.fullmatch(r'/character/(?:eu|us|kr|tw)/[\w\u0300-\u036f’\x27-]+/[\w\u0300-\u036f-]+/pve',loc),'profile')
  seen.add(loc)
  ensure(int(rank)==len(players)+1 and region==link[2].upper() and len(name)<=36 and len(realm)<80 and len(hero)<60,'identity')
  ensure(0<int(level)<1000 and 0<int(rating)<10000 and (not players or players[-1][3]>=int(rating)),'range')
  players.append([name,realm,region,int(rating),int(level),HEROES.get(hero,hero),quote(loc)])
 ensure(1<=len(players)<=50,'size')
 return dict(players=players)
def parse_gg(s,role):
 plain=text(re.sub('(?is)<(script|style|svg|noscript).*?</\\1>','',s))
 ensure(SEASON in plain and 'All Dungeons' in plain and 'Rankings #' in plain,'page')
 dt=re.search(r'Last updated ([A-Za-z]+ \d+, 20\d\d)',plain)
 week=re.search(r'Week (\d+)',plain)
 ensure(dt and week,'date')
 date=datetime.datetime.strptime(dt[1],'%B %d, %Y').date().isoformat()
 # Embedded JSON only. No page JavaScript is executed.
 records={}
 parts=re.findall(r'<script[^>]*>self\.__next_f\.push\((.+?)\)</script>',s,re.S)
 content=''.join(v[1] for frag in parts if len(v:=json.loads(frag))>1 and v[0]==1 and isinstance(v[1],str))
 for frag in re.findall(r'\{"classSlug":"[^"]+","specSlug":"[^"]+","wowClass":[^{}]+?\}',content):
  r=json.loads(frag)
  if r.get('encounterId') is not None or not r.get('maxKey'):continue
  key=r['classSlug']+'/'+r['specSlug']
  ensure(GROUPS[key]==role and 2<=r['maxKey']<=100,'role')
  avg=round(r['averageDps']);hps=round(r['averageHps']) if r.get('averageHps') else None
  ensure(avg>0 and (role!='healer' or hps and hps>0),'measurement')
  records[key]=[avg,hps,r['maxKey']]
 ensure(set(records)=={k for k in GROUPS if GROUPS[k]==role},'incomplete')
 return dict(records=records,date=date,week=int(week[1]))
class Direct(HTTPRedirectHandler):
 def redirect_request(self,*args):return None
def fetch(url):
 req=Request(url,headers={'Accept':'text/html','User-Agent':'AtlasPvE/1.0'})
 for attempt in range(2):
  try:
   with build_opener(Direct()).open(req,timeout=10) as result:
    ensure(result.status==200 and result.headers.get_content_type()=='text/html','response')
    content=result.read(2000001)
    ensure(len(content)<=2000000,'size')
    return content.decode('utf-8')
  except HTTPError as e:
   if e.code not in (502,503,504) or attempt: raise
  except (OSError,URLError,HTTPException):
   if attempt:raise
  time.sleep(1)
def collect(old,fixture=None):
 now=datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds').replace('+00:00','Z')
 data={'season':SEASON,'checkedAt':now,'murlok':{},'gg':{}}
 if old:ensure(old.get('season')==SEASON,'wrong season')
 def refresh(group,k):
  profile=group=='murlok'
  url=('https://murlok.io/'+k+'/m+' if profile else 'https://wow.gg/meta/mythic-plus/'+k)
  fn='m-'+str(SPECS.index(k)) if profile else 'mythic-plus-'+k
  prev=old.get(group,{}).get(k,{})
  try:
   body=(fixture/(fn+'.html')).read_text(encoding='utf-8') if fixture else fetch(url)
   new=(parse_murlok if profile else parse_gg)(body,k)
   if not profile:ensure(new['date']>=prev.get('date',''),'out-of-date sample')
   return {**new,'url':url,'ok':True,'at':now}
  except (ValueError,TypeError,KeyError,OSError,HTTPException,OverflowError) as err:
   print('::warning::',group,k,str(err)[:80])
   return {**prev,'url':url,'ok':False}
 jobs=[('murlok',k) for k in SPECS]+[('gg',r) for r in ['dps','tank','healer']]
 with concurrent.futures.ThreadPoolExecutor(4) as pool:
  future={job:pool.submit(refresh,*job) for job in jobs}
  for job in jobs:data[job[0]][job[1]]=future[job].result()
 data['players']=sum(len(p.get('players',[])) for p in data['murlok'].values())
 data['issues']=sum(not data[g][k]['ok'] for g,k in jobs)
 ensure(data['players']>0,'No player sample or cache available')
 return data
def main():
 a=argparse.ArgumentParser()
 a.add_argument('--output',type=Path,default=Path('atlas/assets/meta/rankings.json'))
 a.add_argument('--fixture',type=Path)
 opt=a.parse_args();target=opt.output
 d=collect(json.loads(target.read_text()) if target.exists() else {},opt.fixture)
 target.parent.mkdir(parents=True,exist_ok=True)
 with tempfile.NamedTemporaryFile('w',dir=target.parent,delete=False,encoding='utf-8') as f:
  json.dump(d,f,ensure_ascii=False,separators=(',',':'))
 os.chmod(f.name,0o644);os.replace(f.name,target)
 print('Atlas meta',d['players'],'player rows,',d['issues'],'fetch errors')
if __name__=='__main__':main()
