const {app,BrowserWindow,Menu,dialog,shell}=require('electron')
const fs=require('fs'),path=require('path')
const linux=process.platform==='linux'
const dataHome=process.env.XDG_DATA_HOME
const root=linux
 ?path.join(dataHome&&path.isAbsolute(dataHome)?dataHome:path.join(app.getPath('home'),'.local','share'),'personal-planner-journal','Data')
 :path.join(process.env.LOCALAPPDATA,'PersonalPlanner Journal','Data')
if(linux)process.umask(0o077)
const backups=path.join(root,'Backups')
// Journal edition: own port and data folder so it can run next to the main app.
const port=39228,url='http://127.0.0.1:'+port+'/'
const mainRoot=linux?path.join(root,'..','..','personal-planner','Data'):path.join(process.env.LOCALAPPDATA,'PersonalPlanner','Data')
let win,store,stop,wifi,house
if(process.platform==='win32')app.setAppUserModelId('PersonalPlanner.Journal')
function report(e){dialog.showErrorBox('Personal Planner',e.message)}
function action(label,fn){
 return {label,click:()=>{try{fn()}catch(e){report(e)}}}
}
function auto(){try{store.backup('auto')}catch(e){report(e)}}
// First start: copy a consistent snapshot of the main app's database (read-only on the source).
function seedFromMain(){
 const file=path.join(root,'planner.sqlite'),main=path.join(mainRoot,'planner.sqlite')
 if(fs.existsSync(file)||!fs.existsSync(main))return false
 fs.mkdirSync(root,{recursive:true})
 const {DatabaseSync}=require('node:sqlite'),src=new DatabaseSync(main,{readOnly:true})
 try{src.prepare('VACUUM INTO ?').run(file)}finally{src.close()}
 return true
}
function start(){
 const pointer=path.join(__dirname,'source.txt')
 const source=fs.existsSync(pointer)?fs.readFileSync(pointer,'utf8').trim():__dirname
 const seeded=seedFromMain()
 store=require('./storage.cjs').open(root,fs.existsSync(source)?source:__dirname)
 // The copy opens in the collage edition; the other editions stay available in Studio.
 if(seeded||!store.data.preferences.notebook?.palette)for(const [k,v] of [['palette','6'],['cover','auto'],['pattern','auto']])store.action('style',[k,v],store.data.rev)
 auto();setInterval(auto,3600000)
 win=new BrowserWindow({width:1200,height:900,backgroundColor:'#10101c',webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}})
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',(e,u)=>{if(u!==url)e.preventDefault()})
 let menuEnglish
 function localizeMenu(language){
  const english=language==='en'
  if(menuEnglish===english)return
  menuEnglish=english
  const label=(fa,en)=>english?en:fa
 Menu.setApplicationMenu(Menu.buildFromTemplate([{label:label('داده‌ها','Data'),submenu:[
 action(label('پشتیبان‌گیری دستی','Back up now'),()=>shell.showItemInFolder(store.backup())),
 action(label('پوشهٔ پشتیبان‌ها','Backup folder'),()=>shell.openPath(backups)),
 action(label('خروجی JSON','Export JSON'),()=>{
  const p=dialog.showSaveDialogSync(win,{defaultPath:path.join(backups,'planner-'+Date.now()+'.json'),filters:[{name:'JSON',extensions:['json']}]})
  if(p){store.exportJSON(p);shell.showItemInFolder(p)}
 }),
 action(label('بازیابی SQLite یا ورود JSON','Restore SQLite or import JSON'),()=>{
  const [p]=dialog.showOpenDialogSync(win,{defaultPath:backups,properties:['openFile'],filters:[{name:'Planner',extensions:['sqlite','json']}]})||[]
  if(!p)return
  if(dialog.showMessageBoxSync(win,{message:label('همهٔ داده‌های فعلی با این نسخه جایگزین شوند؟ از وضعیت فعلی ابتدا پشتیبان گرفته می‌شود.','Replace all current data with this version? A backup will be created first.'),detail:p,buttons:[label('لغو','Cancel'),label('بازیابی','Restore')],defaultId:0,cancelId:0})===1){
   store.restore(p);win.reload()
  }
 }),
 {type:'separator'},{role:'quit',label:label('خروج','Quit')}
 ]},{label:label('نمایش','View'),submenu:[{role:'reload',label:label('بارگذاری دوباره','Reload')},{role:'zoomIn',label:label('بزرگ‌نمایی','Zoom in')},{role:'zoomOut',label:label('کوچک‌نمایی','Zoom out')},{role:'resetZoom',label:label('اندازهٔ اصلی','Actual size')},{role:'togglefullscreen',label:label('تمام‌صفحه','Toggle full screen')}]}]))
 }
 localizeMenu(store.data.preferences.notebook?.language)
 const safe=require('electron').safeStorage
 const secrets=linux?{
  isEncryptionAvailable:()=>safe.isEncryptionAvailable()&&safe.getSelectedStorageBackend()!=='basic_text',
  encryptString(value){if(!this.isEncryptionAvailable())throw Error('Unlock your desktop keyring');return safe.encryptString(value)},
  decryptString(value){if(!this.isEncryptionAvailable())throw Error('Unlock your desktop keyring');return safe.decryptString(value)}
 }:safe
 // Household and phone sync stay off in this edition: it works on a copy of the data.
 stop=require('./planner.cjs')(store,()=>win.loadURL(url),()=>app.quit(),e=>{report(e);app.quit()},port,null,null,localizeMenu)
}
if(!app.requestSingleInstanceLock())app.quit()
else{
 app.on('second-instance',()=>{if(win){win.restore();win.focus()}})
 app.on('window-all-closed',()=>app.quit())
 app.on('will-quit',()=>{house?.close();wifi?.close();stop?.();store?.close()})
 app.whenReady().then(start).catch(e=>{report(e);app.quit()})
}

