const collapsedLists=new Set()
const listNames=scope=>[...new Set(Object.values(db.lists?.[scope]||{}).filter(v=>v.group&&!v.archived&&!v.day).map(v=>v.group))]
function listInput(scope){
 return '<label>'+tr('نام دسته')+'<input dir=auto id=listName maxlength=60 list=listNames placeholder="'+tr('مثلاً خرید سوپر')+'"></label><datalist id=listNames>'+listNames(scope).map(name=>'<option value="'+esc(name)+'"></option>').join('')+'</datalist>'
}
function batchTodo(scope,source){
 const shared=scope!=='private'
 modal.innerHTML='<form class=todo-form><h2>'+tr('افزودن دسته‌ای')+'</h2><small>'+tr(shared?'همهٔ اعضای گروه':'فقط برای من')+'</small>'+listInput(scope)+'<label>'+tr('هر قلم در یک خط')+'<textarea id=batchLines dir=auto rows=6 required maxlength=12100 placeholder="'+tr('نان، شیر، میوه').replaceAll('، ','&#10;').replaceAll(', ','&#10;')+'"></textarea></label><button class=primary>'+tr('ثبت')+'</button></form>'
 $('listName').required=true
 $('listName').value=source?.closest('details')?.querySelector('bdi')?.textContent||''
 modal.firstChild.onsubmit=e=>{
  e.preventDefault()
  const lines=$('batchLines').value.split(/\r?\n/).map(t=>t.trim()).filter(Boolean)
  if(!lines.length||lines.length>100||lines.some(t=>t.length>120))return $('jProblem').textContent=tr('حداکثر ۱۰۰ قلم، هر قلم تا ۱۲۰ نویسه')
  const name=$('listName').value.trim()
  collapsedLists.delete(scope+':'+name)
  submitEntry('todo',[scope,'',lines[0],'','',tr(shared?'همه':'من'),name,...lines.slice(1)])
 }
 openJournal()
}
function filedTodo(v,cutoff){
 return v.filed||v.done&&v.doneDay&&v.doneDay<=cutoff
}
async function fileCompleted(scope){
 const cutoff=plannerRules.shift(today(),-7)
 const items=Object.entries(db.lists[scope]).filter(([,v])=>v.done&&!v.day&&!v.pot&&!v.plantId&&!v.archived&&!filedTodo(v,cutoff))
 if(items.length&&await ask(tr(scope==='private'?'انجام‌شده‌ها بایگانی شوند؟':'انجام‌شده‌ها برای همه بایگانی شوند؟'),tr('بایگانی')))
  return action('todo',[scope,'fileDone',...items.flatMap(([id,v])=>[id,v.event])])
}
function compactBoard(scope,label){
 const cutoff=plannerRules.shift(today(),-7),groups=new Map(),saved=[],active=[]
 for(const pair of Object.entries(db.lists?.[scope]||{})){
  const [,v]=pair
  if(v.archived||v.pot||v.plantId||v.day)continue
  if(filedTodo(v,cutoff)){saved.push(pair);continue}
  active.push(v)
  const key=v.group||''
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(pair)
 }
 function line([id,v],past=false){
  const call=op=>"todoChange('"+scope+"','"+id+"','"+op+"')"
  const author=['همه','من','Everyone','Me','All'].includes(v.author)?'':v.author
  const icon=(op,key,icon,cls='')=>'<button class="'+cls+'" aria-label="'+tr(key)+'" title="'+tr(key)+'" onclick="'+call(op)+'">'+icon+'</button>'
  const tick=past?'':'<button class=tick aria-label="'+esc(v.title)+'" aria-pressed="'+v.done+'" onclick="'+call(v.done?'no':'yes')+'">'+mark(v.done)+'</button>'
  const tools=past?btn(tr('بازگردانی'),call('unfile'),'todo-restore'):
   (scope==='private'&&db.roomId&&!v.done?icon('copy','کپی به مشترک','↗'):'')+
   icon('edit','ویرایش','✎','todo-edit')+icon('file','بایگانی','<svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 3h16v4H2zM4 7v10h12V7M8 10h4"/></svg>','todo-file')
  return '<div class="task quick-item '+(v.done?'done':'')+'">'+tick+'<span class=label><bdi>'+esc(v.title)+'</bdi>'+((past&&v.group)||author?'<small>'+esc([past&&v.group,author].filter(Boolean).join(' · '))+'</small>':'')+'</span><span class=quick-tools>'+tools+icon('archive','حذف',trash,'todo-delete')+'</span></div>'
 }
 const block=([name,items])=>{
  const lines=items.map(x=>line(x)).join('')
  if(!name)return lines
  return '<details class=todo-group '+(collapsedLists.has(scope+':'+name)?'':'open')+' ontoggle="toggleList(this,\''+scope+'\')"><summary><bdi>'+esc(name)+'</bdi> <small>'+fa(items.filter(([,v])=>v.done).length)+' / '+fa(items.length)+'</small></summary>'+lines+btn('＋ '+tr('افزودن به دسته'),"batchTodo('"+scope+"',this)",'add-more')+'</details>'
 }
 return '<section class=quick-board><h2>'+label+'</h2><div class=quick-bar><small>'+summary(active)+'</small>'+btn('＋ '+tr('افزودن دسته‌ای'),"batchTodo('"+scope+"')",'batch-open')+'</div>'+
 [...groups].map(block).join('')+(active.length?'':'<p>'+tr('هنوز کاری ثبت نشده است')+'.</p>')+
 (active.some(v=>v.done)?btn(tr('بایگانی انجام‌شده‌ها'),"fileCompleted('"+scope+"')",'file-all'):'')+
 '<details class=todo-past><summary>'+tr('بایگانی')+' · '+fa(saved.length)+'</summary><small>'+tr('کارهای تیک‌خورده پس از ۷ روز اینجا می‌آیند.')+'</small>'+saved.map(pair=>line(pair,true)).join('')+'</details></section>'
}
function toggleList(el,scope){
 if(!el.isConnected)return
 const key=scope+':'+el.querySelector('bdi').textContent
 if(el.open)collapsedLists.delete(key)
 else collapsedLists.add(key)
}
function housePage(timed){
 const room=db.roomId,lists=db.lists||{}
 const board=(scope,label,scheduled=false)=>{
  if(!scheduled)return compactBoard(scope,label)
  const a=Object.entries(lists[scope]||{}).filter(([,v])=>!v.archived&&!v.pot&&!v.plantId&&!!v.day===scheduled)
  a.sort(([,x],[,y])=>Number(x.done)-Number(y.done)||(x.day+x.time).localeCompare(y.day+y.time))
  return '<h2>'+label+'</h2><small>'+summary(a.map(([,v])=>v))+'</small>'+rule+a.map(([id,v])=>{
   const call=op=>"todoChange('"+scope+"','"+id+"','"+op+"')"
   return '<div class="task todo-row '+(v.done?'done':'')+'"><button class=tick aria-label="'+esc(v.title)+'" aria-pressed="'+v.done+'" onclick="'+call(v.done?'no':'yes')+'">'+mark(v.done)+'</button><div class=label><p dir=auto>'+esc(v.title)+'</p><small>'+(v.day?esc(fmt(v.day))+' · '+digits(v.time)+' · ':'')+esc(v.author)+'</small></div>'+(scope==='private'&&room&&!v.done?btn(tr('کپی به مشترک'),call('copy')):'')+'<span class=todo-tools>'+btn(tr('ویرایش'),call('edit'),'todo-edit')+btn(tr('حذف'),call('archive'),'todo-delete')+'</span>'+'</div>'
  }).join('')+(a.length?'':'<p>'+tr('هنوز کاری ثبت نشده است')+'.</p>')
 }
 R.innerHTML=hero(timed?tr('کارهای مشترک'):tr('لیست کارها'),timed?'Together':'To do',timed?7:8)+
 '<div class=row>'+btn(timed?'＋ '+tr('کار مشترک'):'＋ '+tr('کار تازه'),'newTodo()','primary')+(db.pc?btn(tr('مدیریت گروه'),'manageHouse()'):typeof phoneGroup==='function'?btn(tr('مدیریت گروه'),'phoneGroup()'):'')+'</div><small id=homeStatus></small>'+rule+
 (timed?(room?board(room,tr('قرارهای زمان‌دار'),true)+'<small>'+tr('زمان‌ها به وقت توکیو هستند')+'. '+tr('قرارها در تقویم هر عضو هم دیده می‌شوند')+'.</small>':''):board('private',tr('فقط برای من')))
 L.innerHTML=room?board(room,tr('مشترک بدون زمان')):hero(tr('هنوز عضو گروه نیستی'),'Together',theme)+(typeof phoneGroup==='function'?'<p>'+tr('از مدیریت گروه با کد دعوت وارد شو یا روی این گوشی گروه بساز')+'.</p>':'<p>'+tr('در ویندوز از مدیریت گروه یک گروه بساز یا کد دعوت را وارد کن')+'.</p>')
 if(!timed)plantShelf()
 if(db.pc)houseStatus();else if(typeof groupStatus==='function')groupStatus()
}
async function houseStatus(){
 const h=await api('house').catch(()=>null)
 if(h&&$('homeStatus'))$('homeStatus').textContent=h.error?tr('خطای شبکه'):h.enabled?(Date.now()-h.last<20000?tr('ارتباط مستقیم با اعضا'):h.ip?tr('در جست‌وجوی اعضای گروه'):tr('در انتظار وای‌فای')):tr('گروهی متصل نیست')
}
setInterval(()=>{if(db?.pc&&$('homeStatus'))houseStatus()},6000)
async function todoChange(scope,id,op){
 if(op==='copy')return newTodo(db.lists.private[id].title)
 const row=db.lists?.[scope]?.[id]
 if(!row||row.archived)return
 if(op==='edit')return newTodo('',scope,id)
 if(op==='file'||op==='unfile')return action('todo',[scope,id,op,row.event])
 if(op==='archive'){
  if(!await ask(tr(scope==='private'?'این کار حذف شود؟':'این کار برای همهٔ اعضا حذف شود؟')+' «'+row.title+'»',tr('حذف'),true))return
  return action('todo',[scope,id,op,row.event])
 }
 return action('todo',[scope,id,op])
}
function newTodo(copy='',originalScope='',id=''){
 const row=id?db.lists?.[originalScope]?.[id]:null
 if(id&&(!row||row.archived))return
 const timed=row?originalScope!=='private':page===10
 if(timed&&!db.roomId)return typeof phoneGroup==='function'?phoneGroup():toast(tr('ابتدا عضو گروه شو')+'.')
 const room=db.roomId
 modal.innerHTML='<form class=todo-form><h2>'+(row?tr('ویرایش'):timed?tr('کار مشترک'):tr('کار تازه'))+'</h2><label>'+tr('عنوان')+'<input id=what dir=auto maxlength=120 required></label><div class=todo-meta><label>'+tr('نمایش')+'<select id=scope>'+(!timed&&!copy?'<option value=private>'+tr('فقط برای من')+'</option>':'')+(room?'<option value=shared>'+tr('همهٔ اعضای گروه')+'</option>':'')+'</select></label><label>'+tr('نام یا مسئول')+'<input id=who dir=auto maxlength=32 placeholder="'+tr('مثلاً همه')+'"></label></div>'+(room?'<div id=timing><label>'+tr('زمان‌بندی')+'<select id=kind><option value=none>'+tr('بدون زمان')+tr('،')+' '+tr('مثل خرید')+'</option><option value=event>'+tr('تاریخ و ساعت')+tr('،')+' '+tr('مثل مهمانی')+'</option></select></label><div id=timingFields><label>'+tr('تاریخ')+'<input id=when type=date required></label><label>'+tr('ساعت')+'<input id=hour type=time required></label></div></div>':'')+'<button class=primary>'+tr('ثبت')+'</button> <button type=button onclick="dismissJournal()">'+tr('انصراف')+'</button></form>'
 const groupBox=document.createElement('div')
 groupBox.innerHTML=listInput(timed?room:'private')
 modal.firstChild.querySelector('.primary').before(groupBox)
 $('listName').value=row?.group||''
 if(room){
  $('when').value=row?.day||selected
  if(row?.day){$('kind').value='event';$('hour').value=row.time}
  const update=()=>{
   $('timing').hidden=$('scope').value==='private'
   const scheduled=!$('timing').hidden&&$('kind').value==='event'
   $('timingFields').hidden=!scheduled
   groupBox.hidden=scheduled
   $('listNames').innerHTML=listNames($('scope').value==='private'?'private':room).map(name=>'<option value="'+esc(name)+'"></option>').join('')
   $('hour').disabled=$('when').disabled=!scheduled
  }
  $('kind').onchange=$('scope').onchange=update
  update()
 }
 if(row){
  $('scope').disabled=true
  $('who').value=row.author
 }
 $('what').value=row?.title||copy
 modal.firstChild.onsubmit=e=>{
  e.preventDefault()
  const scope=$('scope').value==='private'?'private':room
  if(!$('what').value.trim()||scope!=='private'&&room!==db.roomId)return
  const args=[scope,'',$('what').value.trim(),$('when')&&!$('when').disabled?$('when').value:'',$('hour')&&!$('hour').disabled?$('hour').value:'',$('who').value.trim()||(scope==='private'?tr('من'):tr('همه'))]
  if(row)args.splice(1,1,id,'edit')
  if(row)args.push(row.event)
  args.push(groupBox.hidden?'':$('listName').value.trim())
  submitEntry('todo',args)
 }
 openJournal()
}
async function manageHouse(){
 const h=await api('house')
 modal.innerHTML='<h2>'+tr('مدیریت گروه')+'</h2><p>'+tr('همهٔ اعضا دسترسی برابر دارند')+'. '+tr('کد دعوت را فقط به اعضای مورد اعتماد بده')+'. '+tr('برای کارهای مشترک از کد اتصال دفتر خصوصی استفاده نکن')+'.</p>'+
 (h.enabled?((h.qr?'<svg style="width:190px;background:white;display:block;margin:auto" viewBox="-4 -4 45 45" shape-rendering="crispEdges"><path fill="black" d="'+h.qr+'"/></svg><label>'+tr('کد دعوت گروه')+'<input id=invite dir=ltr readonly></label>':tr('در انتظار اتصال وای‌فای'))+'<small>'+tr('عضو جدید می‌تواند از کد هر دستگاه گروه استفاده کند')+'.</small>'+btn(tr('خروج از گروه'),"roomCommand('leave')")):
 '<label>'+tr('نشانی وای‌فای این دستگاه')+'<select id=hostIp></select></label>'+btn(tr('ساخت گروه تازه'),"roomCommand('host')",'primary')+rule+'<label>'+tr('کد دعوت از یکی از اعضا')+'<input type=password autocomplete=off dir=ltr id=joinCode></label>'+btn(tr('پیوستن به گروه'),"roomCommand('join')",'paper'))+'<p id=homeError></p>'+btn(tr('بستن'),'modal.close()')
 if($('hostIp'))h.addresses.forEach(ip=>$('hostIp').add(new Option(ip,ip)))
 if($('invite')){$('invite').value='PPGROUP:'+h.code;$('invite').onclick=()=>$('invite').select()}
 openJournal()
}
async function roomCommand(op){
 if(op==='leave'&&!await ask(tr('همگام‌سازی متوقف و فهرست این گروه پنهان می‌شود')+'. '+tr('گروهٔ جدید فهرست جدا دارد')+'. '+tr('ادامه')+tr('؟')))return
 const address=op==='host'?$('hostIp').value:op==='join'?$('joinCode').value.trim():''
 if(op==='join'&&!address.startsWith('PPGROUP:')){$('homeError').textContent=tr('کد دعوت گروه باید با')+' PPGROUP:'+tr(' شروع شود.')+' '+tr('کد تازه را از یکی از اعضا بگیر')+'.';return}
 try{
  await api('house',{op,address:op==='join'?address.slice(8):address});modal.close();await sync()
  if(op==='host')await manageHouse()
 }catch{$('homeError').textContent=tr('کد دعوت یا اتصال شبکه را بررسی کن')+'.'}
}

