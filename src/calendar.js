// Shared presentation and lookup helpers. The worksheet remains authoritative.
export const AD = ['A','B','C'];
export const CC54 = ['E','F','G'];
export const CC27 = ['E','F','H','I'];
export const pad = v => String(v).padStart(2,'0');
export const adDate = r => [r.A,pad(r.B),pad(r.C)].join('-');
export const ccDate = (r,system='54') => [r.E,pad(r.F),pad(system==='27'?r.H:r.G)].join('-');
export const formatCC = (r,system='54') => 'CC '+ccDate(r,system)+(system==='27'?' · '+(r.I==='/'?'特殊日':'Day '+r.I):'');
export function today(tz='Asia/Taipei', now=new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);
  return ['year','month','day'].map(k=>parts.find(p=>p.type===k).value).join('-');
}
export function toResult(r) {
  return {ad:{date:adDate(r),year:Number(r.A),month:Number(r.B),day:Number(r.C),weekday:Number(r.D)},cc:{year:Number(r.E),month:Number(r.F),day54:Number(r.G),day27:Number(r.H),part:r.I, date54:ccDate(r),date27:ccDate(r,'27')}};
}
export const range = {ad:{from:'1952-01-01',to:'2098-12-31'},cc:{from:'-47-08-09',to:'64-09-54'}};
