const {tasks,date,shift,idx,checkSlot}=require('./schedule.js')
const uid=()=>require('crypto').randomUUID()
const tokyoDay=at=>new Date(Date.parse(at)+32400000).toISOString().slice(0,10)
const text=(s,max=120)=>{if(typeof s!=='string'||!s.trim()||s.length>max)throw Error('Invalid text');return s.trim()}
function apply(d,op,args,validate,uidFactory=uid,timestamp){
 const makeId=uidFactory
 const [a,b,c,e,f]=args
 const at=timestamp||new Date().toISOString()
 function put(id,t){
  validate(id,t);checkSlot(d,id,t)
  d.items[id]=t;d.history.push({id,item:t,at})
 }
 function find(id){
  const task=tasks(d,id.slice(0,10)).find(x=>x.id===id)
  if(!task)throw Error('Task not found')
  return task
 }
 function create(s,time,cat,title,key='u'+makeId()){
  const t={title:text(title),time:time==='-'?'':time.replace('-', '–'),cat:Number(cat)}
  put(date(s)+'_'+key,t)
 }
 switch(op){
 case 'roomSelect':
  d.preferences.roomId=a;break
 case 'roomMerge':
  require('./house.cjs').merge(d,a,b);return
 case 'plant':{
  const [scope,id,op,title,art,next]=args
  if(scope!=='private'&&(!scope||scope!==d.preferences.roomId))throw Error('Wrong room')
  const list=((d.preferences.lists??={})[scope]??={})
  const current=list[id]
  const insert=fields=>{list[makeId()]={day:'',time:'',author:'',done:false,version:1,event:makeId(),...fields}}
  if(id&&(!Object.hasOwn(list,id)||current.archived||!current.pot))throw Error('Unknown plant')
  if(op==='save'){
   if(!/^[0-5]$/.test(art)||typeof next!=='string')throw Error('Invalid pot')
   const fields={title:text(title,60),pot:art,next:next?date(next):''}
   if(!id)insert(fields)
   else Object.assign(current,fields,{version:current.version+1,event:makeId()})
  }else if(id&&op==='undo'){
   const day=date(title)
   for(const record of Object.values(list))if(record.plantId===id&&record.watered===day&&!record.archived){
    record.archived=true;record.version++;record.event=makeId()
   }
  }else if(id&&op==='water'){
   const watered=date(title)
   if(watered>new Date(at).toLocaleDateString('sv-SE',{timeZone:'Asia/Tokyo'}))throw Error('Future watering')
   if(!Object.values(list).some(v=>v.plantId===id&&v.watered===watered&&!v.archived))
    insert({title:'Water',plantId:id,watered})
  }else throw Error('Invalid operation')
  break
 }
 case 'todo':{
  const [scope,id,opOrTitle]=args
  const editing=id&&opOrTitle==='edit'
  const [title,day,time,author]=args.slice(editing?3:2)
  if(scope!=='private'&&(!scope||scope!==d.preferences.roomId))throw Error('Wrong room')
  const list=((d.preferences.lists??={})[scope]??={})
  const stamp=()=>date(new Date(Date.parse(at)+32400000).toISOString().slice(0,10))
  if(id==='fileDone'){
   const pairs=args.slice(2)
   if(!pairs.length||pairs.length%2)throw Error('Missing')
   for(let i=0;i<pairs.length;i+=2){
    const row=list[pairs[i]]
    if(!row?.done||row.day||row.pot||row.plantId||row.archived||row.filed||row.event!==pairs[i+1])throw Error('conflict')
    row.filed=true;row.version++;row.event=makeId()
   }
   break
  }
  if(!id||editing){
   if(day){date(day);if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)||scope==='private')throw Error('Time')}
   else if(time)throw Error('Time')
   const group=day?'':(args[editing?8:6]||'').trim()
   if(group.length>60)throw Error('Group')
   const fields={title:text(title),day,time,author:text(author,32),group}
   if(!editing){
    const titles=[fields.title,...args.slice(7).map(t=>text(t))]
    if(titles.length>100||titles.length>1&&(!group||day))throw Error('List')
    // The phone replays one mutation with one UID. Derive stable child IDs.
    const base=makeId()
    titles.forEach((name,i)=>{
     const key=base.slice(0,-2)+((parseInt(base.slice(-2),16)+i)%256).toString(16).padStart(2,'0')
     if(Object.hasOwn(list,key))throw Error('conflict')
     list[key]={...fields,title:name,done:false,version:1,event:makeId()}
    })
   }
   else{
    const row=list[id]
    if(!Object.hasOwn(list,id)||row.archived||row.pot||row.plantId||row.event!==args[7])throw Error('conflict')
    Object.assign(row,fields,{version:row.version+1,event:makeId()})
   }
  }else{
   if(!Object.hasOwn(list,id)||!['yes','no','archive','file','unfile'].includes(title))throw Error('Missing')
   const row=list[id]
   if(row.archived||row.pot||row.plantId||args[3]&&args[3]!==row.event)throw Error('conflict')
   if(title==='archive')row.archived=true
   else if(title==='file'||title==='unfile'){
    if(row.day||!args[3])throw Error('Missing')
    row.filed=title==='file'
    if(!row.filed&&row.done)row.doneDay=stamp()
   }else{
    row.done=title==='yes'
    if(row.done)row.doneDay=stamp()
    else delete row.doneDay
   }
   row.version++;row.event=makeId()
  }
  break
 }
 case 'add':create(a,b,c,e);break
 case 'done':
  if(b!=='confirmed')throw Error('Confirmation required')
  if(a.includes('_shared-')){
   const id=a.split('_shared-')[1],room=d.preferences.roomId
   if(!room||d.preferences.lists?.[room]?.[id]?.day!==a.slice(0,10))throw Error('Unknown shared task')
   return apply(d,'todo',[room,id,'yes'],validate,uidFactory,timestamp)
  }
  put(a,{...find(a),done:true});break
 case 'move':{
  const t=find(a)
  if(t.done)throw Error('Completed task')
  const time=c??(t.time||'-')
  if(a.startsWith(date(b)+'_'))put(a,{...t,time:time==='-'?'':time.replace('-','–')})
  else{create(b,time,t.cat,t.title);put(a,{...t,deleted:true})}
  break
 }
 case 'repeat':{
  if(date(b)<date(a)||b>shift(a,366))throw Error('Invalid period')
  const r={start:a,end:b,time:c==='-'?'':c.replace('-','–'),cat:Number(e),title:text(f),key:'r'+makeId()}
  for(let s=a;s<=b;s=shift(s,7)){validate(s+'_'+r.key,r);checkSlot(d,s+'_'+r.key,r)}
  ;(d.schedule.rules??=[]).push(r);break
 }
 case 'pause':{
  const day=a.slice(0,10),key=a.slice(11),t=find(a)
  if(t.done||date(b)<day||b>shift(day,366)||key.startsWith('u'))throw Error('Invalid pause')
  const pauses=d.schedule.pauses??={}
  ;(pauses[idx(day)+'-'+key]??=[]).push({from:day,to:b})
  for(let s=day;s<=b;s=shift(s,7)){
   const id=s+'_'+key
   if(d.items[id]&&!d.items[id].done)put(id,{...d.items[id],deleted:true})
  }
  d.suspended[makeId()]={from:day,to:b,title:t.title};break
 }
 case 'habit':d.habits[makeId()]={title:text(a,60),start:date(b)};break
 case 'track':
  if(!Object.hasOwn(d.habits,a)||!['yes','no'].includes(c)||date(b)<d.habits[a].start)throw Error('Invalid habit entry')
  ;(d.habitHistory[b]??={})[a]=c==='yes';break
 case 'restore-preset':{
  const p=d.preferences.notebook||{}
  if(!['1','2','3'].includes(a)||!p['preset'+a])throw Error('Missing preset')
  for(const k of Object.keys(p))if(!k.startsWith('preset')&&!k.startsWith('page-'))delete p[k]
  Object.assign(p,p['preset'+a])
  break
 }
 case 'style':{
  const prefs=d.preferences.notebook??={}
  if(!/^(season|palette|paper|pattern|scale|opacity|motion|font|heading|latin|script|japanese|ornament|size|leading|mode|first|digits|calendar|clock|timePicker|zone|direction|format|layout|language|cover|title|preset[1-3]|page-[0-9-]+)$/.test(a))throw Error('Invalid setting')
  if(a.startsWith('preset')){
   prefs[a]=Object.fromEntries(Object.entries(prefs).filter(([k])=>!k.startsWith('preset')&&!k.startsWith('page-')))
  }else if(a.startsWith('page-')){
   const obj=JSON.parse(text(b,12000))
   if(!obj||typeof obj!=='object')throw Error('Invalid preset')
   prefs[a]=obj
  }else prefs[a]=text(b,100)
  break
 }
 case 'weeklyGoal':{
  const entries=d.preferences.entries??=[]
  const prefix='هدف هفته — '
  const [mode,day,key,original,value]=args
  date(day)
  if(mode==='add'){
   entries.push({date:day,note:prefix+text(value,1500),at,goalId:makeId()})
   break
  }
  // Old personal notes use their creation time. Each edit generates a new revision.
  const hits=entries.filter(t=>t.date===day&&(t.goalId||t.at||'')===key&&t.note===original&&t.note.startsWith(prefix))
  if(hits.length!==1)throw Error('هدف تغییر کرده است. دوباره بررسی کن.')
  const target=hits[0]
  if(mode==='remove')entries.splice(entries.indexOf(target),1)
  else if(mode==='edit')Object.assign(target,{note:prefix+text(value,3000-prefix.length),goalId:makeId(),editedAt:at})
  else throw Error('Invalid goal action')
  break
 }
 case 'personal':case 'reviews':{
  const entry={date:date(a),note:text(b,3000),at}
  if(c==='section'&&typeof e==='string'&&e.length<=80)entry.sectionLabel=e
  if(c==='mood'||c==='energy'){
   if(!/^[0-5]$/.test(e))throw Error('Invalid rating')
   entry.rating=c
   entry.score=Number(e)
  }
  const target=op==='personal'?d.preferences:d.reviews
  ;(target.entries??=[]).push(entry)
  break
 }
 // Journal edition: vision board, reading shelf and the Sunday letter.
 case 'vision':{
  const [mode,id,title,area,note,year]=args
  const board=d.preferences.vision??={}
  if(mode==='word'){
   if(!/^\d{4}$/.test(id))throw Error('Invalid year')
   const words=d.preferences.visionWords??={}
   if(typeof title==='string'&&title.trim())words[id]=text(title,40);else delete words[id]
   break
  }
  if(mode==='add'||mode==='edit'){
   if(!/^[0-5]$/.test(area)||!/^\d{4}$/.test(year)||typeof note!=='string'||note.length>400)throw Error('Invalid vision')
   const fields={title:text(title,80),area:Number(area),note:note.trim(),year}
   if(mode==='add')board[makeId()]={...fields,done:false,at}
   else{if(!Object.hasOwn(board,id))throw Error('Unknown vision');Object.assign(board[id],fields,{editedAt:at})}
   break
  }
  if(!Object.hasOwn(board,id))throw Error('Unknown vision')
  if(mode==='done'||mode==='undo'){
   board[id].done=mode==='done'
   if(board[id].done)board[id].doneOn=tokyoDay(at);else delete board[id].doneOn
  }else if(mode==='remove')delete board[id]
  else throw Error('Invalid vision action')
  break
 }
 case 'book':{
  const [mode,id,title,author,status,pages,read,rating,note]=args
  const shelf=d.preferences.books??={},day=tokyoDay(at)
  if(mode!=='add'&&!Object.hasOwn(shelf,id))throw Error('Unknown book')
  if(mode==='remove'){delete shelf[id];break}
  if(mode==='progress'){
   const b=shelf[id]
   if(!/^\d{1,5}$/.test(title))throw Error('Invalid page')
   b.read=b.pages?Math.min(Number(title),b.pages):Number(title)
   if(b.status==='want'){b.status='reading';b.started??=day}
   if(b.pages&&b.read>=b.pages&&b.status!=='done'){b.status='done';b.finished=day}
   break
  }
  if(mode!=='add'&&mode!=='edit')throw Error('Invalid book action')
  if(!['want','reading','done'].includes(status)||!/^\d{0,5}$/.test(pages)||!/^\d{0,5}$/.test(read)||!/^[0-5]$/.test(rating)||typeof author!=='string'||author.length>60||typeof note!=='string'||note.length>600)throw Error('Invalid book')
  const b=mode==='add'?(shelf[makeId()]={at}):shelf[id]
  const total=Number(pages)||0
  Object.assign(b,{title:text(title,100),author:author.trim(),status,pages:total,read:status==='done'&&total?total:Math.min(Number(read)||0,total||99999),rating:Number(rating),note:note.trim()})
  if(status!=='want')b.started??=day
  if(status==='done')b.finished??=day;else delete b.finished
  break
 }
 case 'letter':{
  const [mode,id,day,body,openOn]=args
  const box=d.preferences.letters??={}
  if(mode==='add'){
   date(day)
   if(idx(day)!==6)throw Error('Letters are written on Sundays')
   if(Object.values(box).some(l=>l.date===day))throw Error('This Sunday already has a letter')
   if(date(openOn)<day)throw Error('Invalid opening date')
   box[makeId()]={date:day,body:text(body,4000),openOn,at}
   break
  }
  if(!Object.hasOwn(box,id))throw Error('Unknown letter')
  if(mode==='open')box[id].opened??=at
  else if(mode==='remove')delete box[id]
  else throw Error('Invalid letter action')
  break
 }
 // Scrapbook stickers placed on one week ('w-<monday>') or one day ('d-<day>').
 case 'decor':{
  if(!/^[wd]-\d{4}-\d\d-\d\d$/.test(a))throw Error('Invalid page')
  date(a.slice(2))
  const list=JSON.parse(text(b,30000))
  if(!Array.isArray(list)||list.length>60)throw Error('Invalid decoration')
  const num=(v,lo,hi)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi)throw Error('Invalid decoration');return Math.round(v*100)/100}
  const clean=list.map(s=>{
   if(!s||typeof s!=='object'||typeof s.k!=='string'||!/^[a-z]{1,2}-[a-z0-9]{1,20}$/.test(s.k)||!['R','L'].includes(s.side))throw Error('Invalid decoration')
   const o={k:s.k,side:s.side,x:num(s.x,-10,110),y:num(s.y,-10,110),w:num(s.w,3,95),r:num(s.r??0,-360,360)}
   if(s.f)o.f=1
   if(s.v!==undefined){if(!Number.isInteger(s.v)||s.v<0||s.v>9)throw Error('Invalid decoration');if(s.v)o.v=s.v}
   if(s.t!==undefined&&s.t!=='')o.t=text(s.t,80)
   return o
  })
  const book=d.preferences.decor??={}
  if(clean.length)book[a]=clean;else delete book[a]
  break
 }
 case 'milestone':
  if(!/^\d+$/.test(a)||!d.career.roadmap.split('\n').filter(x=>x.startsWith('- ['))[Number(a)]||!['yes','no'].includes(b))throw Error('Invalid step')
  ;(d.career.marked??={})[a]=b==='yes';break
 case 'theme':
  if(!['dusk','jade'].includes(a))throw Error('Invalid theme')
  d.preferences.theme=a;if(d.preferences.notebook)delete d.preferences.notebook.palette;break
 case 'language':case 'career':
  ;(d[op].entries??=[]).push({date:date(a),note:text(b,3000),at,...(c==='section'&&typeof e==='string'&&e.length<=80?{sectionLabel:e}:{})});break
 default:throw Error('Unknown command')
 }
 ;(d.preferences.activityLog??=[]).push({op,args,at})
}
module.exports=apply

