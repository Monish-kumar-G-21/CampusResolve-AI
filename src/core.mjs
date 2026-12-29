export const teams={
 'IT & network':'IT services','Water & plumbing':'Plumbing crew','Teaching equipment':'AV support','Power & lighting':'Electrical crew','Accessibility':'Access team','Cleaning':'Housekeeping','General repairs':'Facilities desk'
}
export const categories=Object.keys(teams)
export const states=['Open','In progress','Verify','Resolved']
export const levels=['Routine','Priority','Urgent']
export const corpus=[
 ['wifi network disconnects and signal drops','internet not working slow connection','ethernet router login wifi offline'],
 ['water leak from pipe tap','dripping faucet broken sink no water','washroom toilet overflowing drain clogged'],
 ['projector not working no display','lab computer screen keyboard mouse','microphone classroom speaker audio hdmi'],
 ['light flickering bulb dark corridor','socket exposed wire power outage','fan not working switch electricity sparks'],
 ['wheelchair ramp blocked inaccessible entrance','elevator out of service lift broken','accessible door handrail tactile path'],
 ['garbage trash bin full overflowing','dirty washroom cleaning smell','litter food waste floor unclean'],
 ['broken chair desk table bench','window door lock stuck','ceiling wall paint cracked tile']
]
const words=s=>[...new Set(s.toLowerCase().replace(/wi[- ]fi/g,'wifi').replace(/leaking|leakage/g,'leak').replace(/lights/g,'light').match(/[a-z0-9]+/g)||[])].filter(w=>!['in','to','the','of','it','a','is','at','and','from','not','working','broken','no','out','on'].includes(w))
const samples=corpus.flatMap((group,i)=>group.map(s=>({i,terms:words(s)})))
// Nearest labelled example with inverse document frequency weighting.
function weight(w){return Math.log(1+samples.length/(1+samples.filter(d=>d.terms.includes(w)).length))}
function similarity(a,b){
 const overlap=a.filter(w=>b.includes(w)).reduce((n,w)=>n+weight(w)**2,0)
 const norm=x=>Math.sqrt(x.reduce((n,w)=>n+weight(w)**2,0))
 return overlap/((norm(a)*norm(b))||1)
}
export function classify(text){
 const query=words(text)
 const match=samples.map(d=>({...d,score:similarity(query,d.terms)})).sort((a,b)=>b.score-a.score)[0]
 return match.score>0?categories[match.i]:'General repairs'
}
export function priority(text,impact){
 return /\b(smoke|fire|sparks?|sparking|exposed wire|electric shock|flooding|trapped|injury|gas leak)\b/i.test(text)?'Urgent':impact==='Many people'||/blocked|inaccessible|outage|no water|wheelchair/i.test(text)?'Priority':'Routine'
}
export const place=s=>s.trim().toLowerCase().replace(/[\s,./_-]+/g,' ')
export const open=r=>r.status!=='Resolved'
export function hashPixels(data){
 let hash='',min=255,max=0
 const gray=i=>.299*data[i]+.587*data[i+1]+.114*data[i+2]
 for(let y=0;y<8;y++)for(let x=0;x<8;x++){
  const i=(9*y+x)*4,a=gray(i),b=gray(i+4)
  min=Math.min(min,a,b);max=Math.max(max,a,b);hash+=a>b?'1':'0'
 }
 return max-min<18?'':hash
}
export function duplicates(rows,d){
 if(!d.location.trim()||!d.title.trim())return []
 return rows.filter(r=>open(r)&&place(r.location)===place(d.location)).map(r=>{
  const similarPhoto=!!d.hash&&d.hash.length===64&&r.hash?.length===64&&[...r.hash].filter((x,i)=>x!==d.hash[i]).length<=6
  const overlap=similarity(words(d.title+' '+d.detail),words(r.title+' '+r.detail))
  const exact=d.title.toLowerCase().trim()===r.title.toLowerCase().trim()
  return {r,similarPhoto,score:exact||similarPhoto?1:r.category===d.category?overlap:0}
 }).filter(x=>x.score>.25).sort((a,b)=>b.score-a.score).slice(0,3)
}
export function create(d,id=crypto.randomUUID(),now=Date.now()){
 return {id,title:d.title.trim(),detail:d.detail.trim(),category:d.category,location:d.location.trim(),priority:d.priority,photo:d.photo||'',hash:d.hash||'',audio:d.audio||'',status:'Open',created:now,history:[{at:now,action:'Reported',note:'Routed to '+teams[d.category],photo:''}]}
}
export function apply(r,cmd,now=Date.now()){
 const {action,note='',photo=''}=cmd
 const next={'Start':'In progress','Submit repair':'Verify','Confirm fix':'Resolved','Reopen':'Open','Link report':r.status}
 if(!({'Open':['Start','Link report'],'In progress':['Submit repair','Link report'],'Verify':['Confirm fix','Reopen','Link report'],'Resolved':['Reopen']})[r.status].includes(action))throw Error('This action no longer applies. Refresh and try again.')
 if(!note.trim()&&action!=='Start')throw Error('Describe the change first.')
 if(action==='Submit repair'&&r.photo&&!photo)throw Error('Attach an after photo to match the original evidence.')
 const priority=action==='Link report'&&levels.indexOf(cmd.priority)>levels.indexOf(r.priority)?cmd.priority:r.priority
 return {...r,priority,status:next[action],history:[...r.history,{at:now,action,note,photo,audio:cmd.audio||''}]}
}
export const reports=r=>1+r.history.filter(h=>h.action==='Link report').length
export function hotspots(rows,now=Date.now()){
 const m=new Map()
 for(const r of rows)if(now-r.created<30*86400000){
  const k=place(r.location)+'|'+r.category
  if(!m.has(k))m.set(k,{location:r.location,category:r.category,count:0,active:0})
  const a=m.get(k);a.count++;if(open(r))a.active++
 }
 return [...m.values()].sort((a,b)=>b.count-a.count||b.active-a.active)
}
export function seed(now=Date.now()){
 return [
 ['Projector loses signal','Lecture Hall 204','Teaching equipment','Priority','The projector cuts out during lectures. Two HDMI cables were tested.',2,1],
 ['Leaking tap near the entrance','Library · Ground floor','Water & plumbing','Routine','The drinking water tap keeps dripping after use.',4,0],
 ['Wheelchair ramp blocked','Science Block · East','Accessibility','Priority','Boxes block access to the main ramp.',5,2],
 ['Wi-Fi drops during labs','Computer Lab 3','IT & network','Priority','Wi-Fi disconnects at the back row during lab sessions.',7,0],
 ['Overflowing bins','Dining Hall','Cleaning','Routine','The bins by the exit are full after lunch.',24,3],
 ['Projector has no display','Lecture Hall 204','Teaching equipment','Routine','No image after connecting a laptop.',96,3],
 ['Flickering ceiling light','Reading Room','Power & lighting','Routine','One overhead light flickers.',55,1],
 ['Projector display fails','Lecture Hall 204','Teaching equipment','Routine','Screen goes blank intermittently.',210,3],
 ['Broken window latch','Hostel B · Lounge','General repairs','Routine','The window latch does not close.',260,3]
 ].map(([title,location,category,priority,detail,h,s],i)=>{
   let at=now-h*3600000
   let r=create({title,location,category,priority,detail},'sample-'+(101+i),at)
   if(i===0)r=apply(r,{action:'Link report',note:'The afternoon class also saw the signal drop.'},at+150000)
   for(let j=0;j<s;j++)r=apply(r,{action:['Start','Submit repair','Confirm fix'][j],note:['Team accepted the report.',i===2?'Boxes moved and approach cleared.':'Work completed and checked on site.','Verified on site.'][j]},at+(j+1)*900000)
   return r
 })
}
