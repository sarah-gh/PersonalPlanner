const http=require('http'),fs=require('fs'),os=require('os'),path=require('path'),crypto=require('crypto')
const local='127.0.0.1'
module.exports=function(store,ready,quit,failed,port=39218,wifi,house,onLanguage){
const read=p=>fs.readFileSync(p,'utf8'),secret=()=>crypto.randomBytes(24).toString('hex')
let token=secret(),lan=[],links=[]
function share(){
 for(const server of lan)server.close()
 lan=[];links=[];token=secret()
}
function addresses(){
 return Object.values(os.networkInterfaces()).flat().map(x=>x.address).filter(a=>/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a))
}
function enable(address){
 share()
 for(const a of addresses().filter(a=>a===address)){
 const server=http.createServer(handler)
 server.on('error',()=>{}).listen(port,a,()=>{
 if(!lan.includes(server))return server.close()
 const url='http://'+a+':'+port+'/#'+token
 let qr=''
 try{
 const QR=require('qrcode-terminal/vendor/QRCode')
 const q=new QR(5,1);q.addData(url);q.make()
 q.modules.forEach((row,y)=>row.forEach((on,x)=>{if(on)qr+='M'+x+' '+y+'h1v1h-1z'}))
 }catch{}
 links.push({url,qr})
 })
 lan.push(server)
 }
}
function handler(req,res){
 const db=store.data
 if(req.url==='/state')onLanguage?.(db.preferences.notebook?.language)
 const host=req.socket.localAddress+':'+port,pc=req.socket.localAddress===local
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'")
 const send=(data,status=200)=>{res.statusCode=status;res.end(JSON.stringify(data))}
 if(req.headers.host!==host||req.headers.origin&&req.headers.origin!=='http://'+host)return send({},403)
 if(/^\/assets\/(fonts\/)?[a-z0-9-]+\.(css|js|png|ttf|woff2|svg)$/.test(req.url)){
  const f=path.join(__dirname,req.url)
  if(!fs.existsSync(f))return send({},404)
  res.setHeader('Content-Type',({css:'text/css',js:'text/javascript',png:'image/png',ttf:'font/ttf',woff2:'font/woff2',svg:'image/svg+xml'})[req.url.split('.').pop()])
  res.setHeader('Cache-Control','private, max-age=0, must-revalidate')
  return fs.createReadStream(f).pipe(res)
 }
 if(req.method==='GET'&&req.url==='/'){
 res.setHeader('Content-Type','text/html; charset=utf-8')
 return res.end(read(path.join(__dirname,'planner.html')).replace('/*RULES*/',()=>read(path.join(__dirname,'schedule.js'))))
 }
 if(req.headers['x-planner']!==(pc?'desktop':token))return send({},403)

 if(pc&&req.method==='GET'&&((house&&req.url==='/house')||(wifi&&req.url==='/android'))){
  const group=req.url==='/house'
  const info=group?house.info():wifi.info()
  let qr=''
  if(info.code){
   const QR=require('qrcode-terminal/vendor/QRCode'),q=new QR(5,1)
   q.addData((group?"PPGROUP:":"")+info.code);q.make()
   q.modules.forEach((row,y)=>row.forEach((on,x)=>{if(on)qr+='M'+x+' '+y+'h1v1h-1z'}))
  }
  return send({...info,qr,addresses:addresses()})
 }
 if(req.method==='GET'&&req.url==='/state')return send({...db.schedule,roomId:db.preferences.roomId,lists:db.preferences.lists||{},moves:(db.preferences.activityLog||[]).filter(m=>['move','pause'].includes(m.op)).map(m=>({op:m.op,from:m.args[0].slice(0,10),to:m.args[1],title:db.items[m.args[0]]?.title||'فعالیت تکراری'})),style:db.preferences.notebook||{},roadmap:db.career.roadmap,marked:db.career.marked||{},notes:Object.fromEntries(['language','career','reviews','personal'].map(k=>[k,(k==='personal'?db.preferences:db[k]).entries||[]])),habits:db.habits,habitHistory:db.habitHistory,theme:db.preferences.theme,vision:db.preferences.vision||{},visionWords:db.preferences.visionWords||{},books:db.preferences.books||{},letters:db.preferences.letters||{},decor:db.preferences.decor||{},pc,addresses:pc?addresses():[],links:pc?links:[],items:db.items,rev:db.rev})
 if(req.method!=='POST')return send({},404)
 let raw=''
 req.setEncoding('utf8').on('data',s=>{raw+=s;if(raw.length>16000)req.destroy()}).on('end',()=>{
 try{
 const {rev,id,item,on,op,args,address}=JSON.parse(raw)
 if(pc&&house&&req.url==='/house'){if(op==='host'&&!addresses().includes(address))throw Error();house.set(op,address);return send({})}
 if(pc&&wifi&&req.url==='/android'){if(address&&!addresses().includes(address))throw Error();wifi.set(address);return setTimeout(()=>send({}),300)}
 if(pc&&req.url==='/share'){on?enable(address):share();return setTimeout(()=>send({}),300)}
 if(pc&&req.url==='/exit'){share();send({});return setTimeout(quit,150)}
 if(!pc&&req.headers['x-planner']!==token)return send({},403)
 if(rev!==store.data.rev)return send({},409)
 if(req.url==='/action'&&(['plant','todo','move','habit','track','theme','style','restore-preset','personal','weeklyGoal','milestone','pause','language','career','reviews','vision','book','letter','decor'].includes(op))&&Array.isArray(args)&&args.every(x=>typeof x==='string')){
  store.action(op,args,rev);return send({})
 }
 if(req.url!=='/save')return send({},404)
 store.save(id,item,rev);send({})
 }catch{send({},422)}
 })
}
const server=http.createServer(handler).on('error',failed).listen(port,local,ready)
return ()=>{share();server.close()}
}
