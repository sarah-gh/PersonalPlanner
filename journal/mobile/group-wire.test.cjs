const fs=require('fs'),os=require('os'),path=require('path'),assert=require('node:assert/strict')
const {spawn,execFileSync}=require('child_process')
const key=require('crypto').randomBytes(16)
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'group-wire-'))
const bin=name=>path.join(__dirname,'tooling/jdk-21.0.13.1+2/bin/'+name+'.exe')
function load(file,from,to){
 const src=fs.readFileSync(path.join(__dirname,'../desktop/'+file),'utf8')
 assert(src.includes(from))
 const out={}
 new Function('module','require',src.replace(from,to))(out,require)
 return out.exports
}
async function test(){
 execFileSync(bin('javac'),['-encoding','UTF-8','-d',tmp,path.join(__dirname,'GroupWireCheck.java'),path.join(__dirname,'android/app/src/main/java/com/personalplanner/notebook/GroupWire.java')])
 const wifi=load('wifi.cjs',"const ip=iface?.address||''","const ip='127.0.0.1'")
 const testPort=39358
 const service=wifi.start({},tmp,{isEncryptionAvailable:()=>true,encryptString:Buffer.from},(_,data)=>{
  assert.deepEqual(data,[[3]])
  return [[4]]
 },testPort)
 try{
  const iface=Object.values(os.networkInterfaces()).flat().find(i=>!i.internal&&i.family==='IPv4')
  service.set(iface.address,key.toString('hex'))
  const child=spawn(bin('java'),['-cp',tmp,'com.personalplanner.notebook.GroupWireCheck',String(testPort),require('../desktop/house.cjs').tag(key.toString('hex'),'192.168.1.5','1234567890123456')],{windowsHide:true,stdio:['pipe','pipe','inherit']})
  const exit=new Promise(resolve=>child.once('exit',resolve))
  child.stdin.end(key.toString('hex')+'\n')
  const port=Number(await new Promise(resolve=>child.stdout.once('data',resolve)))
  assert(Number.isInteger(port)&&port>0)
  const house=load('house.cjs','net.connect(39222,ip)','net.connect('+port+',ip)')
  assert.deepEqual(await house.transfer('127.0.0.1',key,[[1,'تست']]),[[2,'خرید']])
  assert.equal(await exit,0)
  console.log('PASS: JS to Java, Java to JS, Java to Java and authentication rejection')
 }finally{service.close()}
}
test().finally(()=>fs.rmSync(tmp,{recursive:true,force:true}))
