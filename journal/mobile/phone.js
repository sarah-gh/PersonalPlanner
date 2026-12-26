const bridge=window.Capacitor.Plugins.Notebook
const offline=replica(plannerRules,apply,validateTask)
const empty=()=>({rev:0,schedule:{week:[[],[],[],[],[],[],[]],start:'2000-01-01',end:'2000-01-01'},items:{},history:[],habits:{},habitHistory:{},language:{},career:{roadmap:''},reviews:{},preferences:{},suspended:{}})
let localState,info
const uid=()=>crypto.randomUUID?crypto.randomUUID():[4,2,2,2,6].map(n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('')).join('-')
function connection(){
 if(!info)return
 groupStatus()
 const status=info.groupMode&&!info.paired?tr('دفتر من'):!info.paired?tr('دفتر مستقل'):info.conflicts.length?tr('تعارض')+' · '+fa(info.conflicts.length):info.pending?tr('صف')+' · '+fa(info.pending):Date.now()-info.last<45000?tr('همگام'):tr('آفلاین')
 $('mobile').textContent=status
 if(info.paired&&$('syncDetail'))$('syncDetail').textContent=tr('تغییرات در صف')+': '+fa(info.pending)+' · '+tr('آخرین اتصال')+': '+(info.last?new Date(info.last).toLocaleString(locale(),{timeZone:'Asia/Tokyo'}):tr('هنوز انجام نشده'))
}
async function api(url,payload){
 if(url==='state'){
  const result=await bridge.request({op:'get'})
  if(!info||result.version>=info.version){
   info=result;localState=result.state||empty()
  }
  connection()
  return {...offline.view(localState),rev:info.version}
 }
 if(!info||payload.rev!==info.version)throw Error(tr('دوباره تلاش کن'))
 const m={...payload,uid:uid(),at:new Date().toISOString(),op:url==='save'?'save':payload.op}
 m.prev=offline.before(localState,m)
 const state=JSON.parse(JSON.stringify(localState))
 try{offline.run(state,m)}catch{throw Error(tr('زمان و تداخل یا وضعیت کار را بررسی کن'))}
 await bridge.request({op:'put',version:payload.rev,state,change:m})
}
async function mobile(){

 modal.innerHTML='<h2>'+tr('دفتر شخصی')+'</h2><p>'+tr('کارهای شخصی روی گوشی ذخیره می‌شوند')+'. '+tr('برای کارهای مشترک به لپ‌تاپ شخصی نیازی نداری')+'.</p><button id=directGroup class=primary>'+tr('مدیریت گروه')+'</button><h3>'+tr('اتصال اختیاری به لپ‌تاپ خودم')+'</h3><small id=syncDetail></small><p>'+tr('روی لپ‌تاپ از')+' «'+tr('اتصال گوشی')+'» '+tr('گزینهٔ')+' «'+tr('اتصال اپ اندروید')+'» '+tr('را باز کن و کد را اسکن کن')+'.</p><button class=primary id=scan>'+tr('اسکن')+' QR</button><input dir=ltr type=password autocomplete=off placeholder="IP/key" id=pairInput><div class=flex><button class=primary id=connect>'+tr('اتصال دستی')+'</button><button id=refreshNow>'+tr('همگام‌سازی')+'</button><button id=unlink>'+tr('قطع اتصال')+'</button><button id=close>'+tr('بستن')+'</button></div><p id=problem role=alert></p><div id=rejects></div>'
 openJournal()
 connection()
 $('directGroup').onclick=()=>{modal.close();phoneGroup()}
 $('close').onclick=()=>modal.close()
 $('unlink').hidden=!info.paired
 $('refreshNow').onclick=async()=>{await bridge.request({op:'refresh'});$('problem').textContent=tr('در حال بررسی شبکه')+'…';setTimeout(sync,2000)}
 async function pair(value){
  try{
   if(value&&!info.paired&&!await ask(tr('این اتصال دفتر خصوصی و تغییرهای گوشی را با لپ‌تاپ شخصی همگام می‌کند')+'. '+tr('فقط کد لپ‌تاپ خودت را وارد کن')+'. '+tr('برای عضویت در کارهای مشترک از مدیریت گروه استفاده کن')+'. '+tr('ادامه')+tr('؟')))return
   await bridge.request({op:'pair',value})
   $('problem').textContent=value?tr('کد ثبت شد')+tr('،')+' '+tr('آخرین اتصال را بررسی کن')+'.':tr('ارتباط قطع شد')+'. '+tr('داده‌ها روی گوشی ماندند')+'.'
   await sync();$('unlink').hidden=!info.paired
  }catch(e){$('problem').textContent=tr(e.message)}
 }
 $('scan').onclick=async()=>{try{const r=await bridge.scan();if(r.value)await pair(r.value)}catch{$('problem').textContent=tr('مجوز دوربین یا ورود دستی را بررسی کن')+'.'}}
 $('connect').onclick=()=>{if($('pairInput').value.trim())pair($('pairInput').value.trim())}
 $('unlink').onclick=()=>pair('')
 if(info.conflicts.length){
  $('rejects').innerHTML='<h3>'+tr('تغییرهای اعمال‌نشده')+'</h3><p>'+tr('نسخهٔ لپ‌تاپ حفظ شد')+'. '+tr('تغییرهای گوشی را بررسی و در صورت نیاز دوباره وارد کن')+'.</p>'
  for(const m of info.conflicts){
   const line=document.createElement('p');line.className='entry';line.dir='auto'
   line.textContent=[m.at,m.op,m.id,m.item?JSON.stringify(m.item):JSON.stringify(m.args)].join(' · ')
   $('rejects').append(line)
  }
 }
}
$('mobile').onclick=mobile
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})


function groupStatus(){
 const status=$('homeStatus')
 const label=info?.groupMode?(Date.now()-info.groupLast<25000?tr('ارتباط مستقیم با اعضا'):info.listening?tr('در جست‌وجوی اعضا')+' · '+tr('ذخیره روی گوشی'):tr('در انتظار وای‌فای')+' · '+tr('ذخیره روی گوشی')):db?.roomId?tr('برای ارتباط مستقیم')+tr('،')+' '+tr('کد همین گروه را وارد کن'):tr('دفتر مستقل')
 if(status)status.textContent=label
 if($('groupStatusText'))$('groupStatusText').textContent=label+(info.groupMode&&info.groupLast?' · '+tr('آخرین ارتباط')+' '+new Date(info.groupLast).toLocaleString(locale(),{timeZone:'Asia/Tokyo'}):'')
}
async function phoneGroup(){
 const mode=info.groupMode
 modal.innerHTML='<h2>'+tr('مدیریت گروه')+'</h2><small id=groupStatusText></small>'+
 '<p>'+tr('همهٔ اعضا می‌توانند کار مشترک ثبت کنند و اعضای جدید را دعوت کنند')+'. '+tr('دفتر خصوصی فقط روی دستگاه‌های شخصی می‌ماند')+'.</p>'+
 (mode?'<button class=primary id=showInvite>'+tr('نمایش کد دعوت')+'</button><div id=groupQR></div><button id=pollGroup>'+tr('همگام‌سازی')+'</button><button id=leaveGroup>'+tr('ترک گروه')+'</button>':
 '<p>'+tr('روی وای‌فای خانه')+tr('،')+' '+tr('دعوت گروه را از هر گوشی یا لپ‌تاپ عضو بگیر')+'. '+tr('کد اتصال دفتر شخصی را اینجا وارد نکن')+'.</p><input id=groupCode type=password autocomplete=off dir=ltr placeholder="'+tr('کد دعوت گروه')+'">'+
 '<button id=scanGroup>'+tr('اسکن')+' QR '+tr('گروه')+'</button><button class=primary id=joinGroup>'+tr('پیوستن با کد')+'</button>'+
 (!db.roomId?rule+'<button id=hostGroup class=paper>'+tr('ساخت گروه تازه')+'</button>':'<button id=leaveGroup>'+tr('ترک گروه')+'</button>'))+
 '<p id=groupProblem role=alert></p><button id=closeGroup>'+tr('بستن')+'</button>'
 openJournal()
 groupStatus()
 const problem=$('groupProblem')
 $('closeGroup').onclick=()=>modal.close()
 modal.onclose=()=>{modal.onclose=null;if($('groupQR'))$('groupQR').replaceChildren();if($('groupCode'))$('groupCode').value=''}
 let waiting=false
 async function command(op,value=''){
  if(waiting)return
  waiting=true
  problem.textContent=tr('در حال بررسی')+'…'
  try{
   await bridge.request({op,value,initial:empty()})
   await sync()
   if(op==='refresh'){problem.textContent=tr('درخواست ارسال شد')+'. '+tr('زمان آخرین ارتباط را بررسی کن')+'.';return}
   if($('groupProblem')===problem&&modal.open){
    if(op==='host'||op==='join')await phoneGroup()
    else modal.close()
   }
  }catch(e){problem.textContent=tr(e.message)||tr('اتصال برقرار نشد')+'.'}
  finally{waiting=false}
 }
 if($('hostGroup'))$('hostGroup').onclick=()=>command('host')
 if($('pollGroup'))$('pollGroup').onclick=()=>command('refresh')
 if($('leaveGroup'))$('leaveGroup').onclick=async()=>{
  if(await ask(tr('فهرست روی دستگاه‌ها می‌ماند و انتقال متوقف می‌شود')+'. '+tr('قبل از خروج تغییرها را همگام کن')+'. '+tr('ادامه')+tr('؟')))command('leave')
 }
 if($('joinGroup'))$('joinGroup').onclick=()=>{
  const invite=$('groupCode').value.trim()
  if(!invite.startsWith('PPGROUP:')){problem.textContent=tr('کد گروه باید با')+' PPGROUP:'+tr(' شروع شود.')+' '+tr('کد تازه را از یکی از اعضا بگیر')+'.';return}
  command('join',invite.slice(8))
 }
 if($('scanGroup'))$('scanGroup').onclick=async()=>{
  try{
   const {value}=await bridge.scan()
   if(!value)return
   if(!value.startsWith('PPGROUP:')){problem.textContent=tr('این کد دعوت گروه نیست')+'.';return}
   command('join',value.slice(8))
  }catch{problem.textContent=tr('دسترسی دوربین را بررسی کن یا دستی وارد کن')+'.'}
 }
 if($('showInvite'))$('showInvite').onclick=async()=>{
  try{
   const result=await bridge.request({op:'invite'})
   if(!result.invite)throw Error(tr('وای‌فای را بررسی کن')+'.')
   if(!modal.open||$('groupProblem')!==problem)return
   $('groupQR').innerHTML='<svg style="background:white;display:block;width:min(220px,100%);margin:12px auto" viewBox="0 0 '+result.size+' '+result.size+'" shape-rendering="crispEdges"><path fill="black" d="'+result.qr+'"/></svg><input id=groupInvite dir=ltr readonly>'
   $('groupInvite').value='PPGROUP:'+result.invite
   $('groupInvite').onclick=()=>$('groupInvite').select()
   problem.textContent=''
  }catch(e){problem.textContent=tr(e.message)}
 }
}
