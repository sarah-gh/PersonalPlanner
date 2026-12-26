// Four isolated adapters: emulate multicast delivery and use actual encrypted TCP on loopback.
const fs=require('fs'),os=require('os'),path=require('path'),net=require('net'),assert=require('assert/strict')
const EventEmitter=require('events')
const root=fs.mkdtempSync(path.join(os.tmpdir(),'planner-peers-'))
const secure={encryptString:s=>Buffer.from(s),decryptString:b=>b.toString(),isEncryptionAvailable:()=>true}
const bus=new Map(),ports=new Map(),nodes=[]
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
function make(i){
 const address='192.168.20.'+i
 const dir=path.join(root,String(i))
 const store=require('../storage.cjs').open(dir,path.resolve(__dirname,'../..'))
 const adapter={address,netmask:'255.255.255.0',mac:'mock'+i,family:'IPv4'}
 const mockNet={...net,createServer(fn){
  const server=net.createServer(fn)
  server.listen=()=>net.Server.prototype.listen.call(server,0,'127.0.0.1',()=>ports.set(address,server.address().port))
  server.on('close',()=>ports.delete(address))
  return server
 },connect:(_,ip)=>net.connect(ports.get(ip)||1,'127.0.0.1')}
 const udp={createSocket(){
  const s=new EventEmitter()
  s.bind=(_,host,ready)=>{bus.set(address,s);setImmediate(ready)}
  s.setBroadcast=s.addMembership=s.setMulticastInterface=s.setMulticastTTL=()=>{}
  s.send=data=>{
   assert.match(data,/^PP2\/[a-f0-9]{16}\/[a-f0-9]{64}$/)
   for(const target of bus.values())target.emit('message',Buffer.from(data),{address})
  }
  s.close=()=>bus.delete(address)
  return s
 }}
 const deps={os:{networkInterfaces:()=>({wifi:[adapter]})},net:mockNet,dgram:udp}
 function load(file){
  const mod={}
  const src=fs.readFileSync(require.resolve('../'+file),'utf8')
  new Function('module','require',src)(mod,name=>deps[name]||require(name))
  return mod.exports
 }
 deps['./wifi.cjs']=load('wifi.cjs')
 const api=load('house.cjs')
 const node={store,house:api.start(store,dir,secure),address,run:args=>store.action('todo',args,store.data.rev)}
 nodes.push(node)
 return node
}
;(async()=>{
 try{
  const a=make(1),b=make(2),c=make(3),outside=make(4)
  a.house.set('host',a.address)
  outside.house.set('host',outside.address)
  await wait(80)
  const code=a.house.info().code,room=a.store.data.preferences.roomId
  a.run(['private','','secret','','','test'])
  a.run([room,'','milk','','','all'])
  b.house.set('join',code)
  await wait(350)
  assert.equal(Object.keys(b.store.data.preferences.lists[room]).length,1)
  a.house.close()
  b.run([room,'','dinner','2026-12-22','08:00','all'])
  c.house.set('join',code)
  await wait(600)
  const values=o=>Object.values(o.store.data.preferences.lists?.[room]||{})
  assert.equal(values(c).length,2)
  assert(!c.store.data.preferences.lists.private)
  assert(!JSON.stringify(values(c)).includes('secret'))
  assert.equal(values(outside).length,0)
  const id=Object.keys(c.store.data.preferences.lists[room])[0]
  c.run([room,id,'yes'])
  const prev=c.store.data.preferences.lists[room][id].event
  c.run([room,id,'edit','changed','2027-02-14','13:30','both',prev])
  assert.throws(()=>c.run([room,id,'edit','obsolete','','','both',prev]))
  const other=Object.keys(c.store.data.preferences.lists[room]).find(k=>k!==id)
  c.run([room,other,'archive',c.store.data.preferences.lists[room][other].event])
  c.run([room,'','Bread','','','all','Market','Rice','Cheese'])
  const batch=Object.entries(c.store.data.preferences.lists[room]).filter(([,v])=>v.group==='Market')
  assert.equal(batch.length,3)
  c.run([room,batch[0][0],'yes'])
  c.run([room,batch[1][0],'file',batch[1][1].event])
  const plant=args=>c.store.action('plant',args,c.store.data.rev)
  plant(['private','','save','secret plant','1',''])
  plant([room,'','save','Basil','0','2027-01-01'])
  const potId=Object.keys(c.store.data.preferences.lists[room]).find(k=>c.store.data.preferences.lists[room][k].pot)
  plant([room,potId,'water','2025-11-10'])
  await wait(5400)
  assert(b.store.data.preferences.lists[room][id].done)
  assert.equal(values(b).filter(v=>v.group==='Market').length,3)
  assert(b.store.data.preferences.lists[room][batch[0][0]].doneDay)
  assert(b.store.data.preferences.lists[room][batch[1][0]].filed)
  assert.equal(b.store.data.preferences.lists[room][id].title,'changed')
  assert.equal(b.store.data.preferences.lists[room][id].time,'13:30')
  assert(b.store.data.preferences.lists[room][other].archived)
  assert.equal(values(outside).length,0)
  assert.equal(b.store.data.preferences.lists[room][potId].pot,'0')
  assert(values(b).some(row=>row.plantId===potId&&row.watered==='2025-11-10'))
  assert(!JSON.stringify(values(b)).includes('secret plant'))
  b.house.set('leave')
  assert.equal(b.store.data.preferences.roomId,'')
  console.log('PASS: creator offline, bidirectional relay, peer discovery, isolation, leave')
 }finally{for(const o of nodes){o.house.close();o.store.close()}}
})()
