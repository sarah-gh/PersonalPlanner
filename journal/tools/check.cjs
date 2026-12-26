// Visual and behaviour check for the journal-only pages and the bouquet motion.
// Works on a throwaway copy of the main database; nothing is written back.
// Run: journal\node_modules\electron\dist\electron.exe journal/tools/check.cjs --out=<dir>
const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path'),os=require('os')
const arg=k=>process.argv.find(a=>a.startsWith('--'+k+'='))?.split('=').slice(1).join('=')
const out=path.resolve(arg('out')||path.join(os.tmpdir(),'journal-check'))
fs.mkdirSync(out,{recursive:true})
const root=fs.mkdtempSync(path.join(os.tmpdir(),'journal-check-'))
app.setPath('userData',path.join(root,'profile'))
const wait=ms=>new Promise(r=>setTimeout(r,ms))
app.whenReady().then(async()=>{
 const log=[]
 try{
  const main=path.join(process.env.LOCALAPPDATA,'PersonalPlanner','Data','planner.sqlite')
  if(fs.existsSync(main)){const {DatabaseSync}=require('node:sqlite'),s=new DatabaseSync(main,{readOnly:true});s.prepare('VACUUM INTO ?').run(path.join(root,'planner.sqlite'));s.close()}
  const store=require('../storage.cjs').open(root,path.resolve(__dirname,'../..'))
  const act=(op,args)=>store.action(op,args,store.data.rev)
  for(const [k,v] of [['palette','6'],['cover','auto'],['pattern','auto'],['motion','standard'],['language','fa']])act('style',[k,v])
  const today=new Date(Date.now()+32400000).toISOString().slice(0,10),year=today.slice(0,4)
  // demo entries, only in the throwaway copy
  const dreams=[['دویدن ۵ کیلومتر',0,'برای حال خوب صبح‌ها'],['ارائه در یک meetup',1,''],['گفت‌وگوی روان انگلیسی',2,'بدون اضطراب در کلاس'],['سفر به کیوتو با خانواده',4,'پاییز، فصل برگ‌های قرمز'],['باغچهٔ کوچک روی بالکن',3,''],['هر ماه یک روز بی‌گوشی',5,'']]
  for(const [t,a,n] of dreams)act('vision',['add','',t,String(a),n,year])
  act('vision',['word',year,'آرامش','','',''])
  const firstDream=Object.keys(store.data.preferences.vision)[0];act('vision',['done',firstDream,'','','',''])
  for(const [t,au,st,p,r,rt] of [['کافه‌ای در توکیو','—','reading','320','140','0'],['Atomic Habits','James Clear','done','280','280','5'],['شازده کوچولو','اگزوپری','done','110','110','4'],['Norwegian Wood','Haruki Murakami','want','400','0','0'],['ملت عشق','الیف شافاک','want','520','0','0'],['Clean Code','Robert C. Martin','reading','460','90','0']])act('book',['add','',t,au,st,p,r,rt,''])
  const sunday=s=>{const d=new Date(s);d.setUTCDate(d.getUTCDate()+((7-d.getUTCDay())%7));return d.toISOString().slice(0,10)}
  const back=n=>new Date(Date.parse(sunday(today))-n*86400000).toISOString().slice(0,10)
  act('letter',['add','',back(14),'سلام به خودم.\nاین هفته سخت بود ولی تمام شد.',back(7)])
  act('letter',['add','',back(7),'یادت باشد که آرام قدم برداری.',back(-21)])
  const h1=act('habit',['آب کافی',back(20)]),habitIds=()=>Object.keys(store.data.habits)
  act('habit',['کشش صبحگاهی',back(20)])
  const pageOrder=[0,1,2,3,13,14,4,5,6,15,7,12,10,11,8,9]
  const port=39251
  await new Promise((ok,fail)=>require('../planner.cjs')(store,ok,()=>{},fail,port,null,null))
  const w=new BrowserWindow({width:1280,height:900,useContentSize:true,show:false,webPreferences:{backgroundThrottling:false,offscreen:true}})
  w.webContents.on('console-message',(e,...a)=>{const m=String(a[1]??e.message);if(!/Security Warning|Content-Security/.test(m))log.push('console: '+m)})
  const js=s=>w.webContents.executeJavaScript(s)
  const shot=async name=>fs.writeFileSync(path.join(out,name+'.png'),(await w.capturePage()).toPNG())
  await w.loadURL('http://127.0.0.1:'+port+'/')
  await js("window.__errors=[];addEventListener('error',e=>__errors.push(e.message));addEventListener('unhandledrejection',e=>__errors.push(String(e.reason)));true")
  await wait(1800)
  for(const lang of ['fa','en']){
   act('style',['language',lang]);await wait(3500)
   for(const [width,height] of [[1280,900],[390,844]]){
    w.setContentSize(width,height);await wait(500)
    for(const p of process.argv.includes('--all')?pageOrder:[13,14,15]){
     await js('stopTurn();section=0;go(selected,'+p+');window.scrollTo(0,0);true')
     await js('document.fonts.ready.then(()=>true)');await wait(1200)
     await js('document.getAnimations().forEach(a=>a.effect?.getComputedTiming().endTime!==Infinity&&a.finish());stopTurn();true');await wait(150)
     if(width<500){const h=await js('document.documentElement.scrollHeight');w.setContentSize(width,Math.min(h,5000));await wait(300)}
     await shot(lang+'-'+width+'-'+String(pageOrder.indexOf(p)).padStart(2,'0')+'-p'+p)
     if(width<500){w.setContentSize(width,height);await wait(200)}
    }
   }
  }
  act('style',['language','fa']);w.setContentSize(1280,900);await wait(3500)
  if(process.argv.includes('--pages-only')){log.push('errors: '+await js('JSON.stringify(window.__errors)'));console.log(log.join('\n'));fs.writeFileSync(path.join(out,'log.txt'),log.join('\n'));app.quit();return}

  // ---- bouquet: ticking one task must leave every other flower where it was ----
  const poses=()=>js("Object.fromEntries([...document.querySelectorAll('#left svg.c-bouquet .c-piece')].map(e=>[e.dataset.k,e.dataset.state+' '+e.style.transform]))")
  await js('stopTurn();go(today(),0);true');await wait(2500)
  const before=await poses()
  const target=await js("(()=>{const t=[...document.querySelectorAll('#right .task:not(.done)')][0];if(!t)return '';t.querySelector('.tick').click();return t.dataset.id})()")
  await wait(260);await shot('bloom-260ms')
  await wait(400);await shot('bloom-660ms')
  await wait(1200);await shot('bloom-done')
  const after=await poses()
  const moved=Object.keys(before).filter(k=>k!==target&&before[k]!==after[k])
  log.push('bouquet pieces: '+Object.keys(before).length+' → '+Object.keys(after).length+'; ticked '+target+' '+(before[target]||'').split(' ')[0]+' → '+(after[target]||'').split(' ')[0]+'; other pieces changed: '+moved.length)
  // untick it again so the copy is back where it started
  await js("document.querySelector('.task[data-id=\"'+CSS.escape("+JSON.stringify(target)+")+'\"] .tick')?.click();true");await wait(1600)
  log.push('after untick, same as before: '+(JSON.stringify(await poses())===JSON.stringify(before)))

  // ---- habits: adding a habit day grows a bud, ticking opens it in place ----
  await js('stopTurn();go(today(),3);true');await wait(2500)
  const hb=await poses()
  await js("document.querySelector('#right .grid button:not([disabled]):not(.picked)')?.click();true");await wait(300);await shot('habit-300ms');await wait(1500)
  const ha=await poses()
  log.push('habit pieces changed state: '+Object.keys(ha).filter(k=>hb[k]&&hb[k].split(' ')[0]!==ha[k].split(' ')[0]).length+', moved without state change: '+Object.keys(ha).filter(k=>hb[k]&&hb[k].split(' ')[0]===ha[k].split(' ')[0]&&hb[k]!==ha[k]).length)

  // ---- list grows: the posy shrinks smoothly instead of jumping ----
  await js('stopTurn();go(today(),0);true');await wait(2500)
  const g0=await js("document.querySelector('#left .c-group').style.transform")
  await js("save({id:today()+'_utest1',title:'کار آزمایشی',cat:3,time:''},db.rev);true");await wait(250)
  const mid=await js("getComputedStyle(document.querySelector('#left .c-group')).transform");await shot('grow-250ms');await wait(1200)
  const g1=await js("document.querySelector('#left .c-group').style.transform")
  log.push('group scale '+g0+' → '+g1+' (mid-animation matrix '+mid+')')

  // ---- sealing the Sunday letter ----
  await js('stopTurn();go(shift(today(),7),15);true');await wait(2000)
  await js("sealing=week.find(s=>idx(s)===6);action('letter',['add','',sealing,'نامهٔ آزمایشی',shift(sealing,28)]);true")
  await wait(700);await shot('seal-700ms');await wait(600);await shot('seal-1300ms');await wait(1200);await shot('seal-done')
  await js("openLetter(Object.entries(db.letters).sort((a,b)=>a[1].date.localeCompare(b[1].date))[0][0]);true");await wait(500);await shot('letter-open-500ms');await wait(1200);await shot('letter-open')
  await js('modal.close();true')
  log.push('errors: '+await js('JSON.stringify(window.__errors)'))
  fs.writeFileSync(path.join(out,'log.txt'),log.join('\n')||'no console output')
  console.log(log.join('\n'));console.log('saved to',out)
 }catch(e){console.error(e);process.exitCode=1}
 app.quit()
})
