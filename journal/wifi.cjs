const net=require('net'),crypto=require('crypto'),os=require('os'),fs=require('fs'),path=require('path')
function exchange(store,input){
 const rejected=[]
 if(!Array.isArray(input.changes)||input.changes.length>2000)throw Error('invalid batch')
 for(const m of input.changes){
  if(!/^[a-f0-9-]{36}$/.test(m.uid))throw Error('invalid id')
  if(store.data.preferences.phoneReceipts?.[m.uid])continue
  try{store.action('phone',m,store.data.rev)}
  catch(e){
   if(e.code||e.message.includes('Revision'))throw e
   rejected.push(m.uid)
  }
 }
 const d=store.data
 const {notebook,theme,entries,activityLog}=d.preferences
 return {rejected,state:{rev:d.rev,schedule:d.schedule,items:d.items,habits:d.habits,habitHistory:d.habitHistory,preferences:{roomId:d.preferences.roomId,lists:d.preferences.lists,notebook,theme,entries,activityLog:activityLog?.filter(m=>['move','pause'].includes(m.op))},language:{entries:d.language.entries},career:{roadmap:d.career.roadmap,entries:d.career.entries,marked:d.career.marked},reviews:{entries:d.reviews.entries},history:[],suspended:{}}}
}
function start(store,root,secure,respond=exchange,port=39221,filename='android-pair.bin'){
 const file=path.join(root,filename)
 let config,listener,current='',error=''
 function bind(){
  if(!config)return
  const iface=Object.values(os.networkInterfaces()).flat().find(i=>i.mac===config.mac&&i.family==='IPv4'&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address))
  const ip=iface?.address||''
  if(ip===current&&listener?.listening)return
  listener?.close();current=ip
  if(!ip)return
  const key=Buffer.from(config.key,'hex')
  listener=net.createServer(socket=>{
   socket.setTimeout(12000,()=>socket.destroy())
   socket.on('error',()=>{})
   const challenge=crypto.randomBytes(24)
   socket.write(challenge)
   const chunks=[]
   let total=0
   socket.on('data',buf=>{total+=buf.length;if(total>8e6)socket.destroy();else chunks.push(buf)})
   socket.on('end',()=>{
    try{
     if(config?.key!==key.toString('hex'))throw Error()
     const buf=Buffer.concat(chunks)
     const dec=crypto.createDecipheriv('aes-128-gcm',key,buf.subarray(0,12))
     dec.setAAD(challenge);dec.setAuthTag(buf.subarray(-16))
     const input=JSON.parse(Buffer.concat([dec.update(buf.subarray(12,-16)),dec.final()]).toString())
     const out=respond(store,input)
     const iv=crypto.randomBytes(12),enc=crypto.createCipheriv('aes-128-gcm',key,iv)
     enc.setAAD(Buffer.concat([challenge,Buffer.from([1])]))
     socket.end(Buffer.concat([iv,enc.update(JSON.stringify(out)),enc.final(),enc.getAuthTag()]))
    }catch{socket.destroy()}
   })
  })
  listener.maxConnections=6
  listener.on('error',e=>{error=e.code}).listen(port,ip,()=>{error=''})
 }
 if(fs.existsSync(file))try{config=JSON.parse(secure.decryptString(fs.readFileSync(file)));bind()}catch{error='pair again'}
 const interval=setInterval(bind,20000)
 return {groupKey:()=>config?.key||"",close(){clearInterval(interval);listener?.close()},info(){return {enabled:!!config,ip:current,error,code:config&&current?current+'/'+config.key:''}},
 set(ip,sharedKey){
  if(!ip){if(fs.existsSync(file))fs.unlinkSync(file);config=null;listener?.close();current='';error='';return}
  const nic=Object.values(os.networkInterfaces()).flat().find(x=>x.address===ip&&!x.internal)
  if(!nic||!secure.isEncryptionAvailable())throw Error('network')
  const next={mac:nic.mac,key:sharedKey||crypto.randomBytes(16).toString('hex')}
  fs.writeFileSync(file,secure.encryptString(JSON.stringify(next)))
  config=next;current='';bind()
 }}
}
module.exports={start,exchange}

