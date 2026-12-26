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
// The demo opens in English, so the sample notebook is written in English too.
const plan=`# Sample plan

| Time | Mon | Tue | Wed | Thu | Fri | Sat | Sun |
|---|---|---|---|---|---|---|---|
| 10:00–11:00 | Morning walk | — | English shadowing | — | Kitchen clean-up | — | — |
| 11:00–12:00 | English vocabulary | Japanese kanji review | — | Japanese lesson | — | Farmers market | — |
| 12:00–13:00 | — | — | — | — | Call family | — | Brunch with friends |
| 14:00–16:00 | Portfolio project | Update résumé | — | Interview practice | — | — | — |
| 15:00–16:00 | — | — | Reading hour | — | — | Meet friends | — |
| 16:00–17:00 | — | — | — | — | English podcast | — | — |
| 18:00–19:00 | Cook dinner | Weekly groceries | — | Yoga | — | — | Plan next week |
| 20:00–21:00 | — | — | Meditation | — | — | — | — |

## تعهدات معلق
`
// Category of each sample title: 0 English, 1 Japanese, 2 career, 3 personal.
const sampleCats={'English shadowing':0,'English vocabulary':0,'English podcast':0,'Japanese kanji review':1,'Japanese lesson':1,'Portfolio project':2,'Update résumé':2,'Interview practice':2}
const roadmap=`# Sample career path

## Background and goal
A sample plan for moving into a product design role.

## Step 1 — Explore the path
- [x] List current skills
- [x] Collect ten sample job posts
- [ ] Compare skills with the posts

## Step 2 — Portfolio
- [ ] Pick three key projects
- [ ] Write the story of each project
- [ ] Build the portfolio page

## Step 3 — Apply and interview
- [ ] Update the résumé
- [ ] Do three mock interviews
- [ ] Send five applications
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
 for(const [k,v] of [['palette','6'],['cover','auto'],['pattern','auto'],['language','en'],['title','My sample notebook']])act('style',[k,v])
 // Tick most of last week and the start of this one, so the bouquets have open flowers.
 const wide=()=>({...store.data,schedule:{...store.data.schedule,start:shift(monday,-364),end:shift(monday,364)}})
 const done=(day,keep)=>tasks(wide(),day).forEach((t,i)=>{if(keep(i))store.save(t.id,{title:t.title,time:t.time,cat:sampleCats[t.title]??3,done:true},store.data.rev)})
 for(let i=0;i<7;i++)done(shift(last,i),n=>n%3!==2)
 done(monday,()=>true);done(shift(monday,1),n=>n===0)
 act('habit',['Drink enough water',shift(last,-7)]);act('habit',['Morning stretch',shift(last,-7)]);act('habit',['Ten minutes of reading',last])
 const habits=Object.keys(store.data.habits)
 for(let i=0;i<9;i++)habits.forEach((h,j)=>{if((i+j)%3)act('track',[h,shift(last,i),'yes'])})
 act('weeklyGoal',['add',monday,'','','Two walks and one book chapter'])
 act('personal',[shift(monday,1),'Worked at a calmer pace today and went to bed early.','section','فکرهای امروز'])
 act('language',[monday,'Ten new words about travel','section','واژگان انگلیسی'])
 act('reviews',[shift(last,6),'A good week: I kept the plan light.','section','دستاوردها'])
 const year=today.slice(0,4)
 for(const [t,a,n] of [['Run 5 km','0','For calm mornings'],['A fresh portfolio','1',''],['Fluent English conversations','2',''],['A small balcony garden','3',''],['Trip to Kyoto','4','In autumn, for the red leaves'],['One phone-free day a month','5','']])act('vision',['add','',t,a,n,year])
 act('vision',['word',year,'Calm','','',''])
 act('vision',['done',Object.keys(store.data.preferences.vision)[0],'','','',''])
 for(const b of [['A book about habits','—','done','280','280','5'],['The Little Prince','Antoine de Saint-Exupéry','done','110','110','4'],['A novel for the trip','—','reading','320','140','0'],['Clean Code','Robert C. Martin','reading','460','90','0'],['Norwegian Wood','Haruki Murakami','want','400','0','0']])act('book',['add','',...b,''])
 const sunday=shift(monday,6)
 act('letter',['add','',shift(sunday,-14),'Hello, me.\nThese two weeks were busy, but they are behind you now.',shift(sunday,-7)])
 act('letter',['add','',shift(sunday,-7),'Remember to take it one calm step at a time.',shift(sunday,21)])
 // A ready-made scrapbook on this week, so visitors see the Decorate game straight away.
 act('decor',['w-'+monday,JSON.stringify([
  {k:'t-gingham',side:'L',x:30,y:44,w:28,r:-14},{k:'f-tulip',side:'L',x:88,y:34,w:12,r:8},{k:'o-butterfly',side:'L',x:12,y:30,w:11,r:-12,v:2},
  {k:'w-chip',side:'L',x:80,y:62,w:20,r:-5,v:1,t:'good week'}])])
 const state=JSON.parse(JSON.stringify(store.data))
 for(const day of state.schedule.week)for(const t of day)if(sampleCats[t.title]!==undefined)t.cat=sampleCats[t.title];else t.cat=3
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
