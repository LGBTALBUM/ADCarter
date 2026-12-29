import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {onRequest} from '../functions/api/v1/[[route]].js';
import {adDate,ccDate,today} from '../src/calendar.js';

const base='https://calendar.example';
const all=JSON.parse(await fs.readFile(new URL('../src/data.json',import.meta.url),'utf8'));
const env={ASSETS:{async fetch(request){
  const url=new URL(request.url);
  try{return new Response(await fs.readFile(new URL('../public'+url.pathname,import.meta.url),'utf8'))}
  catch{return new Response('Not found',{status:404})}
}}};
async function request(path,method='GET'){return onRequest({request:new Request(base+path,{method}),env})}
async function json(path,code=200){const result=await request(path);assert.equal(result.status,code);return result.json()}

test('all worksheet rows are unique in AD, CC54 and CC27 and contiguous',()=>{
  assert.equal(all.length,53692);
  assert.equal(adDate(all[0]),'1952-01-01');
  assert.equal(adDate(all.at(-1)),'2098-12-31');
  assert.equal(new Set(all.map(r=>adDate(r))).size,all.length);
  assert.equal(new Set(all.map(r=>ccDate(r))).size,all.length);
  assert.equal(new Set(all.map(r=>ccDate(r,'27')+'/'+r.I)).size,all.length);
  for(let i=1;i<all.length;i++)assert.equal(Date.parse(adDate(all[i]))-Date.parse(adDate(all[i-1])),86400000);
});
test('every generated shard contains the correct full set of rows',async()=>{
  for(const [dir,key] of [['ad','A'],['cc','E']]){
    const groups=new Map();
    for(const r of all){const year=Number(r[key]);if(!groups.has(year))groups.set(year,[]);groups.get(year).push(r)}
    for(const [year,rows] of groups){const result=await env.ASSETS.fetch(new Request(base+'/_calendar/'+dir+'/'+year+'.json'));assert.equal(result.status,200);assert.deepEqual(await result.json(),rows)}
  }
});
test('AD to CC and reverse, both date systems',async()=>{
  const a=await json('/api/v1/ad?date=2026-12-29');
  assert.equal(a.cc.date54,'10-09-52');assert.equal(a.cc.date27,'10-09-26');assert.equal(a.cc.part,'B');
  assert.deepEqual(await json('/api/v1/cc?date=10-09-52&system=54'),a);
  assert.deepEqual(await json('/api/v1/cc?date=10-09-26&system=27&part=B'),a);
});
test('negative years, range boundaries, special day and 55th/28th day',async()=>{
  for(const r of [all[0],all.at(-1),all.find(r=>r.I==='/'),all.find(r=>r.G==='55'),all.find(r=>r.H==='28'),all.find(r=>r.A==='2000'&&r.B==='2'&&r.C==='29')]){
    const a=await json('/api/v1/ad?date='+adDate(r));
    assert.deepEqual(await json('/api/v1/cc?date='+ccDate(r)),a);
    assert.deepEqual(await json('/api/v1/cc?date='+ccDate(r,'27')+'&system=27&part='+encodeURIComponent(r.I)),a);
  }
});
test('all Carter years including zero and padded negative and positive years',async()=>{
  for(const y of new Set(all.map(r=>r.E))){
    const r=all.find(r=>r.E===y);
    const a=await json('/api/v1/ad?date='+adDate(r));
    assert.deepEqual(await json('/api/v1/cc?date='+ccDate(r)),a);
    assert.deepEqual(await json('/api/v1/cc?date='+ccDate(r,'27')+'&system=27&part='+encodeURIComponent(r.I)),a);
  }
});
test('today, timezones, invalid parameters and methods',async()=>{
  const a=await json('/api/v1/today?tz=Asia%2FTaipei');
  assert.equal(a.ad.date,today());assert.equal(a.timezone,'Asia/Taipei');
  await json('/api/v1/today?tz=wrong',400);await json('/api/v1/ad?date=2026-02-30',400);
  await json('/api/v1/ad?date=2100-01-01',404);await json('/api/v1/cc?date=10-09-26&system=27',400);
  await json('/api/v1/cc?date=10-09-56',400);await json('/api/v1/nope',404);
  assert.equal((await request('/api/v1/today','POST')).status,405);
  assert.equal((await request('/api/v1/today','OPTIONS')).status,204);
  assert.equal((await request('/api/v1/today')).headers.get('Access-Control-Allow-Origin'),'*');
  assert.equal((await request('/api/v1/today')).headers.get('Cache-Control'),'no-store');
});
