const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path')
const root=fs.mkdtempSync(path.join(require('os').tmpdir(),'preview-book-'))
app.setPath('userData',path.join(root,'profile'))
process.chdir(path.resolve(__dirname,'../../docs'))
fs.mkdirSync('proofs',{recursive:true})
function finish(e){fs.writeFileSync('proofs/status.txt',e?String(e.stack):'PASS');app.exit(e?1:0)}
setTimeout(()=>finish(Error('timeout')),60000)
app.whenReady().then(()=>{
 const store=require('../storage.cjs').open(root,path.resolve(__dirname,'../..'))
 const stop=require('../planner.cjs')(store,async()=>{
 try{
 for(const width of [1200,375]){
 const w=new BrowserWindow({width,height:900,frame:false,useContentSize:true,show:false,webPreferences:{backgroundThrottling:false}})
 const js=s=>w.webContents.executeJavaScript(s)
 w.webContents.on('console-message',(_,a,b)=>fs.appendFileSync('proofs/log.txt',String(b||a.message)+'\n'))
 await w.loadURL('http://127.0.0.1:39239/')
 await new Promise(r=>setTimeout(r,900))
 const reports=process.argv.includes('--reports')
 if(reports)await js(`db.style.palette='1';db.start='2026-12-01'
 for(let n=0;n<7;n++){
  const date=shift('2026-12-07',n)
  tasks(date).slice(0,3+n).forEach(t=>db.items[t.id]={...t,done:true})
  for(const rating of ['mood','energy'])db.notes.personal.push({date,rating,score:1+(n+(rating==='mood'?3:1))%5,note:'test'})
 }
 true`)
 const art=process.argv.includes('--art')
 const edges=process.argv.includes('--edges')
 for(const i of (art?(width===1200?[3,1,2,4,5,0,9]:[3,9]):reports?[1,12,13,2]:edges?(width===1200?[5,1,'flip']:[1]):[1,2,3,4,5,8])){
 if(i==='flip'){
 await js("window.scrollTo(0,0);go('2026-12-28');turning.shadowRoot.getAnimations().forEach(a=>{a.pause();a.currentTime=220});true")
 }else{
 if(art)await js("db.style.palette='"+(i===9?3:i)+"';go('"+(i===9?'2026-12-21':'2026-12-26')+"',0);stopTurn();window.scrollTo(0,0)")
 else if(reports)await js("section="+Number(i===13)+";go('2026-12-07',"+Math.min(i,12)+");stopTurn();window.scrollTo(0,0)")
 else await js("db.style.palette='"+(i===8?1:i)+"';go('2026-12-21',"+(i===8?8:0)+")")
 await js('document.fonts.ready.then(()=>true)')
 await new Promise(r=>setTimeout(r,680))
 await js('document.getAnimations().forEach(a=>a.effect?.getComputedTiming().endTime!==Infinity&&a.finish());true')
 if(art&&width===375&&i===9)await js("document.querySelector('#left').scrollIntoView();true")
 if(reports&&i===1&&width===375)await js("document.querySelector('.checkin').scrollIntoView({block:'center'});true")
 if(edges)await js('window.scrollTo(0,document.body.scrollHeight);true')
 }
 await js('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
 await w.webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})
 await new Promise(r=>setTimeout(r,150))
 const sizes=await js('[innerWidth,document.documentElement.scrollWidth,document.documentElement.clientWidth,document.querySelectorAll("article").length]')
 fs.appendFileSync('proofs/sizes.txt',width+' '+i+' '+sizes.join(' ')+'\n')
 const image=await w.webContents.capturePage(undefined,{stayHidden:true,stayAwake:true})
 fs.writeFileSync('proofs/'+(art?'garden-':reports?'report-':edges?'binding-':'edition-')+(width===1200?'':'mobile-')+i+'.png',image.resize({width:Math.min(900,width)}).toPNG())
 }
 w.destroy()
 }
 stop();store.close();finish()
 }catch(e){finish(e)}
 },()=>app.quit(),finish,39239)
}).catch(finish)
app.on('window-all-closed',()=>{})
