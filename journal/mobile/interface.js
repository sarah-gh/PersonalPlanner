const uiText=(fa,en)=>isEnglish()?en:fa
const pageTitle=i=>pref.language==='ja'?jp[i]:tr(pages[i])
function phoneTabs(){
 const tabs=$('tabs')
 const shortcuts=[0,1,2,page>2?page:3]
 tabs.innerHTML=shortcuts.map(i=>'<button data-page="'+i+'" '+(i===page?'class=on aria-current=page':'')+'>'+pageTitle(i)+'</button>').join('')+
 '<button id=allPages aria-haspopup=dialog aria-label="'+uiText('همهٔ صفحه‌ها','All pages')+'"><svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">'+[1,11].map(x=>[1,11].map(y=>'<rect x="'+x+'" y="'+y+'" width="7" height="7" rx="2"/>').join('')).join('')+'</svg></button>'
 tabs.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>tab(+b.dataset.page))
 $('allPages').onclick=()=>{
  modal.innerHTML='<h2>'+uiText('همهٔ صفحه‌ها','All pages')+'</h2><div class=page-menu>'+pages.map((_,i)=>'<button data-jump="'+i+'" aria-pressed="'+(i===page)+'">'+pageTitle(i)+'</button>').join('')+'</div>'
  modal.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{modal.close();tab(+b.dataset.jump)})
  openJournal()
 }
}
function phoneExtras(){
 if(page===9){
  L.insertAdjacentHTML('beforeend',rule+'<button class=primary id=backupMenu>'+uiText('پشتیبان‌گیری و بازیابی','Backup and restore')+'</button>')
  $('backupMenu').onclick=backupPanel
 }
}
function portableState(state){
 const data=JSON.parse(JSON.stringify(state))
 data.format=1
 const prefs=data.preferences
 if(prefs?.lists)prefs.lists={private:prefs.lists.private||{}}
 if(prefs)delete prefs.roomId
 data.documents??={'weekly-plan':'','career-roadmap':data.career.roadmap||'','language-learning':data.language.plan||'',progress:data.language.progress||''}
 validate(data)
 return data
}
function checkImport(d){
 validate(d)
 check(!d.preferences.roomId||/^[a-f0-9]{64}$/.test(d.preferences.roomId))
 check(!d.preferences.notebook?.first||['0','5','6'].includes(String(d.preferences.notebook.first)))
 for(const [scope,rows] of Object.entries(d.preferences.lists||{})){
  check(scope==='private'||/^[0-9a-f]{64}$/.test(scope))
  for(const [id,r] of Object.entries(rows)){
   check(/^[a-f0-9-]{36}$/.test(id)&&typeof r.title==='string'&&typeof r.author==='string')
   if(r.day){plannerRules.date(r.day);check(validTime(r.time))}
   if(r.pot!==undefined)check(/^[0-5]$/.test(r.pot))
   if(r.next)plannerRules.date(r.next)
   if(r.watered)plannerRules.date(r.watered)
  }
 }
 check(typeof d.career.roadmap==='string'||!d.career.roadmap)
 for(const rows of d.schedule.week)for(const t of rows)if(t.time)validateTask('2000-01-01_test',t)
 for(const t of Object.values(d.habits))plannerRules.date(t.start)
 return d
}
async function backupPanel(){
 const label=uiText('پشتیبان‌گیری و بازیابی','Backup and restore')
 modal.innerHTML='<h2>'+label+'</h2><p>'+uiText('نسخه‌های محلی با حذف برنامه پاک می‌شوند. برای نگهداری جداگانه، فایل JSON را در جای امن ذخیره کن.','Local snapshots are removed on uninstall. Save a JSON file in a safe location to keep a separate copy.')+'</p>'+
 '<div class=backup-buttons><button id=backupNow class=primary>'+uiText('پشتیبان محلی','Back up now')+'</button><button id=exportFile>'+uiText('خروجی JSON','Export JSON')+'</button><button id=importFile>'+uiText('ورود JSON','Import JSON')+'</button></div>'+
 '<input hidden type=file id=importSource accept=".json,application/json"><p id=backupStatus role=status></p><div id=snapshots></div>'
 openJournal()
 const status=$('backupStatus'),target=$('snapshots')
 const safe=fn=>async()=>{try{await fn()}catch{status.textContent=uiText('عملیات انجام نشد. فایل و وضعیت اتصال را بررسی کن.','Could not complete. Check your file and connection.')}}
 async function restore(source){
  if(info.paired){status.textContent=uiText('دفتر متصل را از لپ‌تاپ بازیابی کن تا همگام‌سازی تغییرات را بازنویسی نکند.','Restore a paired notebook on your laptop to avoid overwriting changes during sync.');return}
  const rev=info.version
  if(source.state)checkImport(source.state)
  if(!await ask(uiText('دفتر شخصی جایگزین شود؟ از وضعیت فعلی پشتیبان گرفته می‌شود. کارهای مشترک حفظ می‌شوند.','Replace your private notebook? A snapshot will be saved first. Shared tasks will be kept.'),uiText('بازیابی','Restore'),true))return
  await bridge.request({op:'restore',version:rev,...source})
  modal.close();await sync();toast(uiText('دفتر بازیابی شد.','Notebook restored.'))
 }
 async function refresh(){
  const {snapshots}=await bridge.request({op:'snapshots'})
  target.replaceChildren()
  for(const item of snapshots){
   const b=document.createElement('button')
   b.textContent=new Date(item.stamp).toLocaleString(locale(),{timeZone:'Asia/Tokyo'})+' · '+uiText('بازیابی','Restore')
   b.onclick=safe(()=>restore({snapshot:item.id}))
   target.append(b)
  }
 }
 $('backupNow').onclick=safe(async()=>{await bridge.request({op:'snapshot',initial:localState});await refresh();status.textContent=uiText('پشتیبان محلی ذخیره شد.','Snapshot saved.')})
 $('exportFile').onclick=safe(async()=>{
  const result=await bridge.exportFile({data:JSON.stringify(portableState(localState))})
  if(result.saved)status.textContent=uiText('فایل ذخیره شد.','File saved.')
 })
 const input=$('importSource')
 $('importFile').onclick=()=>input.click()
 input.onchange=safe(async()=>{
  const file=input.files[0];input.value=''
  if(!file)return
  check(file.size<=12000000)
  await restore({state:JSON.parse(await file.text())})
 })
 await safe(refresh)()
}
