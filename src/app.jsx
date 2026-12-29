import React,{useState,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {states,levels,teams,open,reports,hotspots} from './core.mjs'
import {team,login,board,change,submit,forecast,reset} from './store.mjs'
import {Dialog,Form,Action} from './Forms.jsx'
import './style.css'
const stamp=t=>new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
const code=r=>'CR-'+r.id.split('-')[r.id.startsWith('sample')?1:0].toUpperCase()
function Badge({r}){return <span className={'badge b'+states.indexOf(r.status)}>{r.status}</span>}
function Priority({r}){return <span className={'level l'+levels.indexOf(r.priority)}>{r.priority}</span>}
function Media({r}){return <>{r.photo&&<img src={r.photo} className="evidence" alt="Case evidence"/>}{r.audio&&<audio controls src={r.audio}/>}</>}
function Detail({r,role,save,busy}){
 return <><div className="row"><span className="id">{code(r)}</span><Badge r={r}/></div><h2>{r.title}</h2>
 <p>{r.location} · {r.category}</p><div className="row hint"><b>{teams[r.category]}</b><Priority r={r}/></div>
 <p className="verbatim">{r.detail}</p><Media r={r}/>
 <Action key={r.history.length} r={r} role={role} save={save} busy={busy}/>
 <h3>Case history</h3>
 {[...r.history].reverse().map((h,i)=><div className="entry" key={i}><div className="row"><b>{h.action}</b><small>{stamp(h.at)}</small></div><p className="verbatim">{h.note}</p><Media r={h}/></div>)}</>
}
function Trends({rows}){
 const items=hotspots(rows)
 const [rates,R]=useState(null)
 useEffect(()=>{if(team)forecast().then(R).catch(()=>R(false))},[rows])
 const totals={}
 items.forEach(h=>totals[h.category]=(totals[h.category]||0)+h.count)
 const data=rates||Object.entries(totals).map(([category,total])=>({category,total,weekly:Math.round(total*70/30)/10})).sort((a,b)=>b.total-a.total)
 return <div className="trends"><section><h2>Repeat locations</h2><p>Distinct cases in the last 30 days. Linked reports count once.</p>
 {items.map(h=><div className="rate" key={h.location+h.category}><div className="row"><b>{h.location}</b><strong>{h.count}</strong></div>
 <small>{h.category} · {h.active} active {h.count>=3?'· Schedule an inspection':''}</small><div className="bar"><i style={{width:100*h.count/items[0].count+'%'}}/></div></div>)}
 {!items.length&&<p>No recent cases.</p>}</section><section><h2>Weekly outlook</h2><p>Expected cases if the last 30 days continue at the same rate. This estimate is for planning only.</p>
 {data.map(h=><div className="row rate" key={h.category}><span>{h.category}<small>{h.total} cases in 30 days</small></span><strong>{h.weekly.toFixed(1)} / wk</strong></div>)}
 <small>{team&&rates?'FastAPI estimate':team&&rates===false?'Service unavailable · browser estimate':'Browser estimate'} · 30-day total × 7 ÷ 30</small></section></div>
}
function App(){
 const [data,D]=useState({rows:[],role:''}),[filter,F]=useState('All'),[search,Q]=useState(''),[area,A]=useState('All teams'),[view,V]=useState('Cases'),[modal,M]=useState(''),[busy,B]=useState(false),[error,E]=useState(''),[message,T]=useState('')
 const {rows,role}=data
 const selected=rows.find(x=>x.id===modal)
 async function refresh(){D(await board())}
 async function work(fn){
  if(busy)return
  B(true);E('');T('')
  try{await fn()}catch(e){E(e.message||'Could not complete this operation. Please refresh.')}finally{B(false)}
 }
 useEffect(()=>{if(!team)work(refresh)},[])
 function close(){M('');E('')}
 function clear(){F('All');Q('');A('All teams');V('Cases')}
 async function report({impact,...d},match){
  await work(async()=>{
   const r=match?await change(match,{action:'Link report',note:d.title+' — '+d.detail,priority:d.priority,photo:d.photo||'',audio:d.audio||''}):await submit(d)
   await refresh();clear();M(r.id);T(match?'Report linked to '+code(r):code(r)+' created')
  })
 }
 async function update(cmd){
  await work(async()=>{await change(selected,cmd);await refresh();F('All');T('Case updated')})
 }
 const visible=rows.filter(r=>(filter==='All'||r.status===filter)&&(area==='All teams'||teams[r.category]===area)&&[r.title,r.location,r.detail,code(r),r.category].join(' ').toLowerCase().includes(search.toLowerCase().trim())).sort((a,b)=>Number(open(b))-Number(open(a))||levels.indexOf(b.priority)-levels.indexOf(a.priority)||b.created-a.created)
 const counts=states.map(s=>rows.filter(r=>r.status===s).length)
 const warning=error&&<p role="alert">{error}</p>
 return <><header><nav><div className="brand"><img width="37" src="./mark.svg"/>CampusResolve <b>AI</b></div>
 <div className="links"><button onClick={()=>M('help')}>How it works</button><a href="https://github.com/Monish-kumar-G-21/CampusResolve-AI" target="_blank" rel="noreferrer">GitHub ↗</a>
 {team&&role&&<button onClick={()=>{login('');D({rows:[],role:''});clear();T('')}}>Sign out</button>}</div></nav></header>
 <main>{!role&&team?<form className="login" onSubmit={e=>{e.preventDefault();login(e.target.elements.key.value);work(refresh)}}><h1>Team sign in</h1><p>Use the staff or reporter key for your pilot.</p><label>Access key<input required name="key" type="password"/></label><button className="primary">Open desk</button>{warning}</form>:<>
 <div className="row hero"><div><div className="kicker">{team?'TEAM WORKSPACE · '+role.toUpperCase():'PRACTICE WORKSPACE'}</div><h1>Campus service desk</h1>
 <p>{team?'Shared case board · Refresh for the latest updates.':'Try the full repair workflow. Reports stay in this browser.'}</p></div>
 <button className="primary" onClick={()=>M('new')}>＋ Report issue</button></div>
 <div className="stats">{states.map((s,i)=><button className={'stat b'+i} key={s} aria-pressed={filter===s&&view==='Cases'} onClick={()=>{clear();F(filter===s&&view==='Cases'?'All':s)}}><span className="icon">{['◎','↗','◇','✓'][i]}</span><span>{['Open','In progress','Awaiting verification','Resolved'][i]}<strong>{counts[i]}</strong></span></button>)}</div>
 {!modal&&warning}{message&&!modal&&<div role="status">{message}</div>}
 <div className="row tabs"><div className="buttons">{['Cases','Maintenance'].map(t=><button key={t} aria-pressed={view===t} onClick={()=>V(t)}>{t}</button>)}</div>
 <button disabled={busy} onClick={()=>work(refresh)}>↻ Refresh</button></div>
 {view==='Maintenance'?<Trends rows={rows}/>:<section className="table">
 <div className="toolbar"><input type="search" value={search} aria-label="Search cases" onChange={e=>Q(e.target.value)} placeholder="Search issues, locations or case IDs"/>
 <select aria-label="Filter team" value={area} onChange={e=>A(e.target.value)}>{['All teams',...Object.values(teams)].map(s=><option key={s}>{s}</option>)}</select>
 <select aria-label="Filter status" value={filter} onChange={e=>F(e.target.value)}>{['All',...states].map(s=><option value={s} key={s}>{s==='All'?'All statuses':s}</option>)}</select></div>
 <div className="grid columns"><span>Issue</span><span>Assigned team</span><span>Priority</span><span>Status</span><span>Reports</span></div>
 {visible.map(r=><button key={r.id} className="grid case" onClick={()=>{M(r.id);E('');T('')}}><span className="issue"><b>{r.title}</b><small>{code(r)} · {r.location}</small></span><span>{teams[r.category]}</span><Priority r={r}/><Badge r={r}/><span className="total">{reports(r)}</span><span className="arrow">›</span></button>)}
 {!visible.length&&<p className="blank">No cases here. Try another filter or report an issue.</p>}
 <div className="row foot"><small>{visible.length} of {rows.length} cases · Active and urgent cases first</small><button onClick={clear}>Clear filters</button></div>
 </section>}
 <footer className="row"><small>CampusResolve AI · For routine facilities issues. This desk is not monitored for emergencies.</small>
 {!team&&<button onClick={()=>M('reset')}>Reset demo</button>}</footer></>}
 {modal&&<Dialog key={modal} busy={busy} close={close} title={modal==='new'?'Report an issue':modal==='reset'?'Reset this browser?':modal==='help'?'How it works':'Case details'}>
 {modal==='new'?<Form rows={rows} busy={busy} save={report}/>:modal==='help'?<>
 <p>1. Enter a title, exact location and description. Review the suggested priority and team. Add a photo or a short voice note if helpful.</p>
 <p>2. Similar cases at the same location appear while typing. Link to a case to preserve additional evidence and avoid a duplicate job.</p>
 <p>3. Staff start work and submit a repair note. Cases with a report photo need an after photo. Reporters verify or reopen the issue.</p>
 <p>4. Maintenance groups recurring problems by location and estimates weekly workload from the last 30 days.</p>
 <p>Practice mode uses browser storage and lets you try both roles. For shared use, follow the team setup in the GitHub README. No reports go to a university or public authority.</p></>:modal==='reset'?<>
 <p>This permanently removes this demo’s cases and attachments in this browser and restores the fictional examples.</p><button className="primary" disabled={busy} onClick={()=>work(async()=>{await reset();await refresh();clear();close()})}>Restore sample cases</button></>:selected?<Detail r={selected} role={role} save={update} busy={busy}/>:<p>Refresh to load the case.</p>}
 {warning}</Dialog>}
 </main></>
}
createRoot(document.getElementById('root')).render(<App/>)

