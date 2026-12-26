const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path'),assert=require('assert/strict')
const root=fs.mkdtempSync(path.join(require('os').tmpdir(),'planner-mandalas-'))
app.setPath('userData',path.join(root,'profile'))
const dir=path.resolve(__dirname,'../../docs/proofs')
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
function finish(e){fs.writeFileSync(path.join(dir,'mandalas-result.txt'),e?String(e.stack):'PASS');app.exit(e?1:0)}
setTimeout(()=>finish(Error('timeout')),55000)
app.whenReady().then(()=>{
 const store=require('../storage.cjs').open(root,path.resolve(__dirname,'../..'))
 const stop=require('../planner.cjs')(store,async()=>{
 try{
 const w=new BrowserWindow({width:1380,height:1020,frame:false,useContentSize:true,show:false,webPreferences:{backgroundThrottling:false}})
 const wc=w.webContents,js=s=>wc.executeJavaScript(s)
 const wait=async expr=>{for(let i=0;i<50;i++){if(await js(expr))return;await sleep(80)}throw Error(expr)}
 const capture=async name=>{
  await js("document.getAnimations().forEach(a=>a.effect?.getComputedTiming().endTime!==Infinity&&a.finish());true")
  await sleep(150)
  await wc.capturePage(undefined,{stayHidden:true,stayAwake:true});await sleep(240)
  const image=await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})
  fs.writeFileSync(path.join(dir,'mandalas-'+name+'.png'),image.resize({width:Math.min(1170,image.getSize().width)}).toPNG())
 }
 await w.loadURL('http://127.0.0.1:39245/')
 await wait('!!db')
 const check=async expr=>assert(await js(expr),expr)
 const click=async selector=>js('document.querySelector('+JSON.stringify(selector)+').click()')
 await js("go('2026-12-21',0);stopTurn()")

 await js("go('2026-12-21',8);stopTurn()")
 await check("document.querySelectorAll('.edition .mandala image').length===6")
 await js("document.querySelector('.themes').scrollIntoView({block:'center'})")
 await capture('studio')
 await js("window.scrollTo(0,0)")

 await js("go('2026-12-21',0);stopTurn()")
 for(let i=0;i<6;i++){
  await js("db.style={palette:"+i+"};render();stopTurn()")
  await check("document.querySelector('.mandala').dataset.pattern==='"+i+"'")
  await check("document.querySelectorAll('.mandala .paint').length===count(all)")
 }
 await js("db.style={palette:5};render();stopTurn()")
 await capture('night')
 await js("db.style={palette:3};render();stopTurn()")
 await capture('sakura')
 await js("const gallery=document.createElement('div');gallery.style='position:fixed;inset:0;z-index:9999;display:grid;grid-template-columns:repeat(3,1fr);background:#fffbfb;direction:ltr';document.body.append(gallery);gallery.innerHTML=[1,0,3,5,2,4].map(i=>'<div style=\"display:grid;justify-items:center;align-content:center;gap:6px;--paper:#fffafa;--ink:#4f375a;--rose:#b9849e\">'+mandala([],i,pigments(i),true).replace('class=mandala','style=width:404px')+'<h2>'+palettes[i][0]+'</h2></div>').join('')")
 await capture('collection')
 stop();store.close();finish()
 }catch(e){finish(e)}
 },()=>app.quit(),finish,39245)
}).catch(finish)
app.on('window-all-closed',()=>{})
