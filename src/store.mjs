import {apply,create,seed} from './core.mjs'
export const team=location.pathname==='/team'||new URLSearchParams(location.search).has('team')&&['localhost','127.0.0.1'].includes(location.hostname)
let token=''
export function login(value){token=value}
async function api(route,body){
 const res=await fetch('/api/'+route,{method:'POST',headers:{'Content-Type':'application/json','X-Campus-Key':token},body:JSON.stringify(body)})
 if(!res.ok)throw Error(({403:'Check your role or access key.',409:'This case changed. Refresh and try again.',400:'Invalid fields or attachment. Check the form.',503:'The forecast service is unavailable.'})[res.status]||'Unable to save or load. Check the team server.')
 return res.json()
}
function db(){
 return new Promise((ok,fail)=>{
 const req=indexedDB.open('campus-resolve-v1',1)
 req.onupgradeneeded=()=>{const s=req.result.createObjectStore('cases',{keyPath:'id'});seed().forEach(x=>s.add(x))}
 req.onsuccess=()=>ok(req.result)
 req.onerror=()=>fail(Error('Allow browser storage for this demo.'))
 })
}
async function transaction(write,work){
 const conn=await db()
 try{return await new Promise((ok,fail)=>{
  const tx=conn.transaction('cases',write?'readwrite':'readonly'),s=tx.objectStore('cases')
  let data,err
  tx.oncomplete=()=>ok(data)
  tx.onabort=()=>fail(err||Error('Browser storage unavailable or full.'))
  const req=s.getAll()
  req.onsuccess=()=>{try{data=work(s,req.result)}catch(e){err=e;tx.abort()}}
 })}finally{conn.close()}
}
export async function board(){return team?api('board',{}):transaction(false,(_,rows)=>({role:'Demo',rows}))}
export async function submit(d){
 if(team)return api('report',d)
 return transaction(true,s=>{const item=create(d);s.add(item);return item})
}
export async function change(item,cmd){
 if(team)return api('change',{...cmd,id:item.id,version:item.history.length})
 return transaction(true,(s,rows)=>{
 const r=rows.find(x=>x.id===item.id)
 if(!r||r.history.length!==item.history.length)throw Error('Case changed. Refresh first.')
 const updated=apply(r,cmd);s.put(updated);return updated
 })
}
export const forecast=()=>api('forecast',{})
export const reset=()=>transaction(true,s=>{s.clear();seed().forEach(r=>s.add(r))})
