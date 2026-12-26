// Journal edition pages: vision board, reading shelf and the Sunday letter.
// They reuse the planner helpers from book.js (hero, btn, mandala, art, fmt, fa, tr...).
Object.assign(englishLabels,{
 'ویژن':'Vision','کتاب‌ها':'Books','نامه‌ها':'Letters',
 'رؤیاهای سال':'Dreams for','کلمهٔ سال':'Word of the year','یک کلمه برای امسال بنویس':'Write one word for this year',
 'رؤیا رسید':'dreams come true','رؤیای تازه':'New dream','ویرایش رؤیا':'Edit dream','رؤیا':'Dream','چرا برایم مهم است':'Why it matters to me',
 'چسباندن روی بورد':'Pin to the board','این رؤیا از بورد برداشته شود؟':'Take this dream off the board?','رسید!':'Done!',
 'رؤیاها، جاها و آدم‌هایی که امسال می‌خواهی را اینجا بچسبان':'Pin the dreams, places and people you want this year',
 'شش گوشهٔ زندگی':'Six corners of life','خالی':'Empty','برای افزودن رؤیا در هر بخش، روی آن بزن':'Tap an area to add a dream to it',
 'سلامتی و بدن':'Health & body','کار و مسیر شغلی':'Work & career','یادگیری و زبان':'Learning & languages','خانه و خانواده':'Home & family','سفر و تجربه':'Travel & adventure','خودم و آرامش':'Me & calm',
 'کلمهٔ امسال':'This year\u2019s word','پاک کردن':'Clear',
 'کتاب‌های من':'My books','همه':'All','در حال خواندن':'Reading','می‌خواهم بخوانم':'Want to read','خوانده‌شده':'Finished','کتاب':'books',
 'کتاب تازه':'New book','ویرایش کتاب':'Edit book','نام کتاب':'Title','نویسنده':'Author','وضعیت':'Status','تعداد صفحه':'Pages','صفحهٔ فعلی':'Current page',
 'امتیاز':'Rating','بدون امتیاز':'No rating','یادداشت کتاب':'Book notes','گذاشتن در قفسه':'Put on the shelf','این کتاب از قفسه برداشته شود؟':'Remove this book from the shelf?',
 'اولین کتاب را به قفسه اضافه کن':'Add your first book to the shelf','سال کتاب‌خوانی':'Reading year','کتاب تمام شد':'books finished',
 'صفحهٔ':'Page','ثبت صفحه':'Log page','تا کجا خواندی؟':'Where are you now?','هر کتاب تمام‌شده یک گل است':'Every finished book is a flower',
 'کتابی در دست خواندن نیست':'Nothing on the nightstand','خوانده‌شده‌های امسال':'Finished this year',
 'نامهٔ یکشنبه':'The Sunday letter','نامهٔ این یکشنبه':'This Sunday\u2019s letter','نوشتن نامه':'Write the letter','نامه به خودم':'A letter to myself',
 'باز شود':'Open on','بستن پاکت':'Seal the envelope','یک هفته بعد':'In a week','یک ماه بعد':'In a month','سه ماه بعد':'In three months','شش ماه بعد':'In six months','یک سال بعد':'In a year',
 'نامهٔ این هفته مهر و موم شد':'This week\u2019s letter is sealed','باز می‌شود در':'Opens on','یک نامه، هر یکشنبه':'One letter, every Sunday',
 'صندوق نامه‌ها':'Letter box','خوانده شد':'Read','آمادهٔ باز شدن':'Ready to open','مهر و موم تا':'Sealed until',
 'هنوز نامه‌ای نوشته نشده است':'No letters yet','نامه در امسال':'letters this year','نامهٔ':'Letter of',
 'هنوز وقتش نرسیده':'It is not time yet','الان باز شود؟':'Open it now?','باز کردن':'Open','حذف نامه':'Delete letter','این نامه برای همیشه حذف شود؟':'Delete this letter for good?',
 'این هفته از چه چیزی ممنونی؟':'What are you grateful for this week?','به خودِ چند ماه بعد چه می‌گویی؟':'What would you tell yourself a few months from now?',
 'چه چیزی را می‌خواهی رها کنی؟':'What would you like to let go of?','کوچک‌ترین شادی این هفته چه بود؟':'What was this week\u2019s smallest joy?',
 'برای یکشنبه‌های آینده هم می‌توانی از حالا بنویسی':'You can also write ahead for a coming Sunday',
 'هر یکشنبه چند خط برای خودِ آینده‌ات بنویس، پاکت را ببند و بگذار در روز مشخص باز شود':'Each Sunday, write a few lines to your future self, seal it and let it open on the day you choose'
})
Object.assign(captions,{'Vision board':'تابلوی رؤیا','Reading list':'فهرست کتاب','One letter, every Sunday':'یک نامه، هر یکشنبه','My letters':'نامه‌های من'})

const hashOf=s=>{let h=2166136261;for(const c of String(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return h>>>0}
const arrows=()=>document.documentElement.dir==='ltr'?['⟵','⟶']:['⟶','⟵']
const longDay=s=>fmt(s,{day:'numeric',month:'long',year:'numeric'})
const q=s=>"'"+String(s).replace(/[^a-z0-9-]/gi,'')+"'"

// ---------- vision board ----------
let visionYear=null
const visionAreas=['سلامتی و بدن','کار و مسیر شغلی','یادگیری و زبان','خانه و خانواده','سفر و تجربه','خودم و آرامش']
const areaColor=i=>['#c9677f','#6f8a62','#8f86cf','#c79a3c','#4f8fb3','#9c5b7e'][i]
function visionPage(){
 const year=visionYear||=selected.slice(0,4)
 const dreams=Object.entries(db.vision||{}).filter(([,v])=>v.year===year).sort(([,a],[,b])=>a.area-b.area||String(a.at).localeCompare(String(b.at)))
 const word=db.visionWords?.[year],done=dreams.filter(([,v])=>v.done).length,[back,next]=arrows()
 R.innerHTML=hero(tr('رؤیاهای سال')+' '+fa(year),'Vision board',0)+
  '<div class=pager>'+btn(back,'visionYear=String('+(+year-1)+');render()')+'<span>'+fa(year)+'</span>'+btn(next,'visionYear=String('+(+year+1)+');render()')+'</div>'+
  '<button class=year-word onclick="visionWord()"><small>'+tr('کلمهٔ سال')+'</small><b dir=auto>'+(word?esc(word):tr('یک کلمه برای امسال بنویس'))+'</b></button>'+
  '<div class=row><small>'+fa(done)+' '+tr('از')+' '+fa(dreams.length)+' '+tr('رؤیا رسید')+'</small>'+btn('＋ '+tr('رؤیای تازه'),'dreamEditor()','primary')+'</div>'+
  '<div class=vision-board>'+dreams.map(([id,v])=>dreamCard(id,v)).join('')+'</div>'+
  (dreams.length?'':'<p class=entry>'+tr('رؤیاها، جاها و آدم‌هایی که امسال می‌خواهی را اینجا بچسبان')+'.</p>')
 L.innerHTML='<h2>'+tr('شش گوشهٔ زندگی')+'</h2><div class=focus>'+mandala(dreams.map(([id,v])=>({id,done:!!v.done,cat:v.area})))+'<h3>'+fa(done)+' '+tr('از')+' '+fa(dreams.length)+' '+tr('رؤیا رسید')+'</h3></div>'+
  '<div class=areas>'+visionAreas.map((a,i)=>{
   const list=dreams.filter(([,v])=>v.area===i)
   return '<button class=area style="--c:'+areaColor(i)+'" onclick="dreamEditor(null,'+i+')"><b>'+tr(a)+'</b><small>'+(list.length?fa(list.filter(([,v])=>v.done).length)+' / '+fa(list.length):tr('خالی'))+'</small></button>'
  }).join('')+'</div><small>'+tr('برای افزودن رؤیا در هر بخش، روی آن بزن')+'.</small>'
}
function dreamCard(id,v){
 const h=hashOf(id)
 return '<div class="dream'+(v.done?' done':'')+'" style="--c:'+areaColor(v.area)+';--tilt:'+((h%7)-3)*.8+'deg"><button class=label onclick="dreamEditor('+q(id)+')"><small>'+tr(visionAreas[v.area])+'</small><b dir=auto>'+esc(v.title)+'</b>'+(v.note?'<p dir=auto>'+esc(v.note)+'</p>':'')+'</button>'+
  '<button class=tick role=checkbox aria-checked="'+!!v.done+'" aria-label="'+esc(v.title)+'" onclick="action(\'vision\',[\''+(v.done?'undo':'done')+'\','+q(id)+',\'\',\'\',\'\',\'\'])">'+mark(v.done)+'</button>'+
  (v.done?'<i class=stamp aria-hidden=true>'+tr('رسید!')+'</i>':'')+'</div>'
}
function dreamEditor(id,area=0){
 const v=id?db.vision[id]:null
 modal.innerHTML='<form><h2>'+(v?tr('ویرایش رؤیا'):tr('رؤیای تازه'))+'</h2><small>'+fa(v?.year||visionYear)+'</small><label>'+tr('رؤیا')+'<input id=dreamTitle dir=auto required maxlength=80></label><label>'+tr('بخش')+'<select id=dreamArea>'+visionAreas.map((a,i)=>'<option value='+i+'>'+tr(a)+'</option>').join('')+'</select></label><label>'+tr('چرا برایم مهم است')+'<textarea id=dreamNote rows=3 dir=auto maxlength=400></textarea></label><button class=primary>'+(v?tr('ذخیرهٔ تغییرات'):tr('چسباندن روی بورد'))+'</button> '+(v?'<button type=button class=danger onclick="removeDream('+q(id)+')">'+tr('حذف')+'</button> ':'')+'<button type=button onclick="dismissJournal()">'+tr('لغو')+'</button></form>'
 $('dreamTitle').value=v?.title||'';$('dreamArea').value=String(v?.area??area);$('dreamNote').value=v?.note||''
 modal.firstChild.onsubmit=e=>{e.preventDefault();const t=$('dreamTitle').value.trim();if(t)submitEntry('vision',[v?'edit':'add',id||'',t,$('dreamArea').value,$('dreamNote').value.trim(),v?.year||visionYear])}
 openJournal()
}
async function removeDream(id){
 modal.close()
 if(await ask(tr('این رؤیا از بورد برداشته شود؟'),tr('حذف'),true))action('vision',['remove',id,'','','',''])
}
function visionWord(){
 const year=visionYear
 modal.innerHTML='<form><h2>'+tr('کلمهٔ امسال')+'</h2><small>'+fa(year)+'</small><label>'+tr('کلمهٔ سال')+'<input id=yearWord dir=auto maxlength=40></label><button class=primary>'+tr('ثبت')+'</button> <button type=button onclick="dismissJournal()">'+tr('لغو')+'</button></form>'
 $('yearWord').value=db.visionWords?.[year]||''
 modal.firstChild.onsubmit=e=>{e.preventDefault();submitEntry('vision',['word',year,$('yearWord').value.trim(),'','',''])}
 openJournal()
}

// ---------- reading shelf ----------
const shelfColors=['#b5536f','#8aa27a','#d9a0ae','#6e1f3c','#c8a97e','#8f86cf','#c79a3c','#4f8fb3','#5f7a55']
const bookStatus={reading:'در حال خواندن',want:'می‌خواهم بخوانم',done:'خوانده‌شده'}
const stars=r=>r?'<span class=stars aria-label="'+r+'/5">'+'★'.repeat(r)+'<i>'+'★'.repeat(5-r)+'</i></span>':''
function booksPage(){
 const shelf=Object.entries(db.books||{}),year=selected.slice(0,4)
 const filter=['all','reading','want','done'][section]||'all',order={reading:0,want:1,done:2}
 const shown=shelf.filter(([,b])=>filter==='all'||b.status===filter).sort(([,a],[,b])=>order[a.status]-order[b.status]||String(b.finished||b.at).localeCompare(String(a.finished||a.at)))
 const tabs=['همه','در حال خواندن','می‌خواهم بخوانم','خوانده‌شده'].map((n,i)=>'<button aria-pressed="'+(section===i)+'" onclick="section='+i+';render()">'+tr(n)+'</button>').join('')
 R.innerHTML=hero(tr('کتاب‌های من'),'Reading list',0)+'<div class=period>'+tabs+'</div>'+
  '<div class=row><small>'+fa(shown.length)+' '+tr('کتاب')+'</small>'+btn('＋ '+tr('کتاب تازه'),'bookEditor()','primary')+'</div>'+
  (shown.length?'<div class=shelf>'+shown.map(([id,b])=>spine(id,b)).join('')+'</div>':'<p class=entry>'+tr('اولین کتاب را به قفسه اضافه کن')+'.</p>')
 const reading=shelf.filter(([,b])=>b.status==='reading')
 const finished=shelf.filter(([,b])=>b.status==='done'&&String(b.finished).startsWith(year))
 const counted=shelf.filter(([,b])=>b.status!=='done'||String(b.finished).startsWith(year)).sort(([,a],[,b])=>String(a.at).localeCompare(String(b.at)))
 L.innerHTML='<h2>'+tr('سال کتاب‌خوانی')+' '+fa(year)+'</h2><div class=focus>'+mandala(counted.map(([id,b])=>({id,done:b.status==='done',cat:hashOf(id)%4})))+'<h3>'+fa(finished.length)+' '+tr('کتاب تمام شد')+'</h3><small>'+tr('هر کتاب تمام‌شده یک گل است')+'.</small></div>'+rule+
  '<h3>'+tr('در حال خواندن')+'</h3>'+(reading.map(([id,b])=>readingCard(id,b)).join('')||'<small>'+tr('کتابی در دست خواندن نیست')+'.</small>')+
  (finished.length?'<details><summary>'+tr('خوانده‌شده‌های امسال')+' ('+fa(finished.length)+')</summary>'+finished.map(([,b])=>'<div class=entry><bdi>'+esc(b.title)+'</bdi> '+stars(b.rating)+'<br><small>'+longDay(b.finished)+'</small></div>').join('')+'</details>':'')
}
function spine(id,b){
 const h=hashOf(id)
 return '<button class="spine '+b.status+'" style="--c:'+shelfColors[h%shelfColors.length]+';--h:'+(100+Math.round(Math.min(b.pages||260,900)/900*64))+'px;--w:'+(30+h%13)+'px;--tilt:'+(b.status==='want'?((h%5)-2)*1.6:0)+'deg" onclick="bookEditor('+q(id)+')" title="'+esc(b.title)+(b.author?' · '+esc(b.author):'')+'"><span dir=auto>'+esc(b.title)+'</span>'+(b.status==='reading'?'<i class=ribbon></i>':'')+(b.status==='done'&&b.rating?'<i class=gold>'+'★'.repeat(Math.min(b.rating,3))+'</i>':'')+'</button>'
}
function readingCard(id,b){
 const pct=b.pages?Math.round(100*b.read/b.pages):0
 return '<div class=reading-card style="--c:'+shelfColors[hashOf(id)%shelfColors.length]+'"><b dir=auto>'+esc(b.title)+'</b>'+(b.author?'<small dir=auto>'+esc(b.author)+'</small>':'')+
  (b.pages?'<span class=track><i style="width:'+pct+'%"></i></span>':'')+'<div class=row><small>'+tr('صفحهٔ')+' '+fa(b.read||0)+(b.pages?' / '+fa(b.pages)+' · '+fa(pct)+tr('٪'):'')+'</small>'+btn('＋ '+tr('ثبت صفحه'),'bookProgress('+q(id)+')')+'</div></div>'
}
function bookEditor(id){
 const b=id?db.books[id]:null
 const field=(label,html)=>'<label>'+tr(label)+html+'</label>'
 modal.innerHTML='<form><h2>'+(b?tr('ویرایش کتاب'):tr('کتاب تازه'))+'</h2>'+field('نام کتاب','<input id=bookTitle dir=auto required maxlength=100>')+field('نویسنده','<input id=bookAuthor dir=auto maxlength=60>')+
  field('وضعیت','<select id=bookStatus>'+Object.entries(bookStatus).map(([k,v])=>'<option value='+k+'>'+tr(v)+'</option>').join('')+'</select>')+
  '<div class=options>'+field('تعداد صفحه','<input id=bookPages type=number min=0 max=99999 inputmode=numeric dir=ltr>')+field('صفحهٔ فعلی','<input id=bookRead type=number min=0 max=99999 inputmode=numeric dir=ltr>')+'</div>'+
  field('امتیاز','<select id=bookRating><option value=0>'+tr('بدون امتیاز')+'</option>'+[1,2,3,4,5].map(n=>'<option value='+n+'>'+'★'.repeat(n)+'</option>').join('')+'</select>')+
  field('یادداشت کتاب','<textarea id=bookNote rows=3 dir=auto maxlength=600></textarea>')+
  '<button class=primary>'+(b?tr('ذخیرهٔ تغییرات'):tr('گذاشتن در قفسه'))+'</button> '+(b?'<button type=button class=danger onclick="removeBook('+q(id)+')">'+tr('حذف')+'</button> ':'')+'<button type=button onclick="dismissJournal()">'+tr('لغو')+'</button></form>'
 $('bookTitle').value=b?.title||'';$('bookAuthor').value=b?.author||'';$('bookStatus').value=b?.status||(section===2?'want':section===3?'done':'reading')
 $('bookPages').value=b?.pages||'';$('bookRead').value=b?.read||'';$('bookRating').value=String(b?.rating||0);$('bookNote').value=b?.note||''
 modal.firstChild.onsubmit=e=>{
  e.preventDefault()
  const t=$('bookTitle').value.trim(),num=el=>String(Math.max(0,Math.min(99999,parseInt(latin(el.value),10)||0)))
  if(t)submitEntry('book',[b?'edit':'add',id||'',t,$('bookAuthor').value.trim(),$('bookStatus').value,num($('bookPages')),num($('bookRead')),$('bookRating').value,$('bookNote').value.trim()])
 }
 openJournal()
}
function bookProgress(id){
 const b=db.books[id]
 modal.innerHTML='<form><h2>'+tr('تا کجا خواندی؟')+'</h2><small dir=auto>'+esc(b.title)+'</small><label>'+tr('صفحهٔ فعلی')+'<input id=pageNow type=number min=0 max=99999 inputmode=numeric dir=ltr required></label><button class=primary>'+tr('ثبت صفحه')+'</button> <button type=button onclick="dismissJournal()">'+tr('لغو')+'</button></form>'
 $('pageNow').value=b.read||''
 modal.firstChild.onsubmit=e=>{e.preventDefault();const v=parseInt(latin($('pageNow').value),10);if(v>=0)submitEntry('book',['progress',id,String(Math.min(v,99999)),'','','','','',''])}
 openJournal();$('pageNow').select()
}
async function removeBook(id){
 modal.close()
 if(await ask(tr('این کتاب از قفسه برداشته شود؟'),tr('حذف'),true))action('book',['remove',id,'','','','','','',''])
}

// ---------- the Sunday letter ----------
let sealing=null
const letterPrompts=['این هفته از چه چیزی ممنونی؟','کوچک‌ترین شادی این هفته چه بود؟','چه چیزی را می‌خواهی رها کنی؟','به خودِ چند ماه بعد چه می‌گویی؟']
const envelopeHTML=(state,extra='')=>'<div class="envelope '+state+'" aria-hidden=true><i class=env-back></i><i class=env-paper>'+extra+'</i><i class=env-front></i><i class=env-flap></i><i class=wax></i></div>'
function lettersPage(){
 const sunday=week.find(s=>idx(s)===6),box=Object.entries(db.letters||{})
 const mine=box.find(([,l])=>l.date===sunday),now=today(),year=selected.slice(0,4)
 const anim=sealing===sunday&&mine;if(anim)sealing=null
 R.innerHTML=hero(tr('نامهٔ یکشنبه'),'One letter, every Sunday',0)+pager()+rule+
  '<div class="letter-desk'+(anim?' sealing':'')+'">'+(mine?envelopeHTML('sealed')+'<h3>'+tr('نامهٔ این هفته مهر و موم شد')+'</h3><small>'+tr('باز می‌شود در')+' '+longDay(mine[1].openOn)+'</small>'+btn(tr('باز کردن'),'openLetter('+q(mine[0])+')'):
   envelopeHTML('open','<b></b><b></b><b></b>')+'<h3>'+tr('نامهٔ این یکشنبه')+' · '+longDay(sunday)+'</h3>'+btn('✎ '+tr('نوشتن نامه'),"letterEditor('"+sunday+"')",'primary')+(sunday>now?'<small>'+tr('برای یکشنبه‌های آینده هم می‌توانی از حالا بنویسی')+'.</small>':''))+
  '</div><p class=entry>'+tr('هر یکشنبه چند خط برای خودِ آینده‌ات بنویس، پاکت را ببند و بگذار در روز مشخص باز شود')+'.</p>'
 const list=box.sort(([,a],[,b])=>b.date.localeCompare(a.date))
 L.innerHTML='<h2>'+tr('صندوق نامه‌ها')+'</h2><small>'+fa(list.filter(([,l])=>l.date.startsWith(year)).length)+' '+tr('نامه در امسال')+'</small>'+
  (list.length?'<div class=mailbox>'+list.map(([id,l])=>{
   const ready=l.openOn<=now,state=l.opened?'opened':ready?'ready':'sealed'
   return '<button class="mail '+state+'" onclick="openLetter('+q(id)+')">'+envelopeHTML(l.opened?'open':'sealed')+'<span><b>'+longDay(l.date)+'</b><small>'+(l.opened?tr('خوانده شد'):ready?tr('آمادهٔ باز شدن'):tr('مهر و موم تا')+' '+longDay(l.openOn))+'</small></span></button>'
  }).join('')+'</div>':'<div class=focus>'+art(ornament(3),150)+'<small>'+tr('هنوز نامه‌ای نوشته نشده است')+'.</small></div>')
}
function letterEditor(day){
 const options=[[7,'یک هفته بعد'],[28,'یک ماه بعد'],[91,'سه ماه بعد'],[182,'شش ماه بعد'],[364,'یک سال بعد']]
 modal.innerHTML='<form class=letter-form><h2>'+tr('نامهٔ یکشنبه')+'</h2><small>'+longDay(day)+'</small><div class=prompts>'+letterPrompts.map(p=>'<button type=button class=paper onclick="letterPrompt(this)">'+tr(p)+'</button>').join('')+'</div>'+
  '<label>'+tr('نامه به خودم')+'<textarea id=letterBody rows=9 dir=auto required maxlength=4000></textarea></label><label>'+tr('باز شود')+'<select id=letterOpen>'+options.map(([d,l])=>'<option value="'+shift(day,d)+'"'+(d===28?' selected':'')+'>'+tr(l)+' · '+longDay(shift(day,d))+'</option>').join('')+'</select></label>'+
  '<button class=primary>'+tr('بستن پاکت')+'</button> <button type=button onclick="dismissJournal()">'+tr('لغو')+'</button></form>'
 modal.firstChild.onsubmit=e=>{e.preventDefault();const body=$('letterBody').value.trim();if(!body)return;sealing=day;submitEntry('letter',['add','',day,body,$('letterOpen').value])}
 openJournal()
}
function letterPrompt(b){
 const t=$('letterBody'),line=b.textContent
 t.value=(t.value.trim()?t.value.replace(/\s*$/,'\n\n'):'')+line+'\n'
 t.focus();t.setSelectionRange(t.value.length,t.value.length);t.dispatchEvent(new Event('input'))
}
async function openLetter(id){
 const l=db.letters?.[id]
 if(!l)return
 if(!l.opened&&l.openOn>today()&&!await ask(tr('هنوز وقتش نرسیده')+' · '+longDay(l.openOn)+'. '+tr('الان باز شود؟'),tr('باز کردن')))return
 modal.innerHTML='<h2>'+tr('نامهٔ')+' '+longDay(l.date)+'</h2><div class=letter-reveal>'+envelopeHTML('open')+'<div class=letter-sheet dir=auto>'+esc(l.body).replace(/\n/g,'<br>')+'</div></div><div class=j-actions><button class=primary onclick="modal.close()">'+tr('بستن')+'</button><button class=danger onclick="removeLetter('+q(id)+')">'+tr('حذف نامه')+'</button></div>'
 openJournal()
 if(!l.opened)action('letter',['open',id,'','',''])
}
async function removeLetter(id){
 modal.close()
 if(await ask(tr('این نامه برای همیشه حذف شود؟'),tr('حذف'),true))action('letter',['remove',id,'','',''])
}
