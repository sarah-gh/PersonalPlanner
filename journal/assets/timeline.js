// The month spread owns one disposable view. All writes use the normal occurrence API.
const MonthlyDayTimeline=(()=>{
 const origin=0,first=0,last=1439,step=15,px=1
 const minutes=text=>Number(text.slice(0,2))*60+Number(text.slice(3,5))
 const clock=n=>[Math.floor(n/60),n%60].map(x=>String(x).padStart(2,'0')).join(':')
 const span=(a,b)=>clock(a)+'–'+clock(b)
 const y=n=>(n-origin)*px
 const snap=n=>Math.round(n/step)*step
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
 let undo=null,cancel=null

 // Partition connected overlap groups, reusing the first available column.
 function layout(items){
  const rows=items.filter(t=>t.time).map(t=>{
   const [a,b]=t.time.split('–')
   const start=minutes(a)
   // A point appointment reserves a label lane, never a stored duration.
   return {t,start,end:b?minutes(b):start+15,point:!b}
  }).sort((x,z)=>x.start-z.start||z.end-x.end)
  let group=[],ends=[],edge=-1
  function flush(){for(const row of group)row.lanes=ends.length}
  for(const row of rows){
   if(row.start>=edge){flush();group=[];ends=[]}
   const free=ends.findIndex(end=>end<=row.start)
   row.lane=free<0?ends.length:free
   ends[row.lane]=row.end
   group.push(row);edge=Math.max(edge,row.end)
  }
  flush()
  return rows
 }
 function bounds(row,mode,delta){
  const {start:a,end:b}=row
  if(mode==='top')return [clamp(snap(a+delta),first,Math.floor((b-1)/step)*step),b]
  if(mode==='bottom')return [a,clamp(snap(b+delta),Math.min(last,(Math.floor(a/step)+1)*step),last)]
  const start=clamp(snap(a+delta),first,Math.max(first,Math.floor((last-b+a)/step)*step))
  return [start,start+b-a]
 }
 function block(row,i){
  const {t,start,end,point,lane,lanes}=row
  const category=t.shared?tr('قرار مشترک'):cats[t.cat]
  const label=esc(t.title),time=timeText(t.time)
  const height=(end-start)*px
  const style='top:'+y(start)+'px;height:'+height+'px;inset-inline-start:'+100*lane/lanes+'%;width:'+100/lanes+'%;--pigment:'+(t.shared?'var(--rose)':colors[t.cat])
  const handles=point?'':'<i data-edge="top"></i><i data-edge="bottom"></i><i class="grip" data-edge="move" aria-hidden="true">⠿</i>'
  return '<div data-index="'+i+'" data-id="'+esc(t.id)+'" class="task slot'+(t.done?' done':'')+(point?' instant':'')+(height<26?' tiny':'')+(height<56?' short':'')+(lanes>1?' overlap':'')+'" style="'+style+'" title="'+label+' · '+time+' · '+category+'">'+
   '<button class="tick" role="checkbox" aria-label="'+label+'" aria-checked="'+!!t.done+'">'+mark(t.done)+'</button>'+
   '<button class="label" aria-label="'+label+' '+time+'"><bdi>'+(t.shared?'<span class="joint">◆</span> ':'')+label+'</bdi><time dir="ltr">'+time+'</time></button>'+
   (height>=56&&lanes===1?'<small>'+category+'</small>':'')+handles+'</div>'
 }
 function render(date,list){
  cancel?.()
  const rows=layout(list),floating=list.filter(t=>!t.time)
  const previous=L.querySelector('.time-scroll')
  const remembered=previous?.dataset.dayKey===date?previous.scrollTop:null
  const canUndo=undo?.date===date&&list.some(t=>t.id===undo.id&&t.time===undo.after)
  L.innerHTML='<div class="row"><h2>'+dayName(date)+tr('،')+' '+fmt(date)+'</h2>'+btn(tr('برنامهٔ روز'),'go(selected,1)','primary')+'</div>'+
   '<div class="row time-tools">'+btn('＋ '+tr('کار جدید'),'edit()','paper')+
   (canUndo?'<button class="revert">↶ '+tr('بازگردانی')+'</button>':'')+'<small>'+tr('۱۵ دقیقه')+' · '+tr('توکیو')+'</small></div>'+
   (floating.length?'<div class="floating"><small>'+tr('شناور')+'</small>'+ledger(floating)+'</div>':'')+
   '<div class="time-info" aria-live="polite"></div>'+
   '<div class="time-scroll" data-day-key="'+date+'" tabindex="0" aria-label="'+tr('زمان‌بندی روز')+'">'+
   '<div class="time-axis" style="height:'+y(1440)+'px">'+
   range(24,i=>'<time style="top:'+i*60*px+'px"><bdi dir="ltr">'+timeText(clock(i*60))+'</bdi></time>')+
   '<div class="time-sheet" style="--hour:'+60*px+'px">'+rows.map(block).join('')+'</div></div></div>'+
   notes('career',t=>t.date===date)
  const scroller=L.querySelector('.time-scroll'),sheet=L.querySelector('.time-sheet'),info=L.querySelector('.time-info')
  const hint=rows.some(r=>r.lanes>1)?'◆ '+tr('زمان‌های هم‌پوشان کنار هم نمایش داده شده‌اند')+'.':tr('برای افزودن')+tr('،')+' '+tr('روی زمان خالی بزن یا یک بازه بکش')+'.'
  info.textContent=hint
  scroller.scrollTop=remembered??y((rows[0]?.start??600)-15)
  function describe(el){
   const {t}=rows[el.dataset.index]
   info.textContent=t.title+' · ⁦'+timeText(t.time)+'⁩ · '+(t.shared?tr('قرار مشترک'):cats[t.cat])
   info.title=info.textContent
  }
  async function change(t,a,b,reverse=false){
   if(busy||selected!==date||page!==2||!sheet.isConnected)return
   const time=span(a,b)
   if(time===t.time)return
   const item={...t,time}
   try{
    if(list.some(x=>x.id!==t.id&&x.time&&a<minutes(x.time.slice(-5))&&b>minutes(x.time.slice(0,5))))throw Error()
    plannerRules.checkSlot(db,t.id,item)
   }catch{
    toast(tr('تداخل زمانی یا محدودیت برنامه')+tr('؛')+' '+tr('تغییری ثبت نشد')+'.')
    return
   }
   busy=true
   try{
    await api('save',{id:t.id,item,rev:db.rev})
    undo=reverse?null:{date,id:t.id,before:t.time,after:time}
    await sync()
    const view=L.querySelector('.time-scroll')
    if(view?.dataset.dayKey===date&&(y(a)<view.scrollTop||y(a)>view.scrollTop+view.clientHeight-25))view.scrollTop=y(a)-30
   }catch(e){toast(e.message);await sync()}finally{busy=false}
  }
  if(canUndo)L.querySelector('.revert').onclick=()=>change(list.find(t=>t.id===undo.id),...undo.before.split('–').map(minutes),true)
  function create(a,b){
   edit(null,span(a,b))
  }
  let drag=null,frame=0,skipClick=false
  const at=clientY=>origin+(clientY-sheet.getBoundingClientRect().top)/px
  function reset(){
   cancelAnimationFrame(frame)
   drag?.ghost?.remove()
   drag?.el?.classList.remove('lifted')
   drag=null
   info.textContent=hint;info.title=''
  }
  cancel=reset
  for(const el of sheet.children){
   el.onpointerenter=el.onfocusin=()=>{if(!drag)describe(el)}
   el.onpointerleave=el.onfocusout=()=>{if(!drag)info.textContent=hint}
  }
  function update(){
   const d=drag
   const n=at(d.y)
   if(d.row)[d.a,d.b]=bounds(d.row,d.mode,n-d.origin)
   else{
    const stop=clamp(snap(n),first,last)
    d.a=Math.min(d.anchor,stop);d.b=Math.max(d.anchor,stop)
    if(d.a===d.b)d.b=Math.min(last,d.b+step)
   }
   const overlap=rows.some(r=>r!==d.row&&d.a<(r.point?r.start:r.end)&&d.b>r.start)
   d.ghost.classList.toggle('clash',overlap)
   d.ghost.style.top=y(d.a)+'px'
   d.ghost.style.height=(d.b-d.a)*px+'px'
   d.ghost.textContent=timeText(span(d.a,d.b))
   info.textContent=(overlap?tr('تداخل')+' · ':'')+'⁦'+timeText(span(d.a,d.b))+'⁩ · '+fa(d.b-d.a)+' '+tr('دقیقه')
  }
  function scroll(){
   if(!drag?.ghost||!sheet.isConnected)return
   const rect=scroller.getBoundingClientRect()
   const speed=drag.y<rect.top+18?-4:drag.y>rect.bottom-18?4:0
   if(speed){scroller.scrollTop+=speed;update()}
   frame=requestAnimationFrame(scroll)
  }
  sheet.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return
   skipClick=false
   if(busy||drag||e.target.closest('.tick'))return
   const el=e.target.closest('.slot'),row=el&&rows[el.dataset.index]
   if(row?.point)return
   const edge=e.target.dataset.edge
   if(e.pointerType==='touch'&&!edge&&!sheet.classList.contains('select-range'))return
   const origin=at(e.clientY)
   if(!row&&(origin<first||origin>=1440))return
   drag={id:e.pointerId,el,row,mode:edge||'move',origin,y:e.clientY,anchor:clamp(snap(origin),first,1425)}
   e.target.setPointerCapture(e.pointerId)
  }
  sheet.onpointermove=e=>{
   if(drag?.id!==e.pointerId)return
   drag.y=e.clientY
   if(!drag.ghost){
    if(Math.abs(at(e.clientY)-drag.origin)*px<5)return
    drag.ghost=document.createElement('div')
    drag.ghost.className='time-ghost'
    sheet.append(drag.ghost)
    drag.el?.classList.add('lifted')
    scroll()
   }
   update()
  }
  sheet.onpointerup=e=>{
   if(drag?.id!==e.pointerId)return
   const d=drag
   if(!d.ghost){reset();return}
   d.y=e.clientY;update()
   skipClick=true
   reset()
   if(d.row)change(d.row.t,d.a,d.b)
   else create(d.a,d.b)
  }
  sheet.onkeydown=e=>{if(e.key==='Escape'&&drag)reset()}
  sheet.onpointercancel=sheet.onlostpointercapture=e=>{if(drag?.id===e.pointerId)reset()}
  sheet.addEventListener('click',e=>{
   if(skipClick&&e.detail){skipClick=false;e.preventDefault();e.stopImmediatePropagation();return}
   if(e.target===sheet){
    if(at(e.clientY)<first||at(e.clientY)>=1440)return toast(tr('زمان قابل ثبت از ۰۰:۰۰ تا پیش از نیمه‌شب است.'))
    const a=clamp(Math.floor(at(e.clientY)/step)*step,first,1425)
    create(a,Math.min(last,a+30))
   }
  },true)
  if(navigator.maxTouchPoints||matchMedia('(pointer:coarse)').matches){
   const toggle=document.createElement('button')
   toggle.textContent=tr('انتخاب بازه')
   toggle.setAttribute('aria-pressed','false')
   toggle.onclick=()=>toggle.setAttribute('aria-pressed',String(sheet.classList.toggle('select-range')))
   L.querySelector('.time-tools').append(toggle)
  }
 }
 return {render,layout,bounds}
})()
