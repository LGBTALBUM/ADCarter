import {useMemo,useState,useEffect} from 'react';
import data from './data.json';
import {AD,CC54,CC27,adDate,formatCC,ccDate,today,range} from './calendar.js';
import './App.css';
import './cute-light.css';

const labels={A:'西元年',B:'月',C:'日',E:'CC 年',F:'月',G:'日（54 日制）',H:'日（27 日制）',I:'Day A / B'};
const parts={A:'Day A',B:'Day B','/':'特殊日 /'};
const days=['','星期一','星期二','星期三','星期四','星期五','星期六','星期日'];
const collator=new Intl.Collator('zh-Hant',{numeric:true});
const cmp=(a,b)=>a!==''&&b!==''&&Number.isFinite(Number(a))&&Number.isFinite(Number(b))?Number(a)-Number(b):collator.compare(a,b);
const selectValues=(rows,k)=>[...new Set(rows.map(r=>r[k]))].sort(cmp);
const pick=(row,cols)=>Object.fromEntries(cols.map(k=>[k,row?.[k]||'']));
function Field({col,value,choices,onChange}){
  return <label className="field"><span>{labels[col]}</span><select value={value||''} onChange={e=>onChange(col,e.target.value)}><option value="">請選擇</option>{choices.map(v=><option key={v} value={v}>{col==='I'?parts[v]:v}</option>)}</select></label>
}
function App(){
  const [direction,setDirection]=useState('ad');
  const [system,setSystem]=useState('54');
  const [values,setValues]=useState(()=>pick(data.find(r=>adDate(r)===today()),AD));
  const [theme,setTheme]=useState(()=>{try{return localStorage.getItem('adcarter-theme')||'dark'}catch{return 'dark'}});
  const [copied,setCopied]=useState(false);
  const cols=direction==='ad'?AD:system==='54'?CC54:CC27;
  const options=useMemo(()=>Object.fromEntries(cols.map((k,i)=>[k,selectValues(data.filter(r=>cols.slice(0,i).every(c=>!values[c]||r[c]===values[c])),k)])),[cols,values]);
  const matches=useMemo(()=>data.filter(r=>cols.every(k=>!values[k]||r[k]===values[k])),[cols,values]);
  const row=matches.length===1?matches[0]:null;
  const apiPath=row?(direction==='ad'?'/api/v1/ad?date='+adDate(row):'/api/v1/cc?date='+ccDate(row,system)+'&system='+system+(system==='27'?'&part='+encodeURIComponent(row.I):'')):'/api/v1/today';
  useEffect(()=>{document.documentElement.dataset.theme=theme;try{localStorage.setItem('adcarter-theme',theme)}catch{/* unavailable */}},[theme]);
  function change(col,v){setCopied(false);setValues(prev=>{const next={...prev,[col]:v};for(const k of cols.slice(cols.indexOf(col)+1))next[k]='';return next;});}
  function switchDirection(next){if(next===direction)return;setDirection(next);setValues(pick(row,next==='ad'?AD:system==='54'?CC54:CC27));setCopied(false);}
  function switchSystem(next){if(next===system)return;setSystem(next);if(direction==='cc')setValues(row?pick(row,next==='54'?CC54:CC27):{});setCopied(false);}
  function setToday(){setDirection('ad');setValues(pick(data.find(r=>adDate(r)===today()),AD));setCopied(false);}
  async function copy(){try{await navigator.clipboard.writeText(location.origin+apiPath);setCopied(true)}catch{setCopied(false)}}
  return <>
    <header className="wrap header"><a className="brand" href="/" aria-label="ADCarter 首頁">AC</a><nav aria-label="主要導覽"><a href="https://msarina.moe/">Misaka Sarina</a><a href="#api">API</a><a href="/legacy/">Legacy</a><label className="theme"><span>THEME</span><select aria-label="顯示主題" value={theme} onChange={e=>setTheme(e.target.value)}><option value="dark">Dark</option><option value="light">Light · Cute</option></select></label></nav></header>
    <main className="wrap">
      <section className="hero"><div><p className="eyebrow">TIME / MEMORY / ARCHIVE</p><h1>ADCarter<span>.</span></h1><p className="lead">在兩種時間之間，找到同一天。</p><p className="muted">西元曆法與 Carter 曆法的雙向日期轉換。以原始曆法資料表為準，探索時間的另一種寫法。</p><div className="metadata"><span>AD ↔ CC</span><span>{data.length.toLocaleString('zh-TW')} DAYS</span><span>1952 — 2098</span></div></div><div className="orb" aria-hidden="true">{theme === 'light' ? <img className="cute-mascot" src="/cute-mascot.jpg" width="1024" height="1024" alt="" /> : <div className="ring"><span>AD</span><span>CC</span><i></i><b>↔</b></div>}<small>CALENDAR / 01</small></div></section>
      <section className="card converter" aria-labelledby="converter-title"><div className="sectionhead"><div><p className="eyebrow">01 / CONVERTER</p><h2 id="converter-title">日期轉換</h2></div><div className="actions"><button className="primary" onClick={setToday}>今天 · UTC+8</button><button onClick={()=>{setValues({});setCopied(false)}}>清空</button></div></div>
        <div className="segments" role="group" aria-label="轉換方向"><button aria-pressed={direction==='ad'} onClick={()=>switchDirection('ad')}>西元 → CC</button><button aria-pressed={direction==='cc'} onClick={()=>switchDirection('cc')}>CC → 西元</button></div>
        {direction==='cc'&&<div className="segments small" role="group" aria-label="CC 日期制式"><button aria-pressed={system==='54'} onClick={()=>switchSystem('54')}>54 日制</button><button aria-pressed={system==='27'} onClick={()=>switchSystem('27')}>27 日制</button></div>}
        <div className="fields">{cols.map(k=><Field key={k} col={k} value={values[k]} choices={options[k]} onChange={change}/>)}</div>
        <div className="status" aria-live="polite">{matches.length===1?'已找到唯一對應日期':matches.length.toLocaleString('zh-TW')+' 筆符合資料，請繼續選擇日期'}</div>
        <div className="result" aria-live="polite"><article><p className="eyebrow">GREGORIAN / AD</p><strong>{row?adDate(row):'—'}</strong><p>{row?days[Number(row.D)]:'西元曆法'}</p></article><div className="arrow" aria-hidden="true">↔</div><article><p className="eyebrow">CARTER / CC</p><strong>{row?formatCC(row):'—'}</strong><p>{row?formatCC(row,'27'):'54 日制 / 27 日制'}</p></article></div>
        <p className="range">資料範圍：AD {range.ad.from} ～ {range.ad.to} · CC {range.cc.from} ～ {range.cc.to}（54 日制）</p>
      </section>
      <section className="card api" id="api"><div className="sectionhead"><div><p className="eyebrow">02 / OPEN INTERFACE</p><h2>Calendar API</h2></div><a className="pill" href="/api/v1">API 索引 ↗</a></div><p className="muted">以 JSON 查詢任意支援日期，或指定時區取得今日的雙向日期。無需 API Key。</p><div className="code"><code>GET {apiPath}</code><button onClick={copy}>{copied?'已複製':'複製網址'}</button><a href={apiPath} target="_blank" rel="noreferrer">開啟 ↗</a></div><div className="examples"><a href="/api/v1/today">今日 / today ↗</a><a href="/api/v1/ad?date=2026-12-29">AD → CC ↗</a><a href="/api/v1/cc?date=10-09-52&system=54">CC → AD ↗</a></div></section>
    </main><footer className="wrap footer"><span>ADCARTER @ SIACONE ART · TIME / MEMORY / ARCHIVE</span><div><a href="https://github.com/LGBTALBUM/ADCarter">GitHub</a> · <a href="/legacy/">舊版工具</a></div></footer>
  </>
}
export default App;
