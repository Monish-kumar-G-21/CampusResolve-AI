import test from 'node:test'
import assert from 'node:assert/strict'
import {classify,priority,seed,duplicates,apply,reports,hotspots,hashPixels} from '../src/core.mjs'
const [av,tap]=seed()
test('suggestions and fallback',()=>{
 assert.equal(classify('Wi-Fi disconnects'),'IT & network')
 assert.equal(classify('projector display'),'Teaching equipment')
 assert.equal(classify('xyz'),'General repairs')
})
test('hazards override impact',()=>{
 assert.equal(priority('exposed wire','One person'),'Urgent')
 assert.equal(priority('tap','Many people'),'Priority')
})
test('location and status boundaries',()=>{
 assert.equal(duplicates(seed(),{...av,location:'Lecture-Hall 204'}).length,1)
 assert.equal(duplicates(seed(),{...av,location:'Room 4'}).length,0)
})
test('photo evidence',()=>{
 const hash=hashPixels(Uint8ClampedArray.from({length:288},(_,i)=>i%256))
 assert.equal(hash.length,64)
 assert.equal(hashPixels(new Uint8Array(288)),'')
 assert.ok(duplicates([{...tap,hash}],{...av,hash,location:tap.location})[0].similarPhoto)
})
test('link escalates without double counting repairs',()=>{
 const r=apply(tap,{action:'Link report',note:'Water rising',priority:'Urgent'})
 assert.equal(r.priority,'Urgent')
 assert.equal(reports(r),2)
 assert.equal(hotspots([r])[0].count,1)
})
test('repair evidence, verification and reopen',()=>{
 assert.throws(()=>apply(tap,{action:'Confirm fix',note:'ok'}))
 assert.throws(()=>apply({...av,photo:'img'},{action:'Submit repair',note:'done'}))
 const fixed=apply(av,{action:'Submit repair',note:'New cable'})
 assert.equal(fixed.status,'Verify')
 const closed=apply(fixed,{action:'Confirm fix',note:'ok'})
 assert.equal(closed.status,'Resolved')
 assert.equal(apply(closed,{action:'Reopen',note:'again'}).status,'Open')
})
test('recurrence expires',()=>{
 assert.equal(hotspots(seed())[0].count,3)
 assert.deepEqual(hotspots(seed(),Date.now()+31*86400000),[])
})
