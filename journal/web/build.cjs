// Builds a static, server-free demo of Planner Journal for GitHub Pages.
// Everything runs in the visitor's browser: changes are kept in localStorage, and the
// notebook starts from made-up sample data (never the owner's planner).
// Needs node:sqlite to write the sample data through the real storage and actions, so run it
// with Electron's node:  set ELECTRON_RUN_AS_NODE=1 & node_modules\electron\dist\electron.exe web\build.cjs
const fs=require('fs'),path=require('path'),os=require('os')
const journal=path.resolve(__dirname,'..'),out=path.join(__dirname,'dist')
const read=f=>fs.readFileSync(path.join(journal,f),'utf8').replaceAll('\r','')
const pkg=JSON.parse(read('package.json'))
const releases='https://github.com/sarah-gh/PersonalPlanner/releases'

// ---------- sample notebook ----------
const plan=`# برنامهٔ نمونه

| ساعت | دوشنبه | سه‌شنبه | چهارشنبه | پنجشنبه | جمعه | شنبه | یکشنبه |
|---|---|---|---|---|---|---|---|
| 10:00–11:00 | پیاده‌روی صبح | — | Shadowing انگلیسی | — | نظافت آشپزخانه | — | — |
| 11:00–12:00 | واژگان انگلیسی | مرور کانجی ژاپنی | — | درس ژاپنی | — | بازار محلی | — |
| 12:00–13:00 | — | — | — | — | تماس با خانواده | — | برانچ با دوستان |
| 14:00–16:00 | پروژهٔ شغلی: نمونه‌کار | کار شغلی: رزومه | — | شغلی: تمرین مصاحبه | — | — | — |
| 15:00–16:00 | — | — | کتاب‌خوانی | — | — | دیدار با دوستان | — |
| 16:00–17:00 | — | — | — | — | پادکست انگلیسی | — | — |
| 18:00–19:00 | آشپزی شام | خرید هفتگی | — | یوگا | — | — | برنامه‌ریزی هفتهٔ بعد |
| 20:00–21:00 | — | — | مدیتیشن | — | — | — | — |

## تعهدات معلق
`
const roadmap=`# مسیر شغلی نمونه

## پیشینه و هدف
یک برنامهٔ نمونه برای پیدا کردن نقش تازه در طراحی محصول.

## مرحلهٔ ۱ — شناخت مسیر
- [x] فهرست کردن مهارت‌های فعلی
- [x] پیدا کردن ۱۰ آگهی شغلی نمونه
- [ ] مقایسهٔ مهارت‌ها با آگهی‌ها

## مرحلهٔ ۲ — نمونه‌کار
- [ ] انتخاب سه پروژهٔ شاخص
- [ ] نوشتن داستان هر پروژه
- [ ] ساخت صفحهٔ نمونه‌کار

## مرحلهٔ ۳ — درخواست و مصاحبه
- [ ] به‌روز کردن رزومه
- [ ] تمرین سه مصاحبهٔ آزمایشی
- [ ] ارسال پنج درخواست
`
function sampleState(){
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'journal-demo-')),src=path.join(tmp,'src')
 fs.mkdirSync(path.join(src,'planning','weekly-reviews'),{recursive:true})
 const files={'AGENTS.md':'','planning/blank':'','planning/weekly-plan.md':plan,'planning/career-roadmap.md':roadmap,'planning/language-learning.md':'','planning/progress.md':''}
 for(const [f,t] of Object.entries(files))fs.writeFileSync(path.join(src,f),t)
 const store=require('../storage.cjs').open(tmp,src)
 const act=(op,args)=>store.action(op,args,store.data.rev)
 const {tasks,shift,idx}=require('../schedule.js')
 const today=new Date(Date.now()+32400000).toISOString().slice(0,10),monday=shift(today,-idx(today)),last=shift(monday,-7)
 // The seeded week only covers a fixed range; let it run a year either side of now.
 const d=store.data
 for(const [k,v] of [['palette','6'],['cover','auto'],['pattern','auto'],['title','دفتر نمونه']])act('style',[k,v])
 // Tick most of last week and the start of this one, so the bouquets have open flowers.
 const wide=()=>({...store.data,schedule:{...store.data.schedule,start:shift(monday,-364),end:shift(monday,364)}})
 const done=(day,keep)=>tasks(wide(),day).forEach((t,i)=>{if(keep(i))store.save(t.id,{title:t.title,time:t.time,cat:t.cat,done:true},store.data.rev)})
 for(let i=0;i<7;i++)done(shift(last,i),n=>n%3!==2)
 done(monday,()=>true);done(shift(monday,1),n=>n===0)
 act('habit',['آب کافی',shift(last,-7)]);act('habit',['کشش صبحگاهی',shift(last,-7)]);act('habit',['ده دقیقه کتاب',last])
 const habits=Object.keys(store.data.habits)
 for(let i=0;i<9;i++)habits.forEach((h,j)=>{if((i+j)%3)act('track',[h,shift(last,i),'yes'])})
 act('weeklyGoal',['add',monday,'','','دو بار پیاده‌روی و یک فصل کتاب'])
 act('personal',[shift(monday,1),'امروز آرام‌تر کار کردم و زودتر خوابیدم.','section','فکرهای امروز'])
 act('language',[monday,'ده واژهٔ تازه دربارهٔ سفر','section','واژگان انگلیسی'])
 act('reviews',[shift(last,6),'هفتهٔ خوبی بود؛ برنامه را سبک‌تر نگه داشتم.','section','دستاوردها'])
 const year=today.slice(0,4)
 for(const [t,a,n] of [['دویدن ۵ کیلومتر','0','برای حال خوب صبح‌ها'],['نمونه‌کار تازه','1',''],['گفت‌وگوی روان انگلیسی','2',''],['باغچهٔ کوچک روی بالکن','3',''],['سفر به کیوتو','4','پاییز، فصل برگ‌های قرمز'],['هر ماه یک روز بی‌گوشی','5','']])act('vision',['add','',t,a,n,year])
 act('vision',['word',year,'آرامش','','',''])
 act('vision',['done',Object.keys(store.data.preferences.vision)[0],'','','',''])
 for(const b of [['کتابی دربارهٔ عادت‌ها','—','done','280','280','5'],['شازده کوچولو','اگزوپری','done','110','110','4'],['رمانی برای سفر','—','reading','320','140','0'],['Clean Code','Robert C. Martin','reading','460','90','0'],['Norwegian Wood','Haruki Murakami','want','400','0','0']])act('book',['add','',...b,''])
 const sunday=shift(monday,6)
 act('letter',['add','',shift(sunday,-14),'سلام به خودم.\nاین دو هفته شلوغ بود، ولی گذشت.',shift(sunday,-7)])
 act('letter',['add','',shift(sunday,-7),'یادت باشد آرام قدم برداری.',shift(sunday,21)])
 const state=JSON.parse(JSON.stringify(store.data))
 state.schedule.start=shift(monday,-364);state.schedule.end=shift(monday,364)
 delete state.documents;state.preferences.instructions='';state.preferences.activityLog=[]
 state.suspended={}
 store.close();fs.rmSync(tmp,{recursive:true,force:true})
 return {base:monday,state}
}

// ---------- static site ----------
fs.rmSync(out,{recursive:true,force:true})
fs.mkdirSync(out,{recursive:true})
// Digi fonts carry a personal-use licence, so a public build leaves them out.
fs.cpSync(path.join(journal,'assets'),path.join(out,'assets'),{recursive:true,filter:f=>!path.basename(f).startsWith('digi')})
// Pages serve the site from /<repo>/, so absolute /assets/ links become relative ones:
// from the page they are assets/..., from a stylesheet inside assets/ they are just the file name.
const rel=s=>s.replaceAll('/assets/','assets/')
const relCss=s=>s.replaceAll('/assets/','')
for(const f of fs.readdirSync(path.join(out,'assets')).filter(f=>/\.(js|css)$/.test(f))){
 let s=fs.readFileSync(path.join(out,'assets',f),'utf8')
 if(f==='book.js')s=s.replace(",'digipaeez','diginegare','digiravi'",",'ganj','arefruqaa','ganj'").replace(/,8:tr\('دیجی[^}]+/,'')
 if(f==='book.js')s=s.replace("'● '+(db.pc?tr('محلی'):tr('متصل'))",'demoLabel()')
 if(f==='book.css')s=s.replace(/^@font-face\{font-family:digi.*$/gm,'')
 fs.writeFileSync(path.join(out,'assets',f),f.endsWith('.css')?relCss(s):rel(s))
}
const storage=read('storage.cjs')
const app=read('actions.cjs').replace(/^const \{tasks[^\n]+/,'const {tasks,date,shift,idx,checkSlot}=plannerRules').replace(/^const uid=.*$/m,'').replace('module.exports=apply','return apply')
const offline='const apply=(()=>{'+app+'})()\n'+storage.slice(storage.indexOf('const record='),storage.indexOf('function seed(')).replace("require('./schedule.js')",'plannerRules')+'\n'+read('replica.js')+'\n'+read('web/demo.js')
let html=read('planner.html')
 .replace('/*RULES*/',()=>read('schedule.js'))
 .replace(/if\(location.hash\)[\s\S]*?function toast/,()=>offline+'\nfunction toast')
 .replace(/async function pairing[\s\S]*?<\/script>/,'</script>')
 .replace("let selected=today()<'2026-12-21'?'2026-12-21':today()","let selected=today()")
 .replace("d.pc?'● '+tr('محلی'):'● '+tr('متصل')","demoLabel()")
 .replace('<title>Personal Planner</title>','<title>Planner Journal · demo</title><meta name="description" content="Planner Journal, a collage-style planner notebook. Online demo with sample data."><link rel="icon" href="assets/diary.png"><style>#demoGet{color:inherit;font-size:14px;text-underline-offset:3px;margin-inline-start:auto}#demoGet,#demoReset{white-space:nowrap}</style>')
 .replace('<button id=quit hidden>خروج</button>','<button id=quit hidden>خروج</button><a id=demoGet href="'+releases+'"></a><button id=demoReset onclick="resetDemo()"></button>')
for(const need of ['function demoLabel','async function api(url,payload)','plannerRules=','function validateTask'])if(!html.includes(need))throw Error('page is missing '+need)
if(html.includes("fetch('/'"))throw Error('server call left in page')
html=rel(html)
fs.writeFileSync(path.join(out,'index.html'),html)
new Function(html.split('<script>')[1].split('</script>')[0])
fs.writeFileSync(path.join(out,'demo.json'),JSON.stringify(sampleState()))
fs.writeFileSync(path.join(out,'.nojekyll'),'')
console.log('built',out,'version',pkg.version)
