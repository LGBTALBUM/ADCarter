import {today,toResult,range} from '../../../src/calendar.js';
const headers={'Content-Type':'application/json; charset=utf-8','Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, OPTIONS','Access-Control-Allow-Headers':'Content-Type','X-Content-Type-Options':'nosniff'};
const send=(body,status=200,cache='no-store')=>new Response(JSON.stringify(body),{status,headers:{...headers,'Cache-Control':cache}});
const err=(status,message)=>send({error:message},status);
export async function onRequest({request,env}){
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(request.method!=='GET')return new Response(JSON.stringify({error:'Method not allowed'}),{status:405,headers:{...headers,Allow:'GET, OPTIONS'}});
  const url=new URL(request.url), path=url.pathname.replace(/\/$/,'').split('/').pop();
  const q=url.searchParams;
  if(path==='v1')return send({name:'ADCarter',version:1,range, endpoints:['/api/v1/today?tz=Asia%2FTaipei','/api/v1/ad?date=2026-12-29','/api/v1/cc?date=10-09-52&system=54','/api/v1/cc?date=10-09-26&system=27&part=B']});
  if(!['today','ad','cc'].includes(path))return err(404,'Unknown endpoint');
  let date=q.get('date'), tz, system=q.get('system')||'54', part=q.get('part')?.toUpperCase();
  const direction=path==='cc'?'cc':'ad';
  if(path==='today'){
    tz=q.get('tz')||'Asia/Taipei';
    if(tz.length>100)return err(400,'Invalid IANA time zone');
    try{date=today(tz);}catch{return err(400,'Invalid IANA time zone');}
  }
  const match=typeof date==='string'&&(direction==='ad'?/^(\d{4})-(\d{1,2})-(\d{1,2})$/:/^(-?\d{1,3})-(\d{1,2})-(\d{1,2})$/).exec(date);
  if(!match)return err(400,'Use date=YYYY-MM-DD (negative years allowed for CC)');
  const [,y,m,d]=match, year=Number(y), month=Number(m), day=Number(d);
  if(direction==='ad'){
    const normalized=[y,String(month).padStart(2,'0'),String(day).padStart(2,'0')].join('-');
    const time=Date.parse(normalized+'T00:00:00Z');
    if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==normalized)return err(400,'Invalid Gregorian date');
    if(year<1952||year>2098)return err(404,'Date outside the available range');
  }else{
    if(!['54','27'].includes(system))return err(400,'system must be 54 or 27');
    if(month<1||month>9||day<1||day>(system==='27'?28:55))return err(400,'Invalid Carter date');
    if(system==='27'&&!['A','B','/'].includes(part))return err(400,'For system=27, part must be A, B, or / (special day)');
    if(system==='54'&&part!=null)return err(400,'part is only used with system=27');
    if(year< -47||year>64)return err(404,'Date outside the available range');
  }
  let result;
  try{
    const response=await env.ASSETS.fetch(new Request(new URL('/_calendar/'+direction+'/'+year+'.json',url.origin)));
    if(!response.ok)throw new Error('missing index');
    const rows=await response.json();
    result=rows.find(r=>direction==='ad'?Number(r.A)===year&&Number(r.B)===month&&Number(r.C)===day:Number(r.E)===year&&Number(r.F)===month&&Number(system==='27'?r.H:r.G)===day&&(system!=='27'||r.I===part));
  }catch{return err(503,'Calendar data temporarily unavailable');}
  if(!result)return err(404,'No matching date in the calendar');
  return send({...toResult(result),...(tz?{timezone:tz}:{})},200,path==='today'?'no-store':'public, max-age=3600');
}
