const fs=require('node:fs'),path=require('node:path'),{DatabaseSync}=require('node:sqlite')
const join=path.join,read=p=>fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'')
const record=x=>x&&typeof x==='object'&&!Array.isArray(x)
function check(ok){if(!ok)throw Error('Invalid or unsupported planner data')}
function validateTask(id,t){
 check(/^\d{4}-\d\d-\d\d_[a-z0-9-]+$/.test(id)&&record(t)&&typeof t.title==='string'&&t.title.trim()&&t.title.length<=120)
 check(t.cat===undefined||[0,1,2,3].includes(t.cat))
 for(const k of ['done','deleted'])check(t[k]===undefined||typeof t[k]==='boolean')
 if(t.time)check(typeof t.time==='string'&&/^([01]\d|2[0-3]):[0-5]\d–([01]\d|2[0-3]):[0-5]\d$/.test(t.time)&&t.time.slice(0,5)<t.time.slice(-5))
}
const groups=['habits','habitHistory','language','career','reviews','preferences','suspended','documents','schedule']
function validate(d){
 check(d.format===1&&Number.isSafeInteger(d.rev)&&d.rev>=0&&record(d.items)&&Array.isArray(d.history))
 for(const [id,t] of Object.entries(d.items))validateTask(id,t)
 for(const h of d.history){check(typeof h.at==='string');validateTask(h.id,h.item)}
 for(const k of groups)check(record(d[k]))
 const {week,start,end,rules=[],pauses={}}=d.schedule
 const {date}=require('./schedule.js')
 date(start);date(end)
 check(Array.isArray(rules)&&record(pauses))
 for(const r of rules){
  date(r.start);date(r.end);check(/^r[a-z0-9-]+$/.test(r.key))
  validateTask(r.start+'_'+r.key,r)
 }
 for(const list of Object.values(pauses)){
  check(Array.isArray(list))
  for(const p of list){date(p.from);date(p.to)}
 }
 for(const h of Object.values(d.habits)){check(typeof h.title==='string');date(h.start)}
 for(const h of Object.values(d.habitHistory))check(record(h))
 if(d.preferences.notebook!==undefined)check(record(d.preferences.notebook))
 if(d.preferences.decor!==undefined)check(record(d.preferences.decor)&&Object.values(d.preferences.decor).every(Array.isArray))
 for(const k of ['vision','visionWords','books','letters'])if(d.preferences[k]!==undefined)check(record(d.preferences[k])&&Object.values(d.preferences[k]).every(v=>k==='visionWords'?typeof v==='string':record(v)))
 for(const l of Object.values(d.preferences.letters||{})){date(l.date);date(l.openOn);check(typeof l.body==='string')}
 if(d.career.marked!==undefined)check(record(d.career.marked))
 if(d.preferences.activityLog!==undefined)check(Array.isArray(d.preferences.activityLog)&&d.preferences.activityLog.every(m=>m&&typeof m.op==='string'&&Array.isArray(m.args)))
 for(const k of ['language','career','reviews','preferences']){
  const entries=d[k].entries??[]
  check(Array.isArray(entries))
  for(const entry of entries){date(entry.date);check(typeof entry.note==='string')}
 }
 check(Array.isArray(week)&&week.length===7&&week.every(a=>Array.isArray(a)&&a.every(t=>typeof t?.title==='string'&&(!t.time||typeof t.time==='string'))))
 check(Number.isFinite(Date.parse(start))&&Number.isFinite(Date.parse(end))&&start<=end)
 for(const k of ['weekly-plan','career-roadmap','language-learning','progress'])check(typeof d.documents[k]==='string')
 return d
}
function seed(dir){
 if(fs.existsSync(join(dir,'..','planning','weekly-plan.md'))&&!fs.existsSync(join(dir,'AGENTS.md')))dir=path.dirname(dir)
 const plan=fs.existsSync(join(dir,'planning'))?join(dir,'planning'):dir
 const documents={}
 for(const k of ['weekly-plan','career-roadmap','language-learning','progress'])documents[k]=read(join(plan,k+'.md'))
 const week=Array.from({length:7},()=>[])
 for(const row of documents['weekly-plan'].split('\n')){
  const [time,...cells]=row.split('|').slice(1,-1).map(x=>x.trim())
  if(/^\d\d:\d\d–/.test(time))cells.forEach((title,i)=>{if(title!=='—')week[i].push({time,title})})
 }
 if(!fs.existsSync(join(plan,'blank'))){
 check(week[0].length)
 week[5].push({title:'روزنگار'})
 week[6].push(...['مرور کانجی','مرور هفتهٔ پیش رو','روزنگار'].map(title=>({title})))
 }
 const reviews={}
 for(const name of fs.readdirSync(join(plan,'weekly-reviews')))if(name.endsWith('.md'))reviews[name]=read(join(plan,'weekly-reviews',name))
 const legacy=join(dir,'planner-data.json')
 if(fs.existsSync(legacy+'.tmp'))throw Error('Unresolved legacy file: '+legacy+'.tmp')
 const old=fs.existsSync(legacy)?JSON.parse(read(legacy)):{rev:0,items:{},history:[]}
 check(Object.keys(old).every(k=>['rev','items','history'].includes(k)))
 return validate({...old,format:1,documents,reviews,schedule:{week,start:'2026-12-21',end:'2027-01-17'},
 preferences:{timezone:'Asia/Tokyo',locale:'fa',instructions:read(join(dir,'AGENTS.md'))},suspended:{notes:documents['weekly-plan'].split('## تعهدات معلق').pop()},
 habits:{},habitHistory:{},career:{roadmap:documents['career-roadmap']},language:{plan:documents['language-learning'],progress:documents.progress}})
}
function snapshot(db){
 check(db.prepare('PRAGMA user_version').get().user_version===1)
 const docs=Object.fromEntries(db.prepare('SELECT * FROM documents').all().map(r=>[r.name,JSON.parse(r.body)]))
 const items=Object.fromEntries(db.prepare('SELECT * FROM tasks').all().map(r=>[r.id,JSON.parse(r.body)]))
 const history=db.prepare('SELECT body FROM history ORDER BY seq').all().map(r=>JSON.parse(r.body))
 return validate({...docs,format:1,rev:db.prepare('SELECT rev FROM meta').get().rev,items,history})
}
function load(file){
 if(file.toLowerCase().endsWith('.json'))return validate(JSON.parse(read(file)))
 const db=new DatabaseSync(file,{readOnly:true})
 try{db.exec('PRAGMA trusted_schema=OFF;BEGIN');check(db.prepare('PRAGMA integrity_check').get().integrity_check==='ok');return snapshot(db)}
 finally{db.close()}
}
function open(root,source){
 fs.mkdirSync(root,{recursive:true})
 const file=join(root,'planner.sqlite'),fresh=!fs.existsSync(file)
 const initial=fresh?seed(source):null
 const db=new DatabaseSync(file)
 db.exec('PRAGMA trusted_schema=OFF; PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL')
 function tx(fn){
  db.exec('BEGIN IMMEDIATE')
  try{fn();db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}
 }
 function write(d){
  db.exec('DELETE FROM documents; DELETE FROM tasks; DELETE FROM history; DELETE FROM meta')
  db.prepare('INSERT INTO meta VALUES (?)').run(d.rev)
  const put=db.prepare('INSERT INTO documents VALUES (?,?)')
  for(const k of groups)put.run(k,JSON.stringify(d[k]))
  const task=db.prepare('INSERT INTO tasks VALUES (?,?)')
  for(const [id,t] of Object.entries(d.items))task.run(id,JSON.stringify(t))
  const event=db.prepare('INSERT INTO history(body) VALUES (?)')
  for(const h of d.history)event.run(JSON.stringify(h))
 }
 if(fresh)tx(()=>{
  db.exec('CREATE TABLE meta(rev INTEGER NOT NULL); CREATE TABLE documents(name TEXT PRIMARY KEY,body TEXT NOT NULL); CREATE TABLE tasks(id TEXT PRIMARY KEY,body TEXT NOT NULL); CREATE TABLE history(seq INTEGER PRIMARY KEY,body TEXT NOT NULL); PRAGMA user_version=1')
  write(initial)
 })
 function current(){
  db.exec('BEGIN')
  try{return snapshot(db)}finally{db.exec('COMMIT')}
 }
 let data=current()
 function refresh(){
  if(db.prepare('SELECT rev FROM meta').get().rev!==data.rev)data=current()
  return data
 }
 function guard(rev){
  if(db.prepare('SELECT rev FROM meta').get().rev!==rev)throw Error('Revision conflict')
 }
 const stamp=()=>new Date().toISOString().replace(/:/g,'-')
 function backup(kind='manual'){
  const dir=join(root,'Backups')
  fs.mkdirSync(dir,{recursive:true})
  const files=fs.readdirSync(dir).filter(n=>/^auto-\d{4}-\d\d-\d\dT[\d.-]+Z\.sqlite$/.test(n)).sort()
  if(kind==='auto'&&files.at(-1)?.startsWith('auto-'+stamp().slice(0,10)))return
  const target=join(dir,kind+'-'+stamp()+'.sqlite')
  db.prepare('VACUUM INTO ?').run(target+'.partial')
  load(target+'.partial')
  fs.renameSync(target+'.partial',target)
  if(kind==='auto')for(const n of files.slice(0,Math.max(0,files.length-13)))fs.unlinkSync(join(dir,n))
  return target
 }
 return {get data(){return refresh()},backup,close:()=>db.close(),
  exportJSON(file){fs.writeFileSync(file,JSON.stringify(refresh(),null,2),{flag:'wx'})},
  restore(file){
   const d=load(file)
   refresh();backup('before-restore')
   d.rev=Math.max(data.rev,d.rev)+1
   tx(()=>{guard(data.rev);write(d)});data=d
  },
  action(op,args,rev){
   check(refresh().rev===rev)
   const next=structuredClone(data)
   if(op==='phone'){
    const receipts=next.preferences.phoneReceipts??={}
    if(receipts[args.uid])return
    require('./replica.js')(require('./schedule.js'),require('./actions.cjs'),validateTask).run(next,args)
    receipts[args.uid]=true
   }else require('./actions.cjs')(next,op,args,validateTask)
   next.rev++
   validate(next)
   tx(()=>{
    guard(rev)
    db.prepare('UPDATE meta SET rev=?').run(next.rev)
    const doc=db.prepare('UPDATE documents SET body=? WHERE name=?')
    for(const k of groups)if(JSON.stringify(next[k])!==JSON.stringify(data[k]))doc.run(JSON.stringify(next[k]),k)
    for(const ev of next.history.slice(data.history.length)){
     db.prepare('INSERT OR REPLACE INTO tasks VALUES (?,?)').run(ev.id,JSON.stringify(ev.item))
     db.prepare('INSERT INTO history(body) VALUES (?)').run(JSON.stringify(ev))
    }
   })
   data=next
  },
  save(id,item,rev){
   refresh();require('./schedule.js').checkSlot(data,id,item)
   validateTask(id,item);check(rev===data.rev)
   const event={id,item,at:new Date().toISOString()}
   tx(()=>{
    check(db.prepare('UPDATE meta SET rev=rev+1 WHERE rev=?').run(rev).changes===1)
    db.prepare('INSERT OR REPLACE INTO tasks VALUES (?,?)').run(id,JSON.stringify(item))
    db.prepare('INSERT INTO history(body) VALUES (?)').run(JSON.stringify(event))
   })
   data.rev++;data.items[id]=item;data.history.push(event)
  }}
}
module.exports={open,load}

