// Screenshots of every page of the journal edition on a throwaway copy of the main database.
// Run: journal\node_modules\electron\dist\electron.exe journal/tools/shots.cjs --out=<dir> [--palette=6]
const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path'),os=require('os')
const arg=k=>process.argv.find(a=>a.startsWith('--'+k+'='))?.split('=').slice(1).join('=')
const out=path.resolve(arg('out')||path.join(os.tmpdir(),'journal-shots')),palette=arg('palette')||'6'
fs.mkdirSync(out,{recursive:true})
const root=fs.mkdtempSync(path.join(os.tmpdir(),'journal-shots-'))
app.setPath('userData',path.join(root,'profile'))
const wait=ms=>new Promise(r=>setTimeout(r,ms))
app.whenReady().then(async()=>{
 const log=[]
 try{
  const main=path.join(process.env.LOCALAPPDATA,'PersonalPlanner','Data','planner.sqlite')
  if(fs.existsSync(main)){const {DatabaseSync}=require('node:sqlite'),s=new DatabaseSync(main,{readOnly:true});s.prepare('VACUUM INTO ?').run(path.join(root,'planner.sqlite'));s.close()}
  const store=require('../storage.cjs').open(root,path.resolve(__dirname,'../..'))
  for(const [k,v] of [['palette',palette],['cover','auto'],['pattern','auto'],['motion','standard']])store.action('style',[k,v],store.data.rev)
  const port=39249
  await new Promise((ok,fail)=>require('../planner.cjs')(store,ok,()=>{},fail,port,null,null))
  const w=new BrowserWindow({width:1280,height:900,useContentSize:true,show:false,webPreferences:{backgroundThrottling:false,offscreen:true}})
  w.webContents.on('console-message',(e,...a)=>{const m=String(a[1]??e.message);if(!/Security Warning|Content-Security/.test(m))log.push(m)})
  const js=s=>w.webContents.executeJavaScript(s)
  const shot=async name=>fs.writeFileSync(path.join(out,name+'.png'),(await w.capturePage()).toPNG())
  await w.loadURL('http://127.0.0.1:'+port+'/')
  await wait(1500)
  for(const lang of ['fa','en']){
   store.action('style',['language',lang],store.data.rev);await wait(3500)
   for(const [width,height] of [[1280,900],[390,844]]){
    w.setContentSize(width,height);await wait(500)
    for(let p=0;p<13;p++){
     await js('stopTurn();go(selected,'+p+');window.scrollTo(0,0);true')
     await js('document.fonts.ready.then(()=>true)');await wait(900)
     await js('document.getAnimations().forEach(a=>a.effect?.getComputedTiming().endTime!==Infinity&&a.finish());stopTurn();true');await wait(150)
     if(width<500){const h=await js('document.documentElement.scrollHeight');w.setContentSize(width,Math.min(h,5000));await wait(300)}
     await shot(lang+'-'+width+'-'+p)
     if(width<500){w.setContentSize(width,height);await wait(200)}
    }
   }
  }
  // a frame in the middle of a page turn, and a habit tick blooming
  store.action('style',['language','fa'],store.data.rev);w.setContentSize(1280,900);await wait(3500)
  await js('stopTurn();go(today(),0);true');await wait(1200)
  await js("go(shift(selected,7),0);turning.shadowRoot.getAnimations().forEach(a=>{a.pause();a.currentTime=200});true");await wait(400)
  await shot('turn-mid');await js('stopTurn();true')
  log.push('errors: '+await js('String(window.__errors||"none")'))
  fs.writeFileSync(path.join(out,'log.txt'),log.join('\n')||'no console output')
  console.log('saved to',out)
 }catch(e){console.error(e);process.exitCode=1}
 app.quit()
})
