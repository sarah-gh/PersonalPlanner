const fs=require('fs'),path=require('path'),net=require('net'),crypto=require('crypto')
const uuid=/^[a-f0-9-]{36}$/
function merge(d,room,rows){
 if(!room||room!==d.preferences.roomId||!Array.isArray(rows))throw Error('room')
 const list=((d.preferences.lists??={})[room]??={})
 for(const [id,v] of rows){
  const {title,time,day,author,event,version,done,archived}=v
  if(!uuid.test(id)||!uuid.test(event)||typeof id!=='string'||typeof event!=='string'||typeof title!=='string'||!title.trim()||title.length>120||typeof author!=='string'||author.length>32||typeof done!=='boolean'||!Number.isSafeInteger(version)||version<1)throw Error('row')
  if(day!==''||time!==''){
   require('./schedule.js').date(day)
   if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||typeof time!=='string'||typeof day!=='string')throw Error('time')
  }
  const extra={}
  if(v.group!==undefined){
   if(typeof v.group!=='string'||v.group.length>60)throw Error('group')
   extra.group=v.group
  }
  if(v.filed===true)extra.filed=true
  if(v.doneDay)extra.doneDay=require('./schedule.js').date(v.doneDay)
  if(v.pot!==undefined){
   if(typeof v.pot!=='string'||!/^[0-5]$/.test(v.pot)||day||time||typeof v.next!=='string')throw Error('pot')
   extra.pot=v.pot;extra.next=v.next?require('./schedule.js').date(v.next):''
  }else if(v.plantId!==undefined){
   if(typeof v.plantId!=='string'||!uuid.test(v.plantId)||day||time||typeof v.watered!=='string')throw Error('watering')
   extra.plantId=v.plantId;extra.watered=require('./schedule.js').date(v.watered)
  }
  const old=list[id]
  if(!old||version>old.version||version===old.version&&event>old.event)
   list[id]={title,time,day,author,event,version,done,archived:!!archived,...extra}
 }
}
function transfer(ip,key,rows){
 return new Promise((resolve,reject)=>{
  const socket=net.connect(39222,ip)
  socket.setTimeout(6000,()=>socket.destroy(Error('timeout')))
  socket.on('error',reject)
  let bytes=Buffer.alloc(0),challenge
  socket.on('data',chunk=>{
   bytes=Buffer.concat([bytes,chunk])
   if(bytes.length>8e6)return socket.destroy(Error('size'))
   if(!challenge&&bytes.length>=24){
    challenge=bytes.subarray(0,24);bytes=bytes.subarray(24)
    const iv=crypto.randomBytes(12),enc=crypto.createCipheriv('aes-128-gcm',key,iv)
    enc.setAAD(challenge)
    socket.end(Buffer.concat([iv,enc.update(JSON.stringify(rows)),enc.final(),enc.getAuthTag()]))
   }
  })
  socket.on('end',()=>{
   try{
    const dec=crypto.createDecipheriv('aes-128-gcm',key,bytes.subarray(0,12))
    dec.setAAD(Buffer.concat([challenge,Buffer.from([1])]))
    dec.setAuthTag(bytes.subarray(-16))
    resolve(JSON.parse(Buffer.concat([dec.update(bytes.subarray(12,-16)),dec.final()]).toString()))
   }catch(e){reject(e)}
  })
 })
}
const os=require('os'),dgram=require('dgram')
const PORT=39223,CHANNEL='239.255.39.223'
const privateIP=ip=>net.isIPv4(ip)&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)
const nics=()=>Object.values(os.networkInterfaces()).flat().filter(n=>privateIP(n.address)&&!n.internal)
const number=ip=>ip.split('.').reduce((a,b)=>(a<<8)|Number(b),0)
function tag(key,ip,nonce){
 return crypto.createHmac('sha256',Buffer.from(key,'hex')).update('PP2/'+ip+'/'+nonce).digest('hex')
}
function discovery(ip,key,found){
 const socket=dgram.createSocket({type:'udp4',reuseAddr:true})
 const mask=nics().find(n=>n.address===ip)?.netmask
 const broadcast=mask&&ip.split('.').map((x,i)=>Number(x)|(255-Number(mask.split('.')[i]))).join('.')
 let ready=false,closed=false,multicast=false
 const close=()=>{if(!closed){closed=true;ready=false;try{socket.close()}catch{}}}
 socket.on('error',close)
 socket.on('message',(bytes,r)=>{
  if(closed||bytes.length!==85||r.address===ip||!privateIP(r.address))return
  const m=/^PP2\/([a-f0-9]{16})\/([a-f0-9]{64})$/.exec(bytes.toString())
  if(m&&crypto.timingSafeEqual(Buffer.from(m[2]),Buffer.from(tag(key,r.address,m[1]))))found(r.address)
 })
 function send(){
  if(!ready)return
  const nonce=crypto.randomBytes(8).toString('hex')
  const packet='PP2/'+nonce+'/'+tag(key,ip,nonce)
  if(multicast)socket.send(packet,PORT,CHANNEL,()=>{})
  if(broadcast&&broadcast!==ip)socket.send(packet,PORT,broadcast,()=>{})
 }
 socket.bind(PORT,'0.0.0.0',()=>{
  if(closed)return
  try{socket.addMembership(CHANNEL,ip);socket.setMulticastInterface(ip);socket.setMulticastTTL(1);multicast=true}catch{}
  try{socket.setBroadcast(true);ready=true;send()}catch{close()}
 })
 return {ip,key,send,close,alive:()=>!closed}
}
function start(store,root,secure){
 const file=path.join(root,'house-client.bin')
 const room=key=>key?crypto.createHash('sha256').update(key).digest('hex'):''
 let hint='',last=0,closed=false,beacon
 const seen=new Map(),busy=new Set()
 const rows=id=>Object.entries(store.data.preferences.lists?.[id]||{})
 function receive(id,incoming){
  if(closed||!id||store.data.preferences.roomId!==id||!Array.isArray(incoming))throw Error()
  const local=store.data.preferences.lists?.[id]||{}
  const delta=incoming.filter(([k,v])=>!Object.hasOwn(local,k)||v.version>local[k].version||v.version===local[k].version&&v.event>local[k].event)
  if(delta.length)store.action('roomMerge',[id,delta],store.data.rev)
  last=Date.now()
  return rows(id)
 }
 const listener=require('./wifi.cjs').start(store,root,secure,(_,input)=>receive(room(listener.groupKey()),input),39222,'house-host.bin')
 function activate(code){
  const [ip,key]=code.split('/')
  if(!privateIP(ip)||!/^[a-f0-9]{32}$/.test(key))throw Error('invite')
  const all=nics(),nic=all.find(n=>((number(ip)^number(n.address))&number(n.netmask))===0)||all[0]
  if(nic)listener.set(nic.address,key)
  hint=code
 }
 // Existing clients already hold the shared secret. Promote them without changing the room.
 if(fs.existsSync(file))try{
  const code=secure.decryptString(fs.readFileSync(file))
  if(room(code.split('/')[1])===store.data.preferences.roomId)activate(code)
 }catch{}
 async function contact(ip,key){
  if(closed||busy.has(ip)||busy.size>=6||ip===listener.info().ip)return
  const id=room(key)
  if(!id||id!==store.data.preferences.roomId)return
  busy.add(ip)
  try{
   const reply=await transfer(ip,Buffer.from(key,'hex'),rows(id))
   if(!closed&&key===listener.groupKey())receive(id,reply)
  }catch{}finally{busy.delete(ip)}
 }
 function poll(){
  if(closed)return
  if(hint&&!listener.info().enabled)try{activate(hint)}catch{}
  const {ip}=listener.info(),key=listener.groupKey()
  if(beacon&&(beacon.ip!==ip||beacon.key!==key||!beacon.alive())){beacon.close();beacon=null;seen.clear()}
  if(!key||room(key)!==store.data.preferences.roomId)return
  if(ip&&!beacon)beacon=discovery(ip,key,addr=>{
   if(!seen.has(addr))contact(addr,key)
   seen.set(addr,Date.now())
  })
  else beacon?.send()
  for(const [addr,at] of seen)if(Date.now()-at>20000)seen.delete(addr);else contact(addr,key)
  if(hint)contact(hint.split('/')[0],key)
 }
 const timer=setInterval(poll,5000);poll()
 return {close(){closed=true;clearInterval(timer);beacon?.close();listener.close()},
 info(){const h=listener.info();return {...h,enabled:!!(h.enabled||hint),code:h.code||hint,last,peers:seen.size}},
 set(op,address){
  if(!['host','join','leave'].includes(op))throw Error()
  if(op==='join'){
   if(address.split('/').length!==2)throw Error()
   activate(address)
   fs.writeFileSync(file,secure.encryptString(address))
  }else{
   listener.set(op==='host'?address:'')
   hint=''
   if(fs.existsSync(file))fs.unlinkSync(file)
  }
  last=0;seen.clear();beacon?.close();beacon=null
  store.action('roomSelect',[room(hint?hint.split('/')[1]:listener.groupKey())],store.data.rev)
  poll()
 }}
}
module.exports={start,merge,transfer,tag,discovery}
