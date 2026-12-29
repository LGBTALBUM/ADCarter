import fs from 'node:fs';
import XLSX from 'xlsx';
import { adDate, ccDate } from '../src/calendar.js';

const workbook = XLSX.readFile('public/data.xlsx');
const sheet = workbook.Sheets[workbook.SheetNames[0]];
const cells = XLSX.utils.sheet_to_json(sheet,{header:1,defval:''});
for (const m of sheet['!merges'] || []) {
  const value = cells[m.s.r]?.[m.s.c] ?? '';
  for(let r=m.s.r;r<=m.e.r;r++) for(let c=m.s.c;c<=m.e.c;c++){
    cells[r] ||= [];
    if(cells[r][c]==='' || cells[r][c]==null) cells[r][c]=value;
  }
}
const keys='ABCDEFGHI'.split('');
const rows=[], ad=new Set(), cc54=new Set(), cc27=new Set();
let previous;
for(const [i,values] of cells.entries()){
  if(!values.slice(0,9).some(v=>String(v).trim())) continue;
  const r=Object.fromEntries(keys.map((k,j)=>[k,String(values[j]??'').trim()]));
  if(keys.some(k=>!r[k])) throw new Error('Incomplete calendar row '+(i+1));
  const d=adDate(r), t=Date.parse(d+'T00:00:00Z'), x=ccDate(r), y=ccDate(r,'27')+'/'+r.I;
  if(!Number.isFinite(t) || new Date(t).toISOString().slice(0,10)!==d || (previous!==undefined && t-previous!==86400000)) throw new Error('Non-contiguous Gregorian date '+d);
  if(ad.has(d)||cc54.has(x)||cc27.has(y)||!['A','B','/'].includes(r.I)) throw new Error('Duplicate or invalid Carter row '+d);
  ad.add(d);cc54.add(x);cc27.add(y);previous=t;rows.push(r);
}
if(!rows.length) throw new Error('No date data');
fs.writeFileSync('src/data.json',JSON.stringify(rows,null,2),'utf8');
const shards = new Map();
for(const r of rows) for(const [direction,year] of [['ad',r.A],['cc',r.E]]) {
  const path=direction+'/'+Number(year)+'.json';
  if(!shards.has(path)) shards.set(path,[]);
  shards.get(path).push(r);
}
// Remove only obsolete generated index files, never the source workbook.
for(const direction of ['ad','cc']){
  const dir='public/_calendar/'+direction;
  if(fs.existsSync(dir)) for(const file of fs.readdirSync(dir)){
    if(/^-?\d+\.json$/.test(file)&&!shards.has(direction+'/'+file)) fs.unlinkSync(dir+'/'+file);
  }
}
for(const [path,shard] of shards){
  const out='public/_calendar/'+path;
  fs.mkdirSync(out.slice(0,out.lastIndexOf('/')),{recursive:true});
  fs.writeFileSync(out,JSON.stringify(shard),'utf8');
}
console.log('Generated '+rows.length+' validated dates, '+shards.size+' year indexes.');
