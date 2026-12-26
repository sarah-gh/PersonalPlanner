// Shared by SQLite desktop service and offline Capacitor renderer.
function replica(rules,apply,validate){
 const lookup=(d,id)=>rules.tasks(d,id.slice(0,10)).find(t=>t.id===id)
 const shape=t=>t?[t.id,t.title,t.time||'',t.cat,!!t.done]:null
 function before(d,m){
  const [a,b]=m.args||[]
  switch(m.op){
   case 'plant':if(m.args[2]==='water')return null
   case 'todo':return b?d.preferences.lists?.[a]?.[b]?.event??null:null
   case 'save':return shape(lookup(d,m.id))
   case 'move':return shape(lookup(d,a))
   case 'pause':{
    const out=[]
    for(let s=rules.date(a.slice(0,10));s<=rules.date(b)&&out.length<54;s=rules.shift(s,7))out.push(shape(lookup(d,s+a.slice(10))))
    return out
   }
   case 'track':return !!d.habitHistory[b]?.[a]
   case 'milestone':return !!d.career.marked?.[a]
   case 'style':return d.preferences.notebook?.[a]??null
   case 'restore-preset':return d.preferences.notebook||{}
   default:return null
  }
 }
 function run(d,m){
  if(!/^[a-f0-9-]{36}$/.test(m.uid))throw Error('bad change id')
  if(JSON.stringify(before(d,m))!==JSON.stringify(m.prev))throw Error('conflict')
  if(m.op==='save'){
   validate(m.id,m.item)
   rules.checkSlot(d,m.id,m.item)
   d.items[m.id]=m.item
   d.history.push({id:m.id,item:m.item,at:m.at})
  }else{
   if(!['plant','todo','move','habit','track','style','restore-preset','personal','weeklyGoal','milestone','pause','language','career','reviews','vision','book','letter','decor'].includes(m.op)||!m.args.every(x=>typeof x==='string'))throw Error('unsupported')
   apply(d,m.op,m.args,validate,()=>m.uid,m.at)
  }
 }
 function view(d){
  return {...d.schedule,roomId:d.preferences.roomId,lists:d.preferences.lists||{},style:d.preferences.notebook||{},roadmap:d.career.roadmap,marked:d.career.marked||{},notes:Object.fromEntries(['language','career','reviews','personal'].map(k=>[k,(k==='personal'?d.preferences:d[k]).entries||[]])),habits:d.habits,habitHistory:d.habitHistory,theme:d.preferences.theme,vision:d.preferences.vision||{},visionWords:d.preferences.visionWords||{},books:d.preferences.books||{},letters:d.preferences.letters||{},decor:d.preferences.decor||{},items:d.items,rev:d.rev,pc:false,moves:(d.preferences.activityLog||[]).filter(m=>['move','pause'].includes(m.op)).map(m=>({op:m.op,from:m.args[0].slice(0,10),to:m.args[1],title:d.items[m.args[0]]?.title||'فعالیت تکراری'}))}
 }
 return {before,run,view}
}
if(typeof module!=='undefined')module.exports=replica

