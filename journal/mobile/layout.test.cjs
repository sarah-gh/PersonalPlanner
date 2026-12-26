const {app,BrowserWindow}=require('electron'),fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert/strict')
app.setPath('userData',fs.mkdtempSync(path.join(require('os').tmpdir(),'planner-android-test-')))
const root=path.resolve(__dirname,'android/app/src/main/assets/public')
function finish(err){fs.writeFileSync(path.join(__dirname,'tooling/layout-test.txt'),err?String(err.stack):'PASS');app.exit(err?1:0)}
setTimeout(()=>finish(Error('timeout')),55000)
app.whenReady().then(()=>{
 const server=http.createServer((req,res)=>{
 const f=path.resolve(root,'.'+(req.url==='/'?'/index.html':req.url))
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404).end();return}
 if(req.url==='/'){
 res.setHeader('Content-Type','text/html;charset=utf-8')
 res.end(fs.readFileSync(f,'utf8').replace('<head>',`<head><script>
 let sample={version:0,conflicts:[],pending:0}
 window.Capacitor={Plugins:{Notebook:{request:async m=>{
 if(['host','leave','join'].includes(m.op)){
  sample.state??=m.initial
  sample.groupMode=m.op==='leave'?'':'peer'
  sample.state.preferences.roomId=sample.groupMode?'testroom':''
  sample.version++
 }
 if(m.op==='put'){sample.state=m.state;sample.version++;sample.pending++;window.lastChange=m.change}
 return JSON.parse(JSON.stringify(sample))
 }}}}
 </script>`))
 }else res.end(fs.readFileSync(f))
 }).listen(39238,'127.0.0.1',async()=>{
 try{
 const w=new BrowserWindow({show:false,frame:false,useContentSize:true,width:390,height:850,webPreferences:{backgroundThrottling:false}})
 const js=s=>w.webContents.executeJavaScript(s)
 await w.loadURL('http://127.0.0.1:39238/')
 await new Promise(r=>setTimeout(r,900))
 assert.equal(await js('!!db'),true)

 await js('checkImport(portableState(localState));true')
 const fonts=await js("Promise.all([...document.fonts].map(async f=>{await f.load();return f.family}))")
 assert.equal(new Set(fonts).size,11)
 const errors=[]
 for(const width of [320,360,390,430]){
 w.setContentSize(width,800)
 await new Promise(r=>setTimeout(r,80))
 for(const language of ['fa','en']){
 await js("db.style={motion:'off',language:'"+language+"'};render()")
 for(let i=0;i<13;i++){
 const result=await js("(()=>{$('allPages').click();modal.querySelectorAll('[data-jump]')["+i+"].click();const n=$('tabs');return [page,document.documentElement.scrollWidth-document.documentElement.clientWidth,n.scrollWidth-n.clientWidth,n.scrollHeight-n.clientHeight,!!$('right').textContent,!!$('left').textContent]})()")
 if(result.join()!=[i,0,0,0,true,true].join())errors.push([width,language,i,...result])
 }
 }}
 assert(!errors.length,JSON.stringify(errors.slice(0,12)))
  server.close();finish()
 }catch(e){finish(e)}
 })
})


