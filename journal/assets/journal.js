// Shared paper sheets. Keep native dialog focus containment and form semantics.
const readableDay=s=>fmt(s,{weekday:'long',year:'numeric',month:'long',day:'numeric'})
const pad=n=>String(n).padStart(2,'0')
const latin=s=>s.replace(/[۰-۹٠-٩]/g,c=>c.charCodeAt(0)%16)
const validDay=s=>{try{return !!plannerRules.date(s)}catch{return false}}
const validTime=s=>/^([01]\d|2[0-3]):[0-5]\d$/.test(s)
const trash='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/></svg>'
function ask(message,yes=tr('تأیید'),danger=false){
 const box=document.createElement('dialog')
 box.className='journal question'
 box.setAttribute('aria-label',message)
 box.innerHTML='<h2>'+esc(message)+'</h2><div class="j-actions"><button class="primary '+(danger?'danger':'')+'">'+esc(yes)+'</button><button autofocus>'+tr('انصراف')+'</button></div>'
 document.body.append(box)
 return new Promise(resolve=>{
  box.onclose=()=>{box.remove();resolve(box.returnValue==='yes')}
  box.onclick=e=>{if(e.target.closest('button'))box.close(e.target.closest('.primary')?'yes':'no')}
  box.showModal()
 })
}
function errorAt(el,message=''){
 const id=el.id+'Hint'
 let hint=$(id)
 if(!hint){
  hint=document.createElement('span');hint.id=id;hint.className='j-error';hint.role='alert'
  ;(el.closest('.j-control')||el).after(hint)
  el.setAttribute('aria-describedby',id)
 }
 hint.textContent=message
 el.setAttribute('aria-invalid',!!message)
 return !message
}
function openJournal(){
 if(!modal.open){
  const source=document.activeElement
  const task=source.closest('.task')?.dataset.id
  const attr=source.getAttribute('onclick')
  modal.restoreOrigin=()=>{
   if(document.activeElement!==document.body||modal.open)return
   const fallback=task?document.querySelector('.task[data-id="'+CSS.escape(task)+'"] .label'):attr?[...document.querySelectorAll('main button')].find(b=>b.getAttribute('onclick')===attr):null
   ;(source.isConnected?source:fallback)?.focus({preventScroll:true})
  }
 }
 const form=modal.querySelector('form'),h=modal.querySelector('h2')
 modal.classList.add('journal')
 hidePicker(false)
 h.id='jHeading';modal.setAttribute('aria-labelledby',h.id)
 const close=document.createElement('button')
 close.type='button';close.className='j-close';close.ariaLabel=tr('بستن');close.textContent='×'
 h.prepend(close)
 if(pref.mode!=='minimal')h.insertAdjacentHTML('beforeend',art(ornament(0),54,'j-art'))
 close.onclick=dismissJournal
 if(form){
  form.noValidate=true
  form.querySelectorAll('input[type=date],input[type=time]').forEach(picker)
  if(!form.querySelector('.j-actions')){
   const bar=document.createElement('div');bar.className='j-actions'
   bar.append(...form.querySelectorAll(':scope > button'))
   form.append(bar)
  }
  const footer=form.querySelector('.j-actions')
  footer.insertAdjacentHTML('beforebegin','<div class=j-error id=jProblem role=alert></div>')
  for(const el of form.querySelectorAll('[required]')){
   const check=()=>el.disabled||errorAt(el,!el.value.trim()?tr('این قسمت را کامل کن')+'.':
    el.dataset.kind==='date'&&!validDay(el.value)?tr('تاریخ معتبر انتخاب کن')+'.':
    el.dataset.kind==='time'&&!validTime(el.value)?tr('ساعت معتبر از ۰۰:۰۰ تا ۲۳:۵۹ وارد کن.'):'')
   el.addEventListener('input',check)
   el.addEventListener('blur',check)
   el.jCheck=check
  }
  form.addEventListener('submit',e=>{
   e.preventDefault()
   const invalid=[...form.querySelectorAll('[required]')].filter(el=>!el.jCheck())
   if(invalid.length||busy){e.stopImmediatePropagation();invalid[0]?.focus()}
  },true)
  form.snapshot=()=>JSON.stringify([...form.querySelectorAll('input,textarea,select')].map(el=>el.type==='checkbox'?el.checked:el.value))
  const before=form.snapshot()
  form.dirty=()=>before!==form.snapshot()
 }
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 ;(form?.querySelector('input:not([type=hidden]),textarea')||close).focus({preventScroll:true})
}
async function dismissJournal(){
 if(busy)return
 const form=modal.querySelector('form')
 if(!form?.dirty?.()||await ask(tr('تغییرات ذخیره‌نشده کنار گذاشته شوند')+tr('؟'),tr('کنار گذاشتن'),true))modal.close()
}
modal.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&activePicker){e.preventDefault();hidePicker()}
})
modal.addEventListener('cancel',e=>{
 if(!modal.matches('.journal'))return
 e.preventDefault()
 if(!hidePicker())dismissJournal()
})
modal.addEventListener('close',()=>{
 if(!modal.open){modal.classList.remove('journal');modal.removeAttribute('aria-labelledby');hidePicker(false);modal.restoreOrigin?.()}
})
let outside=false
function beyond(e){
 const r=modal.getBoundingClientRect()
 return e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)
}
modal.addEventListener('pointerdown',e=>{outside=beyond(e);if(!e.target.closest('.j-control,.j-pop'))hidePicker()})
modal.addEventListener('click',e=>{if(outside&&beyond(e)&&modal.matches('.journal'))dismissJournal();outside=false})
function fitSheet(){
 const v=window.visualViewport
 modal.style.setProperty('--available',(v?.height||innerHeight)+'px')
 modal.style.setProperty('--offset',(v?.offsetTop||0)+'px')
}
window.visualViewport?.addEventListener('resize',fitSheet)
window.visualViewport?.addEventListener('scroll',fitSheet)
fitSheet()
async function commitJournal(url,payload,message=tr('ذخیره شد')+'.',day){
 if(busy)return
 const form=modal.querySelector('form')
 busy=true
 form.inert=true
 try{
  await api(url,payload)
  if(day)selected=day
  modal.close()
  toast(message)
 }catch(err){
  $('jProblem').textContent=tr('ذخیره نشد')+'. '+err.message
  $('jProblem').scrollIntoView({block:'center'})
 }finally{form.inert=false;await sync();busy=false;modal.restoreOrigin?.()}
}
function submitEntry(op,args){
 return commitJournal('action',{op,args,rev:db.rev})
}
let activePicker
function hidePicker(focus=true){
 if(!activePicker)return false
 const {pop,trigger}=activePicker
 activePicker=null;pop.remove();trigger.setAttribute('aria-expanded','false')
 if(focus)trigger.focus({preventScroll:true})
 return true
}
function picker(el){
 const type=el.type,date=type==='date',label=el.labels[0]?.textContent.trim()||(date?tr('تاریخ'):tr('ساعت'))
 const wrap=document.createElement('div')
 wrap.className='j-control'
 el.before(wrap);wrap.append(el)
 el.dataset.kind=type;el.type='text';el.dir='ltr';el.ariaLabel=label
 const trigger=document.createElement('button')
 trigger.type='button';trigger.ariaLabel=tr('انتخاب')+' '+label
 trigger.setAttribute('aria-expanded','false')
 if(date){
  el.type='hidden'
  trigger.textContent=validDay(el.value)?readableDay(el.value):tr('انتخاب تاریخ')
 }else{
  el.placeholder='07:30';el.inputMode='numeric';el.maxLength=5;el.autocomplete='off'
  const normalize=()=>{
   const raw=latin(el.value.trim())
   const match=raw.match(/^(\d{1,2})(?::?(\d{2}))?$/)
   if(!match)return
   const formatted=pad(match[1])+':'+(match[2]||'00')
   if(!el.disabled&&validTime(formatted)&&formatted!==el.value){
    el.value=formatted
    el.dispatchEvent(new Event('input',{bubbles:true}))
   }
  }
  el.addEventListener('blur',normalize,true)
  el.addEventListener('change',normalize)
  el.form.addEventListener('submit',normalize,true)
  el.oninput=()=>{
   const s=latin(el.value)
   el.value=/^\d{4}$/.test(s)?s.slice(0,2)+':'+s.slice(2):s
  }
  trigger.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg>'
  el.onkeydown=e=>{if(e.key==='ArrowDown'){e.preventDefault();trigger.click()}}
 }
 wrap.append(trigger)
 trigger.onclick=()=>{
  if(el.disabled)return
  const same=activePicker?.trigger===trigger
  hidePicker(false)
  if(same)return
  const pop=document.createElement('div')
  activePicker={trigger,pop}
  trigger.setAttribute('aria-expanded','true')
  pop.className='j-pop';pop.role='group';pop.ariaLabel=trigger.ariaLabel
  const row=wrap.closest('.j-times')||wrap.closest('label')||wrap
  row.after(pop)
  const choose=s=>{
   el.value=s
   if(date)trigger.textContent=readableDay(s)
   el.dispatchEvent(new Event('input',{bubbles:true}))
   el.dispatchEvent(new Event('change',{bubbles:true}))
   hidePicker()
  }
  if(date)calendarPicker(pop,el.value,choose)
  else clockPicker(pop,el.value||(el.id==='b'&&validTime($('a').value)?$('a').value:''),choose)
  pop.scrollIntoView({block:'nearest'})
 }
}
const clockModes=()=>({grid:tr('شبکه‌ای'),wheels:tr('چرخشی'),dial:tr('عقربه‌ای')})
function clockPicker(pop,value,choose){
 const modes=clockModes()
 let mode=modal.firstChild.clockMode|| (Object.hasOwn(modes,pref.timePicker)?pref.timePicker:'grid')
 let [hour,minute]=(validTime(value)?value:'10:00').split(':').map(Number)
 const time=()=>pad(hour)+':'+pad(minute)
 const number=n=>digits(pad(n))
 const btn=(data,label)=>'<button type=button '+data+'>'+label+'</button>'
 pop.classList.add('clock-pop')
 pop.innerHTML='<div class=clock-tabs>'+Object.entries(modes).map(([k,label])=>btn('data-mode='+k,label)).join('')+'</div><div class=clock-body dir=ltr></div><div class=clock-confirm dir=ltr>'+btn('data-add="-1" aria-label="'+tr('یک دقیقه کمتر')+'"','−')+btn('class=primary','')+btn('data-add="1" aria-label="'+tr('یک دقیقه بیشتر')+'"','＋')+'</div>'
 const body=pop.children[1],done=pop.querySelector('.primary')
 function mark(){
  pop.querySelectorAll('[data-hour],[data-minute],[data-mode],[data-period]').forEach(b=>{
   const d=b.dataset
   b.setAttribute('aria-pressed',d.mode===mode||+d.hour===hour||+d.minute===minute||+d.period===Math.floor(hour/12))
  })
  done.textContent=tr('انتخاب')+' ⁦'+digits(time())+'⁩'
 }
 function wheels(){
  body.innerHTML=['hour','minute'].map((unit,i)=>'<div class=clock-wheel role=group aria-label="'+tr(i?'دقیقه':'ساعت')+'">'+range(i?60:24,n=>btn('data-'+unit+'="'+pad(n)+'"',number(n)))+'</div>').join('')
  body.querySelectorAll('.clock-wheel').forEach((wheel,i)=>{
   const set=n=>{
    if(i)minute=n;else hour=n
    mark()
   }
   wheel.scrollTop=(i?minute:hour)*44
   wheel.onscroll=()=>set(Math.max(0,Math.min(i?59:23,Math.round(wheel.scrollTop/44))))
   wheel.onclick=e=>{
    const b=e.target.closest('button')
    if(b){const n=+(b.dataset.hour??b.dataset.minute);wheel.scrollTop=n*44;set(n)}
   }
   wheel.onkeydown=e=>{
    if(!['ArrowDown','ArrowUp'].includes(e.key))return
    e.preventDefault()
    wheel.scrollTop+=(e.key==='ArrowDown'?44:-44)
    const n=Math.round(wheel.scrollTop/44)
    set(n);wheel.children[n]?.focus({preventScroll:true})
   }
  })
 }
 function dial(minutes=false){
  const selected=minutes?minute:hour%12
  body.innerHTML='<div class=clock-parts>'+btn('data-part=hour',tr('ساعت'))+btn('data-part=minute',tr('دقیقه'))+btn('data-period=0',tr('صبح'))+btn('data-period=1',tr('بعدازظهر'))+'</div>'+
   '<div class=clock-face><i style="transform:rotate('+selected*(minutes?6:30)+'deg)"></i>'+range(12,i=>{
    const a=i*Math.PI/6
    return btn('style="left:'+(50+40*Math.sin(a))+'%;top:'+(50-40*Math.cos(a))+'%" data-'+(minutes?'minute='+pad(i*5):'hour='+pad(i+12*Math.floor(hour/12))),minutes?number(i*5):fa(i||12))
   })+'</div>'
  body.querySelector('[data-part='+(minutes?'minute':'hour')+']').setAttribute('aria-pressed','true')
  mark()
 }
 function draw(){
  if(mode==='wheels')wheels()
  else if(mode==='dial')dial()
  else body.innerHTML='<div class=j-hours>'+range(24,i=>btn('data-hour="'+pad(i)+'"',number(i)))+'</div><div class=j-minutes>'+range(4,i=>btn('data-minute="'+pad(i*15)+'"',':'+number(i*15)))+'</div>'
  mark()
  const current=body.querySelector('[aria-pressed=true]')
  if(current&&!current.closest('.clock-wheel'))current.focus({preventScroll:true})
  pop.scrollIntoView({block:'nearest'})
 }
 pop.onclick=e=>{
  const b=e.target.closest('button')
  if(!b||b.closest('.clock-wheel'))return
  const d=b.dataset
  if(d.mode){mode=modal.firstChild.clockMode=d.mode;draw();return}
  if(d.add){
   const n=(hour*60+minute+Number(d.add)+1440)%1440
   hour=Math.floor(n/60);minute=n%60
   if(mode==='wheels'){body.firstChild.scrollTop=hour*44;body.lastChild.scrollTop=minute*44}
   if(mode==='dial')dial(true)
  }else if(d.period){hour=hour%12+12*Number(d.period);dial(false)}
  else if(d.part)dial(d.part==='minute')
  else if(d.hour){hour=+d.hour;if(mode==='dial'){dial(true);body.querySelector('[data-part=minute]').focus({preventScroll:true})}}
  else if(d.minute||b===done){if(d.minute)minute=+d.minute;choose(time());return}
  mark()
 }
 draw()
}
function calendarPicker(pop,value,choose){
 let cursor=validDay(value)?value:today()
 const monthEdge=(s,n)=>{
  const key=monthKey(s)
  while(monthKey(shift(s,n))===key)s=shift(s,n)
  return s
 }
 function step(n){
  for(let i=0;i<Math.abs(n);i++)cursor=shift(monthEdge(cursor,Math.sign(n)),Math.sign(n))
  draw()
 }
 function draw(){
  const a=monthEdge(cursor,-1),b=monthEdge(cursor,1)
  pop.innerHTML='<div class=j-month><button type=button aria-label="'+tr('سال قبل')+'" data-step="-12">»</button><button type=button aria-label="'+tr('ماه قبل')+'" data-step="-1">›</button><b aria-live=polite>'+monthKey(cursor)+'</b><button type=button aria-label="'+tr('ماه بعد')+'" data-step="1">‹</button><button type=button aria-label="'+tr('سال بعد')+'" data-step="12">«</button></div><div class=j-days>'+
   week.map(s=>'<small title="'+dayName(s)+'">'+fmt(s,{weekday:'narrow'})+'</small>').join('')+
   range((idx(a)-idx(start)+7)%7,()=>'<i></i>')+
   range(1+(Date.parse(b)-Date.parse(a))/86400000,i=>{
    const d=shift(a,i)
    return '<button type=button tabindex="'+(cursor===d?0:-1)+'" data-date="'+d+'" aria-label="'+readableDay(d)+'" aria-pressed="'+(value===d)+'" '+(d===today()?'aria-current=date':'')+'>'+fmt(d,{day:'numeric'})+'</button>'
   })+'</div><button type=button data-date="'+today()+'">'+tr('امروز')+'</button>'
  pop.querySelector('[tabindex="0"]').focus({preventScroll:true})
 }
 pop.onclick=e=>{
  const {step:n,date}=e.target.dataset
  if(n)step(+n)
  if(date)choose(date)
 }
 pop.onkeydown=e=>{
  const dir=document.documentElement.dir==='rtl'?1:-1
  const n={ArrowLeft:dir,ArrowRight:-dir,ArrowUp:-7,ArrowDown:7}[e.key]
  if(n){e.preventDefault();cursor=shift(cursor,n);draw()}
  if(['PageUp','PageDown'].includes(e.key)){e.preventDefault();step((e.shiftKey?12:1)*(e.key==='PageUp'?-1:1))}
 }
 draw()
}
function edit(t,initial=t?.time||''){
 let rev=db.rev
 const s=selected,advanced=t&&!t.done,series=advanced&&!t.id.split('_')[1].startsWith('u')
 const option=(id,caption,date,action)=>`<details name="more"><summary>${caption}</summary>
 <label>${date}<input type=date id="${id}Day"></label><button type=button id="${id}">${action}</button></details>`
 modal.innerHTML=`<form class="activity">
 <h2>${t?tr('ویرایش فعالیت'):tr('فعالیت تازه')}</h2><div class=j-date>${readableDay(s)}</div>
 <div class=j-fields><label>${tr('عنوان فعالیت')}<input id=title dir=auto required maxlength=120 placeholder="${tr('نام فعالیت')}"></label>
 <label>${tr('دسته‌بندی')}<select id=cat>${cats.map(c=>'<option>'+c+'</option>').join('')}</select></label></div>
 <section class=j-plan>
 <div class=j-line><label><input type=checkbox id=floating> ${tr('بدون ساعت')}</label><output id=duration aria-live=polite></output></div>
 <div class=j-times><label>${tr('شروع')}<input id=a type=time></label><label>${tr('پایان')}<input id=b type=time></label></div>
 <div id=err class=j-error role=alert></div></section>
 ${advanced?option('postpone',tr('انتقال به روز دیگر'),tr('تاریخ مقصد'),tr('انتقال با همین ساعت'))+(series?option('pause',tr('تعلیق موقت تکرارها'),tr('آخرین روز تعلیق')+' ('+tr('شامل این روز')+')',tr('تعلیق تا این تاریخ')):''):''}
 <div class=j-actions><button class=primary>${t?tr('ذخیرهٔ تغییرات'):tr('ثبت فعالیت')}</button><button type=button id=cancel>${tr('انصراف')}</button>
 ${advanced?'<button type=button id=del aria-label="'+tr('حذف فقط همین نوبت')+'" title="'+tr('حذف فقط همین نوبت')+'">'+trash+'</button>':''}</div></form>`
 const form=modal.firstChild,title=$('title'),cat=$('cat'),a=$('a'),b=$('b'),floating=$('floating')
 title.value=t?.title||'';cat.selectedIndex=t?.cat??3
 floating.checked=!!t&&!initial
 if(initial)[a.value,b.value]=initial.split('–')
 const mins=v=>Number(v.slice(0,2))*60+Number(v.slice(-2))
 const draft=()=>({title:title.value.trim(),cat:cat.selectedIndex,time:floating.checked?'':a.value+'–'+b.value})
 function conflict(day,item){
  if(!item.time)return ''
  const [from,to]=item.time.split('–')
  const clash=tasks(day).find(x=>x.id!==t?.id&&x.time&&from<x.time.slice(-5)&&to>x.time.slice(0,5))
  if(clash)return tr('تداخل با')+' «'+clash.title+'» '+tr('در')+' ⁦'+digits(clash.time)+'⁩'
  try{plannerRules.checkSlot(db,day===s&&t?t.id:day+'_ucheck',item)}catch(e){return e.message==='Time conflict'?tr('این بازه با کار دیگری تداخل دارد')+'.':tr('پیش از کلاس')+tr('،')+' '+tr('فقط انگلیسی و استراحت مجاز است')+'.'}
  return ''
 }
 function validate(force=false){
  const free=floating.checked
  form.querySelector('.j-times').hidden=free
  a.disabled=b.disabled=free
  const valid=validTime(a.value)&&validTime(b.value)
  const n=mins(b.value)-mins(a.value)
  $('duration').textContent=free?tr('شناور')+' · '+fa(15)+' '+tr('دقیقه'):valid&&n>0?[n>=60?fa(Math.floor(n/60))+' '+(isEnglish()?'hr':tr('ساعت')):'',n%60?fa(n%60)+' '+tr('دقیقه'):''].filter(Boolean).join(' '+tr('و')+' '):''
  for(const el of [a,b])errorAt(el,!free&&!validTime(el.value)&&(force||el.value.length>=5||el.dataset.blur)?tr('از ۰۰:۰۰ تا ۲۳:۵۹'):'')
  const msg=!free&&valid?(n<=0?tr('پایان باید بعد از شروع باشد')+'.':conflict(s,draft())):''
  $('err').textContent=msg
  return free||valid&&!msg
 }
 for(const el of [a,b])el.onblur=()=>{el.dataset.blur='1';validate()}
 $('cancel').onclick=dismissJournal
 async function saveItem(item,msg){
  await commitJournal('save',{rev,item,id:item.id},msg)
  // A retry is always explicit. Never overwrite a concurrent edit.
  if(modal.open&&modal.firstChild===form&&rev!==db.rev){
   const current=t&&tasks(s).find(x=>x.id===t.id)
   if(!t||JSON.stringify(current)===JSON.stringify(t))rev=db.rev
   else $('jProblem').textContent=tr('این فعالیت روی دستگاه دیگری تغییر کرده است')+'. '+tr('متن را کپی کن و فعالیت را دوباره باز کن')+'.'
  }
 }
 form.onsubmit=e=>{
  e.preventDefault()
  if(!validate(true))return
  saveItem({...t,id:t?.id||s+'_u'+Date.now(),...draft()},t?tr('فعالیت به‌روز شد')+'.':tr('فعالیت ثبت شد')+'.')
 }
 if(advanced){
  const changed=()=>{const d=draft();return d.title!==t.title||d.cat!==t.cat||d.time!==(t.time||'')}
  $('del').onclick=async()=>{
   if(await ask(series?tr('فقط همین نوبت حذف شود')+tr('؟')+' '+tr('تکرارهای دیگر باقی می‌مانند')+'.':tr('این فعالیت حذف شود')+tr('؟'),tr('حذف'),true))saveItem({...t,deleted:true},tr('فعالیت حذف شد')+'.')
  }
  for(const id of series?['postpone','pause']:['postpone']){
   const move=id==='postpone',day=$(id+'Day')
   day.value=shift(s,move?1:7)
   const check=()=>errorAt(day,!validDay(day.value)?tr('تاریخ معتبر انتخاب کن')+'.':move?
    day.value===s?tr('روز دیگری انتخاب کن')+'.':conflict(day.value,t):
    day.value<s||day.value>shift(s,366)?tr('از روز فعالیت تا ۳۶۶ روز بعد را انتخاب کن')+'.':'')
   day.oninput=check
   day.closest('details').ontoggle=e=>{if(e.target.open)check()}
   $(id).onclick=async()=>{
    if(!check())return
    const date=day.value
    if((!move||changed())&&!await ask((changed()?tr('ویرایش‌های ذخیره‌نشده کنار گذاشته شوند و')+' ':'')+(move?tr('فعالیت منتقل شود')+tr('؟'):tr('تکرارها تا')+' '+readableDay(date)+tr(' معلق شوند؟')),move?tr('انتقال'):tr('تعلیق')))return
    commitJournal('action',{op:move?'move':'pause',args:[t.id,date],rev},move?tr('فعالیت منتقل شد')+'.':tr('فعالیت معلق شد')+'.',move?date:null)
   }
  }
 }
 openJournal()
 form.oninput=()=>validate()
 validate()
}
