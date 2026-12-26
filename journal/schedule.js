const plannerRules=(()=>{
 const shift=(s,n)=>new Date(Date.parse(s)+86400000*n).toISOString().slice(0,10)
 const idx=s=>(new Date(s).getUTCDay()+6)%7
 function date(s){
  if(!/^\d{4}-\d\d-\d\d$/.test(s)||shift(s,0)!==s)throw Error('Invalid date')
  return s
 }
 function tasks(d,s){
  date(s)
  const items={},schedule=d.schedule||d
  if(s>=schedule.start&&s<=schedule.end)schedule.week[idx(s)].forEach((t,i)=>{
   const key=t.time?t.time.slice(0,5).replace(':',''):'flex'+i
   if(!schedule.pauses?.[idx(s)+'-'+key]?.some(p=>s>=p.from&&s<=p.to))items[s+'_'+key]=t
  })
  for(const r of schedule.rules||[])if(s>=r.start&&s<=r.end&&idx(s)===idx(r.start)&&!schedule.pauses?.[idx(s)+'-'+r.key]?.some(p=>s>=p.from&&s<=p.to))items[s+'_'+r.key]={title:r.title,time:r.time,cat:r.cat}
  for(const [id,t] of Object.entries(d.items))if(id.startsWith(s+'_'))items[id]=t
  return Object.entries(items).filter(([,t])=>!t.deleted).map(([id,t])=>({...t,id,cat:t.cat??(/انگلیسی|Shadow/.test(t.title)?0:/کانجی|ژاپنی|روزنگار/.test(t.title)?1:/شغلی/.test(t.title)?2:3)})).sort((a,b)=>(a.time||'z').localeCompare(b.time||'z'))
 }
 function checkSlot(d,id,t){
  const s=date(id.slice(0,10)),list=tasks(d,s)
  const old=list.find(x=>x.id===id)
  if(t.deleted&&old?.done)throw Error('Completed task')
  if(t.deleted||!t.time||old&&old.time===t.time&&old.title===t.title&&old.cat===t.cat)return
  const [a,b]=t.time.split('–')
  if(list.some(x=>x.id!==id&&x.time&&a<x.time.slice(-5)&&b>x.time.slice(0,5)))throw Error('Time conflict')
  if([0,2].includes(idx(s))&&a<'16:00'&&t.cat!==0&&!/ناهار|استراحت/.test(t.title)&&list.some(x=>x.title==='کلاس آنلاین انگلیسی'))throw Error('English only before class')
 }
 function calendar(d,s){
  const p=d.preferences||d, result=tasks(d,s)
  if(p.roomId)for(const [key,t] of Object.entries(p.lists?.[p.roomId]||{})){
   if(t.day===s&&t.time&&!t.archived)result.push({id:s+'_shared-'+key,shared:key,title:t.title,time:t.time,done:t.done,cat:3})
  }
  return result.sort((a,b)=>(a.time||'z').localeCompare(b.time||'z'))
 }
 return {tasks,calendar,date,shift,idx,checkSlot}
})()
if(typeof module!=='undefined')module.exports=plannerRules

