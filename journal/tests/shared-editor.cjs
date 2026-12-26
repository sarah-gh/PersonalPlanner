const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path'),assert=require('assert/strict')
const root=fs.mkdtempSync(path.join(require('os').tmpdir(),'planner-journal-'))
app.setPath('userData',path.join(root,'profile'))
const dir=path.resolve(__dirname,'../../docs/proofs')
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
function finish(e){fs.writeFileSync(path.join(dir,'editor-result.txt'),e?String(e.stack):'PASS');app.exit(e?1:0)}
setTimeout(()=>finish(Error('timeout')),55000)
app.whenReady().then(()=>{
 const store=require('../storage.cjs').open(root,path.resolve(__dirname,'../..'))
 const stop=require('../planner.cjs')(store,async()=>{
 try{
 const w=new BrowserWindow({width:1100,height:550,frame:false,useContentSize:true,show:false,webPreferences:{backgroundThrottling:false}})
 const wc=w.webContents,js=s=>wc.executeJavaScript(s)
 const wait=async expr=>{for(let i=0;i<50;i++){if(await js(expr))return;await sleep(80)}throw Error(expr)}
 const capture=async name=>{
  await js("document.getAnimations().forEach(a=>a.effect?.getComputedTiming().endTime!==Infinity&&a.finish());true")
  await sleep(150)
  await wc.capturePage(undefined,{stayHidden:true,stayAwake:true});await sleep(240)
  const image=await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})
  fs.writeFileSync(path.join(dir,'journal-'+name+'.png'),image.crop({x:Math.floor((image.getSize().width-680)/2),y:0,width:680,height:image.getSize().height}).toPNG())
 }
 await w.loadURL('http://127.0.0.1:39239/')
 await wait('!!db')
 await js("db.roomId='demo';db.lists={demo:{sample:{title:'کریسمس مارکت',author:'همه',time:'18:00',day:'2026-12-20'}}};tab(10);todoChange('demo','sample','edit');true")
 await sleep(350)
 await capture('shared-editor')
 assert(await js("modal.scrollWidth<=modal.clientWidth&&modal.scrollHeight<=modal.clientHeight&&$('what').value==='کریسمس مارکت'"))
 w.setContentSize(1200,850)
 await js("modal.close();db.lists.demo=Object.fromEntries(['شیر','پنیر','تخم مرغ','نان','گوجه','خیار','سیب','برنج','چای','ماست'].map((title,i)=>['item'+i,{title,day:'',author:'همه',group:'خرید سوپر',done:i<2}]));render()")
 await sleep(1150)
 const rect=await js("(()=>{const r=document.querySelector('.quick-board').getBoundingClientRect();return {x:Math.floor(r.x),y:Math.floor(r.y),width:Math.floor(r.width),height:Math.floor(r.height)}})()")
 const listShot=await wc.capturePage(rect,{stayHidden:true,stayAwake:true})
 fs.writeFileSync(path.join(dir,'shopping-list.png'),listShot.toPNG())
 assert(await js("document.querySelectorAll('.quick-item').length===10&&document.querySelector('.quick-item').offsetHeight<=40"))
 stop();store.close();finish()
 }catch(e){finish(e)}
 },()=>app.quit(),finish,39239)
}).catch(finish)
app.on('window-all-closed',()=>{})
