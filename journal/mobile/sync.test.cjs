const fs=require('fs'),os=require('os'),path=require('path'),crypto=require('crypto'),net=require('net'),assert=require('assert/strict')
const root=fs.mkdtempSync(path.join(os.tmpdir(),'planner-sync-check-'))
const store=require('../desktop/storage.cjs').open(root,path.resolve(__dirname,'..'))
const rules=require('../desktop/schedule.js')
const logic=require('../desktop/replica.js')(rules,require('../desktop/actions.cjs'),()=>{})
const exchange=changes=>structuredClone(require('../desktop/wifi.cjs').exchange(store,{changes}))
function change(d,msg){
 const m={...msg,uid:crypto.randomUUID(),at:new Date().toISOString()}
 m.prev=logic.before(d,m);logic.run(d,m);return m
}
const day='2026-12-21'
function test(){
 let d=exchange([]).state
 const task=rules.tasks(d,day)[0]
 const msg=change(d,{op:'save',id:task.id,item:{...task,done:true}})
 const note=change(d,{op:'language',args:[day,'日本語 تمرین']})
 const habit=change(d,{op:'habit',args:['test',day]})
 const log=change(d,{op:'track',args:[habit.uid,day,'yes']})
 const batch=[msg,note,habit,log]
 store.action('career',[day,'desktop'],0)
 let r=exchange(batch)
 assert.deepEqual(r.rejected,[])
 assert.equal(r.state.items[task.id].done,true)
 assert.equal(r.state.habitHistory[day][habit.uid],true)
 assert.equal(r.state.career.entries.length,1)
 assert.equal(exchange(batch).state.language.entries.length,1)
 const stale=change(r.state,{op:'save',id:task.id,item:{...task,done:false}})
 store.save(task.id,{...task,title:'changed on desktop',done:true},store.data.rev)
 r=exchange([stale])
 assert.deepEqual(r.rejected,[stale.uid]);assert.equal(r.state.items[task.id].title,'changed on desktop')
 assert.equal(exchange([]).state.items[task.id].done,true)
 assert.equal(exchange([change(r.state,{op:'move',args:[rules.tasks(r.state,day)[1].id,'2026-12-26']})]).rejected.length,0)
 const phone=exchange([]).state
 const add=change(phone,{op:'weeklyGoal',args:['add',day,'','','first']})
 const goal=phone.preferences.entries.at(-1)
 const edit=change(phone,{op:'weeklyGoal',args:['edit',day,goal.goalId,goal.note,'second']})
 assert.deepEqual(exchange([add,edit]).rejected,[])
 const remove=change(phone,{op:'weeklyGoal',args:['remove',day,goal.goalId,goal.note,'']})
 store.action('weeklyGoal',['edit',day,edit.uid,'هدف هفته — second','other'],store.data.rev)
 assert.deepEqual(exchange([remove]).rejected,[remove.uid])
 console.log('PASS: weekly goal offline edits and conflicting deletion')
 console.log('PASS: offline queue, deduplication, unrelated edits, conflict protection, habits, move')
}
async function network(){
 const src=fs.readFileSync(path.resolve(__dirname,'../desktop/wifi.cjs'),'utf8').replace("const ip=iface?.address||''","const ip='127.0.0.1'").replace('39221','39232')
 const out={}
 new Function('module','require',src)(out,require('module').createRequire(require.resolve('../desktop/wifi.cjs')))
 const server=out.exports.start(store,root,{encryptString:Buffer.from,isEncryptionAvailable:()=>true})
 try{
 const nic=Object.values(os.networkInterfaces()).flat().find(x=>x.family==='IPv4'&&!x.internal)
 server.set(nic.address)
 const key=Buffer.from(server.info().code.split('/')[1],'hex')
 const client=net.connect({port:39232,host:'127.0.0.1',allowHalfOpen:true})
 client.setTimeout(3000,()=>client.destroy(Error('timeout')))
 const parts=[];let challenge
 for await(const data of client){
 if(!challenge){
 challenge=data
 const iv=crypto.randomBytes(12),enc=crypto.createCipheriv('aes-128-gcm',key,iv)
 enc.setAAD(challenge)
 client.end(Buffer.concat([iv,enc.update('{"changes":[]}'),enc.final(),enc.getAuthTag()]))
 }else parts.push(data)
 }
 const bytes=Buffer.concat(parts),dec=crypto.createDecipheriv('aes-128-gcm',key,bytes.subarray(0,12))
 dec.setAAD(Buffer.concat([challenge,Buffer.from([1])]))
 dec.setAuthTag(bytes.subarray(-16))
 const data=JSON.parse(Buffer.concat([dec.update(bytes.subarray(12,-16)),dec.final()]))
 assert.equal(data.state.rev,store.data.rev)
 console.log('PASS: encrypted loopback challenge/response')
 }finally{server.close()}
}
Promise.resolve().then(test).then(network).finally(()=>{store.close();fs.rmSync(root,{recursive:true,force:true})})

