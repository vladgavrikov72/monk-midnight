'use strict';
(() => {
const norm=s=>s.toLowerCase().replaceAll('’',"'");const m=new Map((window.ATLAS_ENCOUNTER_EXTRA||[]).map(b=>[norm(b.boss),b]));const names={warrior:'Воин',paladin:'Паладин',hunter:'Охотник',rogue:'Разбойник',priest:'Жрец',shaman:'Шаман',mage:'Маг',warlock:'Чернокнижник',monk:'Монах',druid:'Друид','death-knight':'Рыцарь смерти','demon-hunter':'Охотник на демонов',evoker:'Пробудитель'};const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function icon(row){return row.icon&&/^[a-z0-9_-]+$/i.test(row.icon)?'<span class="enc-icon"><img alt="" loading="lazy" width="40" height="40" data-icon-slug="'+e(row.icon)+'" src="'+(row.localIcon?'assets/encounter-icons/':(/^\d+$/.test(row.icon)?'https://render.worldofwarcraft.com/eu/icons/56/':'https://render.worldofwarcraft.com/us/icons/56/'))+e(row.icon)+'.jpg"></span>':'<span class="enc-icon enc-icon-pending" aria-label="Игровая иконка ещё не сверена">♢</span>'}
function link(row,type){if(row.idType==='decor'&&typeof row.source==='string'&&row.source.startsWith('https://www.wowhead.com/ru/decor/'))return '<a class="wow-link wow-game-link localized-explicit" data-name="'+e(row.name)+'" data-desc="'+e(row.desc)+'" data-search="false" href="'+e(row.source)+'" target="_blank" rel="noopener noreferrer" title="'+e(row.name)+' · на Wowhead">'+e(row.name)+'</a>';let valid=Number.isInteger(row.id)&&row.id>0;let href=valid?'https://www.wowhead.com/ru/'+type+'='+row.id:'https://www.wowhead.com/ru/search?q='+encodeURIComponent(row.name);let data=valid?' data-wowhead="'+type+'='+row.id+'&amp;domain=ru"'+(!row.icon?' data-wh-icon-size="medium"':''):'';return '<a class="wow-link wow-game-link localized-explicit" data-name="'+e(row.name)+'" data-desc="'+e(row.desc||row.note||'')+'" data-search="'+(!valid)+'"'+data+' href="'+href+'" target="_blank" rel="noopener noreferrer" title="'+e(row.name)+' · на Wowhead">'+e(row.name)+'</a>'}
function editorial(row){return row.editorialName?'<span class="editorial-name">Ред. перевод</span>':''}
document.addEventListener('error',ev=>{let img=ev.target;if(!(img instanceof HTMLImageElement)||!img.dataset.iconSlug)return;if(!img.dataset.retried){img.dataset.retried='1';img.src='https://wow.zamimg.com/images/wow/icons/large/'+img.dataset.iconSlug+'.jpg';}else{img.hidden=true;img.parentElement?.classList.add('enc-icon-pending');img.parentElement?.setAttribute('aria-label','Иконка не загрузилась');img.parentElement?.append('♢')}},true);
window.atlasBossName=function(boss){let b=m.get(norm(boss));let ru=(window.ATLAS_LOCAL?.enc||[]).find(r=>norm(r[0])===norm(boss))?.[1];return b?.bossRu||ru||boss};
const byId={"62":"mage/arcane","63":"mage/fire","64":"mage/frost","65":"paladin/holy","66":"paladin/protection","70":"paladin/retribution","71":"warrior/arms","72":"warrior/fury","73":"warrior/protection","102":"druid/balance","103":"druid/feral","104":"druid/guardian","105":"druid/restoration","250":"death-knight/blood","251":"death-knight/frost","252":"death-knight/unholy","253":"hunter/beast-mastery","254":"hunter/marksmanship","255":"hunter/survival","256":"priest/discipline","257":"priest/holy","258":"priest/shadow","259":"rogue/assassination","260":"rogue/outlaw","261":"rogue/subtlety","262":"shaman/elemental","263":"shaman/enhancement","264":"shaman/restoration","265":"warlock/affliction","266":"warlock/demonology","267":"warlock/destruction","268":"monk/brewmaster","269":"monk/windwalker","270":"monk/mistweaver","577":"demon-hunter/havoc","581":"demon-hunter/vengeance","1467":"evoker/devastation","1468":"evoker/preservation","1473":"evoker/augmentation","1480":"demon-hunter/devourer"},groups=[[[158366,159288,159459,162544,193763,251132,251136,251142,251148,251173,251190,251194,251234,252258,268248,268249,268250,268251,268252,268253,268265,268266,270909,273781,273792,281029],[62,63,64,65,66,70,71,72,73,102,103,104,105,250,251,252,253,254,255,256,257,258,259,260,261,262,263,264,265,266,267,268,269,270,577,581,1467,1468,1473,1480],"all"],[[158367,193762,250229,250238,270163,273795],[66,70,71,72,73,250,251,252],"direct"],[[158368,250224,270161,270170,273794],[62,63,64,102,258,262,265,266,267,1467,1473,1480],"direct"],[[158369,268210],[65,102,105,256,257,258,262,264,270,1467,1468,1473],"rule"],[[158370,159642,251149,251192,268215,273783],[103,104,255,268,269],"rule"],[[158373,251195,251218,268202,268208],[66,73,251],"rule"],[[158374,270166],[103,253,254,255,259,260,261,263,269,577],"direct"],[[158714],[255,260,268,269,577,581],"rule"],[[159136,193756,251128,251180,268204,268264,271093,275070],[255,259,261],"rule"],[[159137,251225,268203,271092,273778],[62,63,64,102,105,256,257,258,262,264,265,266,267,1467,1468,1473,1480],"rule"],[[159234,159243,159247,159255,159259,159263,193691,193750,239031,239032,239045,239047,251127,251129,251137,251139,251147,251154,251160,251185,251188,251199,251222,251227,251232,268218,268228,268236,268241,268242,268243,268255,268257,271874,273773,273785,273786,281235],[62,63,64,256,257,258,265,266,267],"rule"],[[159300,159301,159304,159312,159313,159317,159327,159329,159337,193751,193758,193764,239033,239048,251124,251130,251135,251140,251146,251153,251159,251183,251189,251198,251223,251226,251235,268219,268225,268227,268234,268235,268240,268246,268256,268261,271875,273774,273791,281236],[102,103,104,105,259,260,261,268,269,270,577,581,1480],"rule"],[[159371,159375,159380,159388,160213,193752,193759,193765,239034,239035,239046,239049,251125,251131,251141,251145,251152,251155,251158,251165,251184,251200,251220,251228,251233,268216,268223,268230,268231,268233,268237,268254,268258,271876,273775,273789,281238],[253,254,255,262,263,264,1467,1468,1473],"rule"],[[159409,159412,159413,159418,159425,159435,159437,159442,193728,193753,239036,239037,239050,239051,251126,251133,251138,251144,251151,251182,251193,251197,251214,251221,251229,268220,268222,268224,268229,268239,268245,268259,268260,271878,273776,273777,273787,281239],[65,66,70,71,72,73,250,251,252],"rule"],[[159617],[103,104,253,254,255,259,260,261,263,268,269,577,581],"direct"],[[159618,250243,250244,250245,270160,270174,280617],[66,73,104,250,268,581],"direct"],[[159636,193761,251123,251156,268205],[62,63,64,102,105,256,257,258,262,264,265,266,267,270,1467,1468,1473],"rule"],[[159637,159643,251187,268200,268207,271680,273784],[253,254],"rule"],[[159644,193755,251134,251181,251230,268198,268214,273782,280799],[70,71,72,250,251,252],"rule"],[[159645,193767,268206],[260,263,268,269],"rule"],[[159664,193754,251150,251196,268196,268262],[65,66,73,262,264],"rule"],[[159667,193766,251191,268197,268263,271681,273779],[62,63,64,102,105,256,257,258,265,266,267,270,1467,1468,1473],"rule"],[[160216,268211,281056],[62,63,64,65,265,266,267,270,1467,1468,1473,1480],"rule"],[[193748,250248,250254,250255,270162,270171,280835],[65,105,256,257,264,270,1468],"direct"],[[193757,270164,273796],[62,63,64,65,66,70,71,72,73,102,103,104,105,250,251,252,253,254,255,256,257,258,259,260,261,262,263,264,265,266,267,268,269,270,577,581,1467,1468,1473,1480],"rule"],[[250214,250215],[62,63,64,65,102,103,104,105,253,254,255,256,257,258,259,260,261,262,263,264,265,266,267,268,269,270,577,581,1467,1468,1473,1480],"rule"],[[250225],[103,104,253,254,255,259,260,261,263,268,269,577,581],"rule"],[[250228],[66,70,71,72,73,103,104,250,251,252,253,254,255,259,260,261,263,268,269,577,581],"rule"],[[250259,270168,281215],[62,63,64,70,71,72,102,103,251,252,253,254,255,258,259,260,261,262,263,265,266,267,269,577,1467,1473,1480],"direct"],[[251143,251186,270930],[260,263,268,269,577,581],"rule"],[[251224],[255,260,263,268,269,577,581],"rule"],[[251231,268201,273793],[577,581,1480],"rule"],[[268209],[66,73,251,255,260,263,268,269,577,581],"rule"],[[268213],[70,71,72,250,251,252,255],"direct"],[[270165,270173,270175],[66,70,71,72,73,103,104,250,251,252,253,254,255,259,260,261,263,268,269,577,581],"direct"],[[270169,273649],[62,63,64,65,102,105,256,257,258,262,264,265,266,267,270,1467,1468,1473,1480],"direct"],[[270910,270914,270918,270922,270926],[62,63,64,256,257,258,265,266,267],"direct"],[[270911,270915,270919,270923,270927],[102,103,104,105,259,260,261,268,269,270,577,581,1480],"direct"],[[270912,270916,270920,270924,270928],[253,254,255,262,263,264,1467,1468,1473],"direct"],[[270913,270917,270921,270925,270929],[65,66,70,71,72,73,250,251,252],"direct"],[[273780],[65,262,264,270,1467,1468,1473,1480],"rule"],[[273797],[70,71,72,103,251,252,253,254,255,259,260,261,263,269,577],"direct"]],focus={"heal":[265773,265910,266231,266238,266512,266923,266951,267027,267077,267273,267494,267618,267626,267763,268586,269231,274006,372808,372858,372860,373593,373680,381512,381516,381602,381862,384823,474478,1201553,1216945,1222642,1222692,1222795,1226031,1228198,1230298,1234681,1234753,1234846,1235125,1235548,1235564,1235640,1235656,1235751,1236709,1237073,1237166,1239821,1241058,1241067,1245593,1247377,1247685,1255577,1262253,1262497,1263597,1263983,1265412,1272265,1276586,1277025,1277027,1282770,1282892,1283164,1283489,1284033,1284110,1284251,1284257,1284458,1284471,1284590,1285681,1285732,1286921,1287265,1287426,1288049,1288232,1288235,1288428,1288455,1289109,1289855,1289993,1290336,1290516,1290797,1291618,1291930,1291933,1292035,1295173,1295229,1295449,1295455,1295854,1296069,1296092,1297017,1297624,1297792,1297797,1298367,1298381,1298683,1298949,1299189,1299680,1299941,1300227,1300259,1300714,1300803,1300876,1300877,1300894,1301110,1301199,1301350,1301413,1301479,1301511,1302158,1302296,1302319,1302333,1302616,1302705,1302826,1302895,1303260,1303327,1303406,1303490,1304012,1304040,1304045,1304046,1304948,1305233,1305427,1305428,1305618,1305959,1307915,1308675,1311923,1311987,1312848],"tank":[264206,265910,266237,266238,268586,372808,372858,372860,372863,373017,373046,373593,381512,381525,473898,474197,474408,1217384,1222642,1222721,1222795,1230298,1234021,1234314,1234753,1234782,1235072,1235129,1235564,1235656,1241058,1241067,1247685,1253811,1261776,1262497,1272265,1277002,1277025,1277027,1282892,1283164,1284034,1284103,1284110,1284458,1284494,1284503,1286620,1287036,1287265,1288428,1288538,1289205,1290193,1290531,1290797,1291930,1292035,1294293,1295854,1296967,1297017,1297646,1297792,1297797,1298221,1298367,1298381,1298683,1298949,1299053,1299680,1299940,1300044,1300714,1300803,1301350,1302296,1302884,1302951,1303260,1303267,1303372,1303523,1304930,1304948,1305008,1305233,1307765,1308556,1308873,1311923,1312146,1313355,1318467,1318472]};

// Role labels are tactical notes. Gear uses the retail 12.1.7.71586
// ItemSpecOverride first, then ItemSpec, item subclass and primary stats.
const roar=m.get('ikuzz the light hunter'),wave=roar?.spells.find(x=>x.id===1236709);
if(wave){
 wave.desc='Рёв наносит всей группе урон волнами. Заранее подготовь массовое лечение, особенно во время «Светового бешенства».';
 roar.source.push('https://www.method.gg/guides/dungeons/the-blinding-vale')
}
const eligibility=new Map();
for(const [ids,known,kind] of groups){
 const set=known.map(k=>byId[k]);
 for(const id of ids)eligibility.set(id,{set,kind})
}
const roleNames={all:'Все роли',heal:'Лекарь',tank:'Танк',dps:'Боец',support:'Поддержка'};
const roleOf=s=>({melee:'dps',ranged:'dps'})[s.role]||s.role;
const keyOf=s=>s.cls+'/'+s.id;
const allSpecs=window.SPECS||[];
const bySpec=new Map(allSpecs.map(s=>[keyOf(s),s]));
const unique=values=>[...new Set(values)];
const cardId=name=>'enc-'+norm(name).replace(/[^a-z0-9]+/g,'-');
const title=name=>window.atlasBossName(name);
const option=(id,name,chosen)=>'<option value="'+e(id)+'"'+(id===chosen?' selected':'')+'>'+e(name)+'</option>';
const get=(k,def='')=>{try{return localStorage.getItem('atlas-'+k)||def}catch{return def}};
const store=(k,v)=>{try{localStorage.setItem('atlas-'+k,v)}catch{}};
const grades={BiS:7,S:6,A:5,B:4,C:3};
const gradeRank=(row,spec)=>Math.max(0,...(row.tiers||[]).filter(t=>t.spec===spec).map(t=>grades[t.grade]||0));
const journalLink=(url,t)=>'<a class="sources" href="'+e(url)+'" target="_blank" rel="noopener noreferrer">'+e(t)+'</a>';
const roleBadge=role=>'<span class="enc-badge enc-badge-'+role+'"><svg viewBox="0 0 18 18" width="15" height="15" aria-hidden="true">'+(role==='heal'?'<path fill="currentColor" d="M6.5 2h5v4.5H16v5h-4.5V16h-5v-4.5H2v-5h4.5Z"/>':'<path d="M9 2 15 4v4c0 3-2.2 6.1-6 8-3.8-1.9-6-5-6-8V4Z" fill="none" stroke="currentColor" stroke-width="1.8"/>')+'</svg>'+roleNames[role]+'</span>';
function ability(sp,active){
 const tags=['heal','tank'].filter(k=>focus[k].includes(sp.id));
 const emphasized=tags.includes(active);
 return '<li class="enc-spell'+(emphasized?' enc-important':'')+'" data-spell-id="'+sp.id+'" data-roles="'+tags.join(' ')+'">'+icon(sp)+'<div class="enc-spell-text"><div class="enc-name">'+link(sp,'spell')+tags.map(roleBadge).join('')+editorial(sp)+'</div><p>'+e(sp.desc)+'</p></div></li>'
}
const extraList=(items,type)=>'<ul class="enc-spells">'+items.map(n=>'<li class="enc-spell">'+(n.icon?icon(n):'')+'<div>'+link(n,n.type||type)+editorial(n)+'<p>'+e(n.desc)+'</p></div></li>').join('')+'</ul>';
function lootRow(item,spec){
 const allowed=eligibility.get(item.id);
 const fitted=allowed?.set.map(k=>bySpec.get(k)).filter(Boolean)||[];
 const cls=unique(fitted.map(s=>s.cls)),roles=unique(fitted.map(roleOf));
 const label={direct:'По списку специализаций',rule:'По типу и характеристикам',all:'Все специализации'}[allowed?.kind]||'Уточняется';
 const tier=(item.tiers||[]).filter(t=>t.spec===spec).map(t=>'<span class="loot-rating"><strong class="tier-badge localized-explicit">'+e(t.grade)+'</strong>'+journalLink(t.source,t.mode+' · '+t.patch+' · '+(t.author||'Источник'))+'</span>').join('');
 const namesBySpec=cls.map(id=>'<div><b>'+e(names[id])+'</b> · '+fitted.filter(s=>s.cls===id).map(s=>e(s.name)).join(', ')+'</div>').join('');
 return '<li class="loot-row" data-item-id="'+item.id+'"><div class="loot-main">'+icon(item)+'<div>'+link(item,'item')+editorial(item)+'<span class="loot-slot">'+e(item.slot)+' · '+(roles.length===4?'Все роли':roles.map(r=>roleNames[r]).join(' / '))+'</span></div></div><p>'+e((item.note||'').replace(/^Характеристики: /,'').replace(/[\[\]]/g,'').replace(/^./,s=>s.toUpperCase()))+'</p>'+tier+'<div class="loot-eligibility">'+(allowed?.kind==='all'?label:'<details><summary>'+label+' · '+fitted.length+' из '+allSpecs.length+'</summary><div class="jr-fit-list">'+namesBySpec+'</div></details>')+'</div></li>'
}
function evidence(row,section){
 const raidbots='https://www.raidbots.com/developers',db='https://wago.tools/db2/';
 const proof=section==='loot'?'<p>Списки специализаций из игровых данных имеют приоритет. Для остальных вещей учитываем тип брони, оружие и основную характеристику. Применимость по этим правилам не гарантирует выдачу в конкретном режиме. Оценки силы показываются для выбранной специализации со ссылкой на автора.</p><div>'+journalLink(raidbots,'Данные Raidbots')+' · '+['ItemSpec','ItemSpecOverride'].map(t=>journalLink(db+t+'?build=12.1.7.71586',t)).join(' · ')+'</div>':'<p>Зелёный крест отмечает задачи лекаря, синий щит — танка. Одна способность может требовать действий обеих ролей. В списке сохранены и общие механики.</p>';
 return '<details class="enc-proof"><summary>Источники и проверка</summary>'+proof+'<p>Представлены сверенные записи журнала. Уточняй детали сложности по ссылкам. Часть названий переведена редакцией.</p>'+unique((row.source||[]).filter(u=>typeof u==='string'&&u.startsWith('https://'))).map((u,i)=>journalLink(u,'Источник '+(i+1))).join(' · ')+'</details>'
}
function availableItems(row,state){
 const keys=new Set(allSpecs.filter(s=>(!state.cls||s.cls===state.cls)&&(!state.spec||keyOf(s)===state.spec)&&(state.role==='all'||roleOf(s)===state.role)).map(keyOf));
 const items=(row.loot||[]).filter(item=>!state.filtered||eligibility.get(item.id)?.set.some(k=>keys.has(k)));
 return items.sort((a,b)=>gradeRank(b,state.spec)-gradeRank(a,state.spec))
}
function panels(row,entry,state,items){
 const {section}=state;
 if(section==='video')return '<div class="jr-movies">'+(window.AtlasVideos?.render(entry.video,state.role)||'<p class="small-info">Для этой встречи видео пока нет.</p>')+'</div>';
 if(section==='loot'){
  const extra=!state.filtered&&row.extras?.length?'<details class="enc-proof"><summary>Другие награды · '+row.extras.length+'</summary>'+extraList(row.extras,'item')+'</details>':'';
  return '<div class="enc-detail"><div class="enc-detail-heading loot-heading"><span>Добыча</span><small>'+items.length+' из '+row.loot.length+'</small></div>'+
   (entry.key?'<p class="loot-explain">В М+ награду получают из общего сундука после прохождения подземелья. Здесь показана часть таблицы выбранного босса.</p>':'')+
   (items.length?'<ul class="enc-loot">'+items.map(t=>lootRow(t,state.spec)).join('')+'</ul>':'<div class="jr-empty"><h4>Нет подходящей экипировки</h4><p>Для выбранных условий в таблице босса нет совпадений.</p><button class="btn secondary" type="button" data-enc-reset>Показать всю добычу</button></div>')+extra+evidence(row,section)+'</div>'
 }
 const b=entry.data,ri={heal:3,tank:4,dps:5,support:5}[state.role];
 const cue=ri?'<div class="role-cue"><b>'+roleNames[state.role]+'</b> · '+e(b[ri+(entry.key?2:0)])+'</div>':'';
 const intro=entry.key?'<details class="jr-dungeon"><summary>Советы по всему подземелью</summary><p>'+e(b[4])+'</p>'+cue+'</details>':'<div class="jr-intro"><p><b>'+e(b[1])+'</b></p><p>'+e(b[2])+'</p>'+cue+'</div>';
 return '<div class="enc-detail">'+intro+'<div class="enc-detail-heading"><span>Способности босса</span><small>'+row.spells.length+'</small></div><ul class="enc-spells">'+row.spells.map(sp=>ability(sp,state.role)).join('')+'</ul>'+
   (row.adds?.length?'<div class="enc-detail-heading"><span>Призванные противники</span></div>'+extraList(row.adds,'npc'):'')+evidence(row,section)+'</div>'
}
function entries(tab){
 if(tab==='raid')return encounterRaid.map((b,i)=>({name:b[0],instance:i===8?'Освобождение Кит’икса':'Отравленная бездна',index:i===8?1:0,video:i,key:false,data:b}));
 return encounterKeys.flatMap((b,i)=>b[3].map(name=>({name,instance:b[0],index:i,video:i+9,key:true,data:b})))
}
function mount(root,selected,routeRole){
 const host=root.querySelector('#battleJournal');
 const previous=bySpec.get(get('loot-spec'));
 const initial=selected||(!routeRole&&previous);
 const state={tab:'raid',section:'abilities',last:{raid:'',keys:''},role:initial?roleOf(initial):({melee:'dps',ranged:'dps',support:'support',tank:'tank',heal:'heal',dps:'dps'})[routeRole]||'all',cls:initial?.cls||(Object.hasOwn(names,routeRole)?routeRole:''),spec:initial?keyOf(initial):''};
 const list=()=>entries(state.tab);
 const setBoss=name=>state.last[state.tab]=cardId(name);
 function draw(focusId){
  const key=state.tab==='keys',rows=list(),entry=rows.find(x=>cardId(x.name)===state.last[state.tab])||rows[0];
  setBoss(entry.name);
  const id=cardId(entry.name),row=m.get(norm(entry.name)),b=entry.data,frames=unique(rows.map(t=>t.instance));
  const instances=frames.map((t,i)=>option(String(i),t,String(entry.index))).join('');
  const bosses=frames.map(t=>'<optgroup label="'+e(t)+'">'+rows.filter(r=>r.instance===t).map(r=>option(cardId(r.name),title(r.name),id)).join('')+'</optgroup>').join('');
  const tabs=[['abilities','Способности','encJumpMechanic'],['loot','Добыча','encJumpLoot'],['video',key?'Видео и маршруты':'Видео','encJumpVideo']];
  const classList=option('','Все классы',state.cls)+Object.entries(names).map(([v,n])=>option(v,n,state.cls)).join('');
  const specList=option('','Все специализации',state.spec)+allSpecs.filter(s=>!state.cls||s.cls===state.cls).map(s=>option(keyOf(s),(state.cls?'':s.className+' · ')+s.name,state.spec)).join('');
  state.filtered=!!(state.cls||state.spec||state.role!=='all');
  const items=availableItems(row,state);
  const nav='<div class="jr-nav"><div class="jr-modes" role="group" aria-label="Режим боя">'+[['raid','Рейд'],['keys','Ключи М+']].map(([v,n])=>'<button id="mode-'+v+'" type="button" data-enc-tab="'+v+'" aria-pressed="'+(state.tab===v)+'">'+n+'</button>').join('')+'</div>'+
    '<label for="encDungeon">'+(key?'Подземелье':'Рейд')+'<select id="encDungeon" class="plan-field">'+instances+'</select></label>'+
    '<label for="encJump">Босс<select id="encJump" class="plan-field">'+bosses+'</select></label></div>';
  const filter='<div class="jr-filter"><label for="lootClass">Класс<select class="plan-field" id="lootClass">'+classList+'</select></label>'+
    '<label for="lootSpec">Специализация<select id="lootSpec" class="plan-field">'+specList+'</select></label>'+
    '<div class="jr-roles" role="group" aria-label="Роль">'+Object.entries(roleNames).map(([v,label])=>'<button type="button" id="role-'+v+'" data-enc-role="'+v+'" aria-pressed="'+(state.role===v)+'">'+label+'</button>').join('')+'</div>'+
    '<button type="button" class="jr-clear" data-enc-reset '+(state.filtered?'':'disabled')+'>Сбросить</button></div>';
  host.innerHTML=nav+'<article id="'+id+'" class="panel jr-fight"><div class="jr-heading"><div><div class="mode-label">'+e(entry.instance)+'</div><h3>'+e(title(entry.name))+'</h3></div><p id="encCount" aria-live="polite">Способности '+row.spells.length+' · предметы '+items.length+' из '+row.loot.length+'</p></div>'+
   '<div class="jr-tabs" role="group" aria-label="Разделы босса">'+tabs.map(([v,n,f])=>'<button type="button" id="'+f+'" data-enc-section="'+v+'" aria-controls="encRows" aria-pressed="'+(state.section===v)+'">'+n+'</button>').join('')+'</div>'+
   (state.section==='video'?'':filter)+'<div id="encRows">'+panels(row,entry,state,items)+'</div>'+
   '<footer class="jr-end">'+journalLink(key?'https://www.wowhead.com/ru/dungeon-journal/'+b[2]:b[6].replace('www.wowhead.com/','www.wowhead.com/ru/'),key?'Журнал подземелья':'Журнал боя')+
   '<button class="jump-top" type="button" data-jump-top>К выбору босса</button><button type="button" class="btn secondary" data-plan-add="'+e(title(entry.name)+(key?' · '+b[0]:' · '+b[1]))+'">В мой план</button></footer></article>';
  if(focusId)host.querySelector('#'+focusId)?.focus({preventScroll:true})
 }
 function persist(){store('loot-spec',state.spec)}
 host.addEventListener('change',ev=>{
  const {id,value}=ev.target;
  if(id==='lootClass'){state.cls=value;state.spec='';persist()}
  else if(id==='lootSpec'){
   state.spec=value;const s=bySpec.get(value);
   if(s){state.cls=s.cls;state.role=roleOf(s)}
   persist()
  }else if(id==='encJump')state.last[state.tab]=value;
  else if(id==='encDungeon')setBoss(list().find(x=>x.index===Number(value)).name);
  else return;
  draw(id)
 });
 host.addEventListener('click',ev=>{
  const b=ev.target.closest('button');
  if(!b)return;
  const d=b.dataset;
  if(d.encTab)state.tab=d.encTab;
  else if(d.encSection)state.section=d.encSection;
  else if(d.encRole){
   state.role=d.encRole;const s=bySpec.get(state.spec);
   if(s&&roleOf(s)!==state.role){state.spec='';persist()}
  }else if('encReset' in d){state.cls='';state.spec='';state.role='all';persist();draw('lootClass');return}
  else if('jumpTop' in d){host.scrollIntoView({block:'start',behavior:'instant'});host.querySelector('#encJump').focus({preventScroll:true});return}
  else return;
  draw(b.id)
 });
 draw()
}
window.AtlasJournal=Object.freeze({mount});
})();
