// Local botanical miniatures. Each silhouette is independent of the notebook palette.
const potNames=['سفالی','چینی آبی','سبد حصیری','یاسی','خال‌دار','یشمی']
function potDrawing(index){
 const k=Number(index)
 const [base,edge,accent]=[
  ['#ffbc93','#c16b50','#fff2da'],['#f5fbff','#84a6c0','#507fb5'],
  ['#f3d299','#b18356','#aa7145'],['#d9c5ef','#967ab1','#fff4da'],
  ['#ffdedc','#ce8594','#fef8e7'],['#b6dfd2','#518c80','#fff5ce']
 ][k]
 const vessels=[
  'M26 69H74L67 99Q50 104 33 99Z','M31 68Q14 96 40 102H60Q86 96 69 68Z',
  'M24 68H76L72 95Q70 104 50 103Q30 104 28 95Z','M35 68C35 77 21 81 31 96Q48 109 69 96C79 81 65 77 65 68Z',
  'M25 68H75Q72 102 50 102Q28 102 25 68Z','M27 68L74 68L79 80L65 100L36 100L21 80Z'
 ]
 const motifs=[
  '<path d="M32 82l6 5 6-5 6 5 6-5 6 5 6-5M34 92h32"/>',
  range(3,i=>'<path transform="translate('+(34+i*16)+' 86)" d="M0 7V-2Q-10-10 0-11Q10-10 0-2M0 4Q-8 3-6-3Q0-2 0 4Q8 3 6-3Q0-2 0 4"/>'),
  range(5,i=>'<path d="M30 '+(74+i*5)+'q20 6 40 0" stroke-dasharray="5 2" stroke-dashoffset="'+(i%2*3)+'"/>'),
  '<path fill="currentColor" stroke="none" d="M54 77a10 10 0 1 0 6 15Q44 96 54 77M61 77l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z"/>',
  range(8,i=>'<circle cx="'+(35+i%4*10)+'" cy="'+(i<4?79:89)+'" r="2.2" fill="currentColor"/>'),
  '<path d="M28 70l22 30 23-30M36 99l14-29 15 29M23 80h54"/>'
 ]
 const leaf=(x,y,a,h,w,c)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${w} ${h})"><path d="M0 0C-1.15-.18 -1.5-.72 0-1C.92-.76 1.54-.28 0 0" fill="${c}"/><path d="M0 0Q-.74-.5 0-1" fill="#fff" opacity=".24"/></g>`
 const flower=(x,y,c,r)=>`<g transform="translate(${x} ${y}) scale(${r})">${range(6,i=>'<ellipse transform="rotate('+60*i+')" cy="-4.5" rx="3.3" ry="5.4" fill="'+c+'" stroke="#fff9" stroke-width=".6"/>')}<circle r="3.1" fill="#e5a341"/></g>`
 const greens=['#648b70','#8db28a','#588479','#b3c789']
 let plant=''
 if(k===0||k===4){
  for(let i=0;i<7;i++)plant+=leaf(50,68,(i-3)*22,31+(i%3)*7,9,greens[i%4])
  if(k===4)plant+=flower(32,38,'#f37795',1.2)+flower(52,26,'#ffabb8',1.45)+flower(69,42,'#ce5f82',1.07)
  else plant+=range(5,i=>leaf(50,68,(i-2)*32,19+i%2*5,8,greens[(i+2)%4]))
 }else if(k===5){
  plant='<path d="M49 68V22M49 49Q25 50 25 34M49 56Q74 59 74 38" fill="none" stroke="#6f9c73" stroke-width="15" stroke-linecap="round"/><path stroke="#d3e3a6" stroke-width="2" stroke-dasharray="3 4" d="M48 65V19M24 30V44M74 36V53"/>'+flower(54,14,'#ff93a1',.85)
 }else{
  for(let i=0;i<5;i++){
   const x=16+i*17,y=12+Math.abs(i-2)*11+i%2*3
   plant+='<path d="M50 70 Q'+x+' 53 '+x+' '+y+'" fill="none" stroke="#698b63" stroke-width="1.7"/>'
   for(let j=0;j<3;j++)plant+=leaf(x+(50-x)*j*.1,y+11+j*9,(j%2?1:-1)*62,15,5,greens[(i+j)%4])
   if(k===1)plant+=flower(x,y,'#fff6dc',1)
   if(k===3)plant+=range(5,j=>leaf(x,y+14-j*3,(j%2?1:-1)*28,10,3.9,j%2?'#ac89cc':'#9474b3'))
   if(k===2)plant+=leaf(x,y+13,10,20,10,greens[i%4])
  }
 }
 return `<svg class="pot-drawing" viewBox="0 0 100 110" aria-hidden="true"><ellipse cx="50" cy="102" rx="31" ry="4" fill="#795764" opacity=".1"/><ellipse cx="50" cy="67" rx="23" ry="4" fill="#846351"/>${plant}<path d="${vessels[k]}" fill="${base}" stroke="${edge}" stroke-width="1.4"/><path d="M37 72Q31 85 40 96" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".28"/><g stroke="${accent}" color="${accent}" fill="none" stroke-width="1.6">${motifs[k]}</g><rect x="${k===3?31:24}" y="65" width="${k===3?38:52}" height="7" rx="3.5" fill="${base}" stroke="${edge}"/></svg>`
}

const potDate=s=>fmt(s,{day:'numeric',month:'short',year:'numeric'})
const waterDates=(list,id)=>[...new Set(Object.values(list).filter(v=>v.plantId===id&&!v.archived).map(v=>v.watered))].sort().reverse()
function plantShelf(){
 const shelf=document.createElement('section')
 shelf.className='plant-shelf'
 shelf.innerHTML='<div class=row><h2>'+tr('آبیاری گل‌ها')+'</h2><button class=paper id=newPlant>＋ '+tr('گلدان تازه')+'</button></div>'
 const list=[]
 for(const scope of ['private',db.roomId].filter(Boolean)){
  const rows=db.lists?.[scope]||{}
  for(const [id,p] of Object.entries(rows)){
   if(!p.pot||p.archived)continue
   const dates=waterDates(rows,id)
   const next=p.next&&(!dates.length||p.next>dates[0])?p.next:''
   list.push({scope,id,p,dates,next})
  }
 }
 list.sort((a,b)=>(a.next||'z').localeCompare(b.next||'z'))
 if(!list.length)shelf.insertAdjacentHTML('beforeend','<div class=pot-empty>'+potDrawing(2)+'<span>'+tr('برای هر گلدان، روز آبیاری و نوبت بعدی را جدا ثبت کن.')+'</span></div>')
 for(const {scope,id,p,dates,next} of list){
  const card=document.createElement('div')
  card.className='pot-card'
  card.innerHTML=`<button class=pot-edit>${potDrawing(p.pot)}<span><bdi>${esc(p.title)}</bdi> <small>${tr(scope==='private'?'شخصی':'مشترک')}</small>
   <small>${tr('آخرین آبیاری')} · ${dates.length?potDate(dates[0]):tr('ثبت نشده')}</small>
   <small class="${next&&next<=today()?'pot-due':''}">${tr('نوبت بعدی')} · ${next?potDate(next):'—'}</small></span></button>
   <button class=pot-log>${tr(dates[0]===today()?'امروز آب داده شد':'ثبت آبیاری')}</button>`
  card.firstChild.onclick=()=>plantEditor(scope,id)
  card.firstChild.title=tr('ویرایش')
  card.lastChild.onclick=()=>waterEditor(scope,id)
  shelf.append(card)
 }
 L.prepend(shelf)
 $('newPlant').onclick=()=>plantEditor()
}
function plantEditor(scope='private',id=''){
 const rev=db.rev,room=db.roomId,p=db.lists?.[scope]?.[id]
 const last=id?waterDates(db.lists[scope],id)[0]:''
 const next=p?.next&&(!last||p.next>last)?p.next:''
 modal.innerHTML=`<form><h2>${tr(id?'ویرایش گلدان':'گلدان تازه')}</h2>
 <label>${tr('نام گیاه')}<input id=plantName dir=auto maxlength=60 required></label>
 <fieldset class=pot-gallery><legend>${tr('شکل گلدان')}</legend>${potNames.map((name,i)=>'<button type=button data-pot="'+i+'">'+potDrawing(i)+tr(name)+'</button>').join('')}</fieldset>
 <input type=hidden id=potIndex>
 ${room&&!id?'<label>'+tr('نمایش')+'<select id=plantScope><option value=private>'+tr('فقط برای من')+'</option><option value=group>'+tr('همهٔ اعضای گروه')+'</option></select></label>':''}
 <label class=next-switch><input type=checkbox id=planWater>${tr('تعیین نوبت بعدی')}</label>
 <label id=nextLabel>${tr('نوبت بعدی')}<input type=date id=nextWater></label>
 <button class=primary>${tr('ذخیره')}</button><button type=button onclick="dismissJournal()">${tr('انصراف')}</button>
 ${id?'<button type=button id=archivePot>'+tr('بایگانی')+'</button>':''}</form>`
 $('plantName').value=p?.title||''
 const pick=i=>{
  $('potIndex').value=i
  modal.querySelectorAll('[data-pot]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pot===String(i)))
 }
 modal.querySelectorAll('[data-pot]').forEach(b=>b.onclick=()=>pick(b.dataset.pot))
 pick(p?.pot||'0')
 $('nextWater').value=next||(last===today()?shift(today(),1):today())
 $('planWater').checked=!!next
 $('planWater').onchange=()=>{$('nextLabel').hidden=!$('planWater').checked}
 $('planWater').onchange()
 if(id)$('archivePot').onclick=async()=>{
  if(await ask(tr('گلدان از فهرست بایگانی شود؟'),tr('بایگانی'),true))commitJournal('action',{op:'todo',args:[scope,id,'archive'],rev})
 }
 modal.firstChild.onsubmit=()=>{
  const target=$('plantScope')?.value==='group'?room:scope
  const day=$('planWater').checked?$('nextWater').value:''
  if(day&&last&&day<=last){errorAt($('nextWater'),tr('نوبت بعدی باید بعد از آخرین آبیاری باشد.'));return}
  commitJournal('action',{op:'plant',args:[target,id,'save',$('plantName').value.trim(),$('potIndex').value,day],rev})
 }
 openJournal()
}
function waterEditor(scope,id){
 const rev=db.rev,list=db.lists[scope],p=list[id],dates=waterDates(list,id)
 modal.innerHTML=`<form><h2>${tr('ثبت آبیاری')}</h2><div class=water-name>${potDrawing(p.pot)}<bdi>${esc(p.title)}</bdi></div>
 <label>${tr('روز آبیاری')}<input type=date id=wateredDay required></label>
 <h3>${tr('سابقهٔ آبیاری')}</h3><div class=water-history>${dates.map((d,i)=>'<div class=row><span>'+potDate(d)+'</span><button type=button data-remove="'+i+'">'+tr('حذف')+'</button></div>').join('')||tr('ثبت نشده')}</div>
 <button class=primary>${tr('ثبت آبیاری')}</button><button type=button onclick="dismissJournal()">${tr('انصراف')}</button></form>`
 const day=$('wateredDay')
 day.value=today()
 modal.firstChild.onsubmit=()=>{
  if(!errorAt(day,day.value>today()?tr('برای تاریخ آینده، نوبت بعدی را تعیین کن.'):dates.includes(day.value)?tr('این روز قبلاً ثبت شده است.') :''))return
  commitJournal('action',{op:'plant',args:[scope,id,'water',day.value],rev},tr('آبیاری ثبت شد.'))
 }
 modal.querySelectorAll('[data-remove]').forEach(b=>b.onclick=async()=>{
  const d=dates[+b.dataset.remove]
  if(await ask(tr('ثبت آبیاری حذف شود؟')+' '+potDate(d),tr('حذف'),true))commitJournal('action',{op:'plant',args:[scope,id,'undo',d],rev})
 })
 openJournal()
 day.onchange=()=>errorAt(day)
}
