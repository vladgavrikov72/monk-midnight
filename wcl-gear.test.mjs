import test from 'node:test';
import assert from 'node:assert/strict';
import {gearQuery, reportGear} from './wcl-gear.mjs';

const person = {name:'тестовый',realm:'howling-fjord',region:'eu'};
const ref = {code:'xY1234567',startTime:1780000000000};
const name = 'Тестовый';
function sample(modify) {
  const server = {slug:person.realm,name:'Ревущий фьорд',normalizedName:'Ревущийфьорд',region:{slug:'EU'}};
  const actor = {name,server:'Ревущийфьорд',combatantInfo:{gear:[
    {id:123,itemLevel:321,permanentEnchant:18,gems:[{id:21},{id:21}]},
    {id:124,itemLevel:308,temporaryEnchant:900,permanentEnchant:0}, {id:0,itemLevel:100}
  ]}};
  const other = {name,server:'Другой',combatantInfo:{gear:[{id:900,itemLevel:990}]}};
  const players = {healers:[actor],dps:[other],tanks:[]};
  const report = {...ref,visibility:'public',rankedCharacters:[{name,server,hidden:false}],
    playerDetails:{playerDetails:players}};
  const body = {data:{reportData:{report}}};
  modify?.({body,report,actor,players,server});
  return reportGear(body, person, ref);
}
test('one report variable, gear and visibility checks', () => {
  assert.deepEqual([...new Set(gearQuery.match(/\$\w+/g))],['$code']);
  assert.match(gearQuery,/playerDetails\(includeCombatantInfo:true\)/);
  assert.match(gearQuery,/visibility/);
});
test('only the right player, no inferred slots, no temporary enchant, repeated gems kept', () => {
  assert.deepEqual(sample(),{...ref, items:[
    {item_id:123,item_level:321,gems:[21,21],enchants:[18]},
    {item_id:124,item_level:308,gems:[],enchants:[]}
  ]});
});
test('null on partial GraphQL data, private, missing or different report', () => {
  assert.equal(reportGear(null,person,ref),null);
  for (const change of [
    x=>x.body.errors=[{}], x=>x.report.visibility='unlisted',x=>x.report.visibility='private',
    x=>x.report.code='Other123',x=>x.report.startTime++,x=>x.report.playerDetails=null
  ]) assert.equal(sample(change),null);
});
test('no hidden, ambiguous or unidentified players', () => {
  for (const change of [
    x=>x.report.rankedCharacters[0].hidden=true,x=>x.report.rankedCharacters=[],
    x=>x.server.region.slug='US', x=>x.server.slug='another', x=>x.actor.hidden=true,
    x=>x.players.tanks.push(x.actor), x=>x.actor.server='',x=>x.actor.name='Другой',
    x=>x.players.dps.push({name}),x=>x.actor.server='Другой'
  ]) assert.equal(sample(change),null);
});
test('reject invalid IDs and missing gear, retain only positive integers', () => {
  assert.equal(sample(x=>x.actor.combatantInfo=null),null);
  assert.equal(sample(x=>x.actor.combatantInfo.gear=[{id:0,itemLevel:30}]),null);
  const piece={id:123,itemLevel:321,gems:[null,{id:-1},{id:'12'},{id:42},{id:1.5}],
    permanentEnchant:Number.MAX_SAFE_INTEGER+1};
  assert.deepEqual(sample(x=>x.actor.combatantInfo.gear=[piece,{id:7,itemLevel:'130'}]).items,
    [{item_id:123,item_level:321,gems:[42],enchants:[]}]);
});
