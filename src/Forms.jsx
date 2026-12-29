import React,{useState,useEffect,useRef} from 'react'
import {categories,levels,teams,duplicates,classify,priority,hashPixels} from './core.mjs'
import {team} from './store.mjs'
export function Dialog({title,close,children,busy}){
 const ref=useRef()
 useEffect(()=>{ref.current.showModal()},[])
 return <dialog ref={ref} onCancel={e=>{e.preventDefault();if(!busy)close()}}><div className="row"><h2>{title}</h2><button aria-label="Close" disabled={busy} onClick={close}>×</button></div>{children}</dialog>
}
async function imageData(file){
 if(file.size>10*1024*1024||!/^image\/(png|jpeg|webp)$/.test(file.type))throw Error('Select a JPEG, PNG or WebP under 10 MiB.')
 const img=await createImageBitmap(file)
 try{
  const c=document.createElement('canvas'),scale=Math.min(1,900/Math.max(img.width,img.height))
  c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale))
  const ctx=c.getContext('2d',{willReadFrequently:true})
  ctx.drawImage(img,0,0,c.width,c.height)
  let photo=c.toDataURL('image/jpeg',.76)
  if(photo.length>450000)photo=c.toDataURL('image/jpeg',.42)
  if(photo.length>450000)throw Error('Choose a smaller image.')
  c.width=9;c.height=8;ctx.drawImage(img,0,0,9,8)
  return {photo,hash:hashPixels(ctx.getImageData(0,0,9,8).data)}
 }finally{img.close()}
}
function attachAudio(blob){
 if(blob.size>510000)throw Error('Use a shorter voice note, up to 500 KB.')
 return new Promise((resolve,reject)=>{const f=new FileReader();f.onload=()=>resolve(f.result);f.onerror=reject;f.readAsDataURL(blob)})
}
function Media({v,set,lock,after}){
 const [error,E]=useState(''),[recording,R]=useState(false)
 const rec=useRef(),stream=useRef(),timer=useRef(),live=useRef(true)
 function stop(){clearTimeout(timer.current);if(rec.current?.state==='recording')rec.current.stop();stream.current?.getTracks().forEach(t=>t.stop())}
 useEffect(()=>()=>{live.current=false;stop()},[])
 async function run(fn){
  lock(true);E('')
  try{const data=await fn();if(live.current)set(data)}catch(e){E(e.message||'Cannot read this media.')}finally{lock(false)}
 }
 function record(){run(async()=>{
  if(!navigator.mediaDevices||!window.MediaRecorder)throw Error('Use a supported HTTPS browser or attach a voice file.')
  try{
   stream.current=await navigator.mediaDevices.getUserMedia({audio:true})
   if(!live.current)return {}
   const recorder=rec.current=new MediaRecorder(stream.current,{audioBitsPerSecond:48000}),parts=[]
   const clip=await new Promise((ok,fail)=>{
    recorder.ondataavailable=e=>parts.push(e.data)
    recorder.onstop=()=>ok(new Blob(parts,{type:recorder.mimeType.split(';')[0]}))
    recorder.onerror=()=>fail(Error('Recording failed.'))
    recorder.start();R(true);timer.current=setTimeout(stop,30000)
   })
   return {audio:await attachAudio(clip)}
  }finally{stop();R(false)}
 })}
 return <><div className="buttons media">
 <label className="outline file">{after?'After photo':'Attach photo'}<input type="file" aria-label="Photo" accept="image/png,image/jpeg,image/webp" disabled={recording} onChange={e=>{const f=e.target.files[0];if(f)run(()=>imageData(f))}}/></label>
 {!after&&<><button className="outline" type="button" onClick={recording?stop:record}>{recording?'Stop recording':'Record voice'}</button>
 <label className="outline file">Audio file<input type="file" accept="audio/webm,audio/ogg,audio/mp4" aria-label="Audio" disabled={recording} onChange={e=>{const f=e.target.files[0];if(f)run(async()=>{if(!['audio/webm','audio/ogg','audio/mp4'].includes(f.type))throw Error('Use WebM, Ogg or M4A.');return {audio:await attachAudio(f)}})}}/></label></>}
 </div>
 {error&&<p role="alert">{error}</p>}
 {v.photo&&<div className="row"><img className="thumb" src={v.photo} alt="Attachment"/><button type="button" onClick={()=>set({photo:'',hash:''})}>Remove photo</button></div>}
 {v.audio&&<div className="row"><audio controls src={v.audio}/><button type="button" onClick={()=>set({audio:''})}>Remove audio</button></div>}</>
}
export function Form({rows,save,busy}){
 const [d,D]=useState({title:'',detail:'',location:'',category:'',priority:'',impact:'One person'}),[locked,L]=useState(false)
 const set=part=>D(v=>({...v,...part}))
 const text=d.title+' '+d.detail
 const item={...d,category:d.category||classify(text),priority:d.priority||priority(text,d.impact)}
 const similar=duplicates(rows,item)
 const allowed=!busy&&!locked&&d.title.trim()&&d.detail.trim()&&d.location.trim()
 return <form onSubmit={e=>{e.preventDefault();if(allowed)save(item)}}>
 <p>{team?'All team members can see reports.':'Practice mode. This stays in your browser.'} Avoid names, faces and private information. For immediate danger, contact emergency services directly.</p>
 <label>Issue title<input required maxLength="90" value={d.title} placeholder="Projector loses signal" onChange={e=>set({title:e.target.value})}/></label>
 <label>Location<input list="locations" required maxLength="80" value={d.location} placeholder="Lecture Hall 204" onChange={e=>set({location:e.target.value})}/></label>
 <datalist id="locations">{[...new Set(rows.map(r=>r.location))].map(x=><option key={x}>{x}</option>)}</datalist>
 <label>What happened?<textarea required maxLength="1200" rows="3" value={d.detail} onChange={e=>set({detail:e.target.value})}/></label>
 <div className="pair"><label>Impact<select value={d.impact} onChange={e=>set({impact:e.target.value})}><option>One person</option><option>Many people</option></select></label>
 <label>Priority<select value={d.priority} onChange={e=>set({priority:e.target.value})}><option value="">Suggested · {priority(text,d.impact)}</option>{levels.map(x=><option key={x}>{x}</option>)}</select></label></div>
 <label>Category<select value={d.category} onChange={e=>set({category:e.target.value})}><option value="">Suggested · {classify(text)}</option>{categories.map(x=><option key={x}>{x}</option>)}</select></label>
 <div className="hint">Assigned to <b>{teams[item.category]}</b> · {item.priority}</div>
 <Media v={d} set={set} lock={L}/>
 <small>Optional evidence · 30 seconds for recordings. Include the key facts in text.</small>
 {similar.map(({r,similarPhoto})=><div className="match" key={r.id}><b>Possible duplicate · {r.title}</b><p>{similarPhoto?'Similar photo':'Similar description'} at {r.location}. Link your report to keep one repair history.</p><button type="button" className="outline" disabled={!allowed} onClick={()=>save(item,r)}>Link to existing case</button></div>)}
 <button className="primary wide" disabled={!allowed}>{similar.length?'Create separate case':'Submit report'}</button></form>
}
export function Action({r,role,save,busy}){
 const [note,N]=useState(''),[media,M]=useState({}),[locked,L]=useState(false)
 const staff=role!=='Reporter',reporter=role!=='Staff'
 const options={'Open':staff?['Start']:[],'In progress':staff?['Submit repair']:[],'Verify':reporter?['Confirm fix','Reopen']:['Reopen'],'Resolved':['Reopen']}[r.status]
 if(!options.length)return <p>Waiting for {teams[r.category]}.</p>
 const start=r.status==='Open',repair=r.status==='In progress'
 return <div className="action">
 {role==='Demo'&&<small>Practice mode · Try both staff and reporter actions.</small>}
 {!start&&<label>Update note<textarea maxLength="1200" rows="2" value={note} onChange={e=>N(e.target.value)} placeholder="Describe the repair or verification result."/></label>}
 {repair&&<><Media v={media} set={x=>M(v=>({...v,...x}))} lock={L} after/>{r.photo&&<small>After photo required for this repair.</small>}</>}
 <div className="buttons">{options.map((action,i)=><button key={action} disabled={busy||locked||!start&&!note.trim()||repair&&!!r.photo&&!media.photo} className={i?'outline':'primary'} onClick={()=>save({action,note:start?'Team accepted the report.':note,photo:media.photo||''})}>{action==='Start'?'Start work':action}</button>)}</div></div>
}
