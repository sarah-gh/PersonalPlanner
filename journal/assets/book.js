const pages=['هفته','روز','ماه','عادت‌ها','زبان','مسیر شغلی','یادداشت','مرور هفته','آراستن','تنظیمات','کارهای مشترک','لیست کارها','گزارش‌ها','ویژن','کتاب‌ها','نامه‌ها']
const en=['Weekly Planner','Daily Diary','Month','Habits','Languages','Career','Notes','Reflection','Studio','Settings','Shared','Task list','Reports','Vision','Books','Letters']
// Page numbers stay fixed (data, tests and links use them); this is the order of the tabs,
// front to back like a real notebook: planning, growth, writing, shared lists, then the
// studio and settings at the very end.
const pageOrder=[0,1,2,3,13,14,4,5,6,15,7,12,10,11,8,9]
const rank=p=>pageOrder.indexOf(p)
const jp=['週間','日記','月間','習慣','語学','仕事','メモ','振り返り','飾り','設定','共有','タスク','レポート','ビジョン','読書','手紙']
const palettes=[
 ['ماندالای بوهمی','FFFDFA F5D7D6 CC8498 73A99B 51465D','9986B4'],
 ['رؤیای اسطوخودوس','FBF8FD E9DFF3 C4AEDC D9B6C5 59466E','C4AEDC'],
 ['دفتر گیاهان','FCFAF5 E5EBDD A5B69B D8B5A7 495548','A5B69B'],
 ['آبرنگ ژاپنی','FFF8FA FADDE7 DE8DAC EEB7AF 643C51','ECA6BA'],
 ['تذهیب ایرانی','FCF9F1 DCECE8 91BDB7 C8AD76 385D60','91BDB7'],
 ['شب ستاره‌ها','202337 30354D 77739C C9AD79 F1E7D7','30354D'],
 ['کلاژ گل‌ها','F3ECE3 F0D7DC B5536F 8AA27A 3B2730','6E1F3C']]
// Header, progress, satellite, journal, monthly, divider, wire, pigment
const editions=[
 ['vase','wildflowers','butterfly','notebook','magnolia','✧ ✦ ✧','bc9479','709992 c98276 b28c53 899269'],
 ['wisteria','hydrangea','lilac','diary','luna','✧ ☾ ✧','c68e90','aa89cd d795ba d5b275 8972ba'],
 ['peony','fern','butterfly','vase','eucalyptus','❧','c1a270','759b7c d99096 cbaa6b 99b099'],
 ['sakura','magnolia','butterfly','tea','fuji','❀','c79065','cf8397 e7ac8a 8caf98 d5a4c4'],
 ['bird','tazhib','butterfly','ruby','tazhib','◇ ✥ ◇','c8ad76','529e9c c8ad76 94ad83 cf8f93'],
 ['stars','galaxy','moth','moon','moth','⋆ ✦ ⋆','c9ad79','a295dc c9ad79 a6c0e2 e3b0d7'],
 ['c:peony','c:polaroid','c:butterfly','c:envelope','c:hydrangea','✂ ❀ ✂','b5536f','c9677f 8f86cf c79a3c 6f8a62']
]
const pigments=i=>editions[i][7].split(' ').map(c=>'#'+c)
let colors=pigments(0)
function ornament(slot,i=theme){
 const seasonal=i===3 && slot===0 && ({summer:'hydrangea',autumn:'maple',winter:'fuji'})[pref.season]
 if(i===1 && slot===0 && page===1)return 'vial'
 return seasonal||editions[i][slot]
}
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const art=(n,w=90,cls='')=>typeof n==='string'&&n.startsWith('c:')?Collage.art(n.slice(2),w,cls):'<i aria-hidden=true class="art art'+n+' '+cls+'" style="--w:'+w+'px;'+(typeof n==='string'?'background-image:url(/assets/'+n+'.png)':'')+'"></i>'
// Each spread uses a matching pen flourish, sprig and pair of watercolours.
const flourishes=[
 ['M2 23 Q23 19 30 9 Q34 3 36 12 Q47 7 40 16 Q32 24 20 17','magnolia','notebook'],
 ['M3 23Q12 19 22 21C1 5 22 -2 25 12C34 -7 48 6 23 21Q33 24 44 19','lavender','vial'],
 ['M1 23Q26 24 41 4Q26 1 20 17Q25 22 39 9M22 19Q7 18 10 6Q20 8 22 19','daisies','vase'],
 ['M1 23Q7 16 12 21Q19 24 27 20C9 12 17 -4 26 10C34 -7 48 5 27 20Q34 23 45 22','peony','tea'],
 ['M2 22Q12 23 21 16Q6 18 13 8Q20 7 23 15Q17 8 25 2Q32 9 26 15Q37 1 39 13Q39 19 27 17Q36 22 45 21','ruby','vase'],
 ['M3 22Q14 23 22 15Q15 5 26 2Q21 14 34 14Q29 21 22 15M37 1L38 6L43 7L38 8L37 13L36 8L31 7L36 6Z','moon','diary'],
 ['M2 20Q10 26 16 16Q20 8 28 14Q34 20 44 6','c:anemone','c:envelope']
]
function penMark(){
 return '<svg aria-hidden="true" class="pen-mark" viewBox="0 0 48 28"><path d="'+flourishes[theme][0]+'"/></svg>'
}
function sprig(){
 const leaves=range(4,i=>'<g transform="translate('+(69+i*10)+' '+(10-i*.6)+')"><path d="M0 0Q-9 0 -9 -7Q-4 -7 0 0Z"/><path d="M2 0Q-1 7 -7 6Q-6 1 2 0Z"/></g>')
 return '<svg class="sprig" aria-hidden="true" viewBox="0 0 120 20"><path fill="none" d="M2 10Q62 13 111 7"/>'+leaves+'<path d="M102 8Q111 1 117 6Q113 10 102 8Z"/></svg>'
}
function decorateSpread(){
 if(theme===6)for(const h of [R,L].flatMap(s=>[...s.querySelectorAll('h1')])){const text=h.textContent.trim();h.setAttribute('aria-label',text);h.innerHTML=Collage.ransom(text,text)}
 if(pref.mode==='minimal')return
 for(const sheet of [R,L]){
  const title=sheet.querySelector('h1, :scope > h2:first-child')
  if(title&&theme!==6)title.insertAdjacentHTML('beforeend',penMark())
 }
 const branch=R.querySelector('.hero .artsakura')
 if(branch)branch.insertAdjacentHTML('afterend','<svg class="petal-drift" aria-hidden="true" viewBox="0 0 160 92">'+
  [[10,61,28],[30,78,-38],[120,24,70],[138,47,99],[108,69,12]].map(([x,y,a])=>'<path transform="translate('+x+' '+y+') rotate('+a+')" d="M0 0C-8 -5 -5 -13 -1 -10L0 -8Q5 -15 5 -8Q5 -3 0 0Z"/>').join('')+'</svg>')
 if(page===0){
  L.querySelector('.script').insertAdjacentHTML('beforeend',sprig())
  L.querySelector('.note h3').insertAdjacentHTML('afterbegin',art(['daisies','lavender','eucalyptus','sakura','magnolia','lilac','c:tulip'][theme],28,'goal-bud'))
  const [,flower,object]=flourishes[theme]
  R.insertAdjacentHTML('beforeend','<div class="page-garden" aria-hidden="true">'+art(flower,112,'bloom-edge')+art(object,79,'desk-edge')+'</div>')
 }
}
const rule='<div class=rule aria-hidden=true></div>'
const btn=(s,code,cls='')=>'<button class="'+cls+'" onclick="'+code+'">'+s+'</button>'
const setting=(k,v)=>action('style',[k,String(v)])
const numberLang=()=>pref.digits==='latin'||(!['fa','latin'].includes(pref.digits)&&isEnglish())?'en':'fa'
const fa=n=>Number(n).toLocaleString(numberLang(),{useGrouping:false})
const digits=s=>s.replace(/\d/g,x=>fa(x))
const locale=()=>({en:'en',ja:'ja'}[pref.language]||'fa')+'-u-ca-'+(pref.calendar==='persian'?'persian':'gregory')+'-nu-'+(numberLang()==='fa'?'arabext':'latn')
const fmt=(s,opts)=>new Date(s).toLocaleDateString(locale(),{timeZone:'UTC',...(opts||(pref.format==='numeric'?{month:'2-digit',day:'2-digit'}:{month:'long',day:'numeric'}))})
const shortDay=s=>isEnglish()?fmt(s,{weekday:'short'}):dayName(s)
const dayName=s=>fmt(s,{weekday:'long'})
const monthKey=s=>fmt(s,{month:'long',year:'numeric'})
const first=s=>shift(s,-((idx(s)-Number(pref.first||0)+7)%7))
const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
let page=0,start,week,theme=0,monthStart,monthEnd,section=0,accent=0
const R=$('right'),L=$('left')
const collageHeroes={0:'peony',1:'polaroid',2:'hydrangea',3:'ranunculus',4:'tulip',5:'butterfly',6:'daisy',7:'anemone',9:'peony',10:'bouquet',11:'daisy',12:'polaroid'}
const hero=(s,sub,n=page===2?4:0)=>'<div class=hero>'+art(theme===6&&collageHeroes[page]?'c:'+collageHeroes[page]:ornament(n===7?3:n===8?0:n>4?0:n))+'<span class=script>'+caption(sub)+'</span><h1>'+s+'</h1></div>'
function tick(){
 $('clock').textContent=new Date().toLocaleTimeString(locale(),{timeZone:pref.zone==='local'?undefined:'Asia/Tokyo',hour:'2-digit',minute:'2-digit',hour12:pref.clock==='12'})+(pref.zone==='local'?'':' · JST')
}
function paper(){
 pref=db.style||{}
 theme=palettes[+pref.palette]?+pref.palette:db.theme==='jade'?2:db.theme==='dusk'?5:0
 const style=document.documentElement.style
 const set=(key,val)=>style.setProperty('--'+key,val)
 palettes[theme][1].split(' ').forEach((v,i)=>set(['paper','sand','rose','green','ink'][i],'#'+v))
 set('cover','#'+(palettes[Number(pref.cover??theme)]||palettes[theme])[2])
 const textures=['radial-gradient(var(--line) .75px, transparent .9px) 0 0/19px 19px','repeating-linear-gradient(transparent 0 30px,var(--line) 30px 31px)','linear-gradient(var(--line) 1px, transparent 1px) 0 0/23px 23px,linear-gradient(90deg,var(--line) 1px,transparent 1px) 0 0/23px 23px','none']
 colors=pigments(theme)
 set('wire','#'+editions[theme][6])
 set('flourish','"'+editions[theme][5]+'"')
 set('texture',textures[Number(pref.paper)]||textures[3])
 set('tape','repeating-linear-gradient('+(theme*22+35)+'deg,var(--green) 0 5px,var(--sand) 5px '+(theme+8)+'px)')
 const fonts=['ganj','arefruqaa','vazirmatn','notonastaliqurdu','caveat','patrickhand','kleeone','yomogi','digipaeez','diginegare','digiravi']
 for(const [k,p,i] of [['body','font',10],['head','heading',9],['script','script',4],['latin','latin',5],['jp','japanese',6],['orn','ornament',4]])set(k,fonts[+pref[p]]||fonts[i])
 set('f',(+pref.size||18)+'px');set('lh',+pref.leading||1.65)
 set('scale',(+pref.scale||322)+'px');set('alpha',Number(pref.opacity??100)/100)
 set('speed',({off:0,subtle:.19,enhanced:.62}[pref.motion]??.37)+'s')
 set('decor',pref.mode==='minimal'?0:pref.mode==='full'?1:.9)
 set('intensity',pref.mode==='minimal'?0:.21)
 document.body.dataset.density=pref.mode||'balanced';document.body.dataset.palette=theme;document.body.classList.toggle('off',pref.motion==='off');document.body.dataset.motion=pref.motion||'normal'
 document.body.style.backgroundColor=theme===6?'#1e1417':theme===5?'#181b2c':'color-mix(in srgb,var(--sand) 68%,#f5f7ff)'
 document.documentElement.lang=isEnglish()?'en':'fa'
 cats=categoryKeys.map(tr)
 scales=makeScales()
 $('quit').textContent=tr('خروج')
 $('mobile').textContent=tr('اتصال گوشی')
 $('statusText').textContent='● '+(db.pc?tr('محلی'):tr('متصل'))
 $('tabs').lang=pref.language||'fa'
 document.documentElement.dir=['rtl','ltr'].includes(pref.direction)?pref.direction:isEnglish()?'ltr':'rtl'
 $('brand').textContent=pref.title||tr('دفتر من')
 $('mobile').hidden=$('quit').hidden=!db.pc
 tick()
}
// Source coordinates in the original 1536 × 1024 watercolor sheet, in palette order.
const mandalaCenters=[[768,218],[274,216],[769,708],[1263,219],[1262,708],[274,707]]
function mandala(list,kind=editions[+pref.pattern]?+pref.pattern:theme,paints=colors,preview=false){
 if(kind===6)return collageProgress(list,paints,preview)
 const [cx,cy]=mandalaCenters[kind],pct=fa(ratio(list))+tr('٪')
 const night=(preview?kind:theme)===5
 const art='<svg x="-212" y="-198" width="424" height="396" overflow="hidden" viewBox="'+(cx-212)+' '+(cy-198)+' 424 396"><image href="/assets/mandalas.png" width="1536" height="1024" style="clip-path:ellipse(212px 198px at '+cx+'px '+cy+'px)"/></svg>'
 const frame=preview?'214':'237'
 let svg='<svg class="mandala" data-pattern="'+kind+'" role="img" aria-label="'+tr(palettes[kind][0])+' · '+pct+'" viewBox="-'+frame+' -'+frame+' '+frame*2+' '+frame*2+'">'
 svg+='<g style="'+(night?'':'mix-blend-mode:multiply;filter:brightness(1.026)')+'">'+art+'</g>'
 if(preview)return svg+'</svg>'
 // Keep each task individually visible without painting over the illustration.
 const n=list.length
 const marks=range(n,i=>{
  const t=list[i],color=paints[t.cat]||paints[i%4],w=Math.min(16,580/n)
  return '<g transform="rotate('+(194+(i+.5)*332/n)+') translate(0 -225)"><path class="'+(t.done?'paint':'')+'" d="M-'+w+' 0 Q0 -12 '+w+' 0 Q0 12 -'+w+' 0Z" fill="'+(t.done?color:'var(--paper)')+'" stroke="'+(t.done?color:'var(--ink)')+'" stroke-width="1.35" opacity="'+(t.done?1:.48)+'"/></g>'
 })
 return svg+'<g transform="scale(1 .94)"><circle r="225" fill="none" stroke="var(--ink)" stroke-opacity=".32" stroke-dasharray="2 5"/>'+marks+'</g>'+
  '<g transform="translate(0 212)"><rect x="-42" y="-21" width="84" height="42" rx="21" fill="var(--paper)" stroke="var(--rose)" stroke-width="2"/><text text-anchor="middle" y="9" font-size="25" font-family="vazirmatn" fill="var(--ink)">'+pct+'</text></g></svg>'
}
// Collage edition: every item is a bud in its own fixed place; finishing it opens that bud.
// Bouquets keep a key per spread so the next render can animate from the previous one.
let bouquetCount=0
function collageProgress(list,paints,preview){
 const pct=fa(ratio(list))+tr('٪')
 const varied=new Set(list.map(t=>t.cat)).size>1
 const items=list.map((t,i)=>{const id=t.id||'n'+i;return {k:id,kind:varied?t.cat:i%6,seed:id,open:!!t.done}})
 return Collage.bouquet(items,{key:preview?'':page+':'+start+':'+(bouquetCount++),tag:preview?'':pct,crop:true,cls:'mandala'+(preview?' preview':''),label:tr('کلاژ گل‌ها')+' · '+pct})
}// Keep the live spread synchronously available to keyboard and form handlers.
// Temporary paper faces live in a shadow tree so duplicated IDs never enter the app.
let turning,faceSheet,willTurn=false
function stopTurn(){
 turning?.remove()
 turning=null
}
function flipSpread(from,to,front,under){
 const layer=document.createElement('div')
 layer.className='leaf-layer'
 layer.inert=true
 layer.setAttribute('aria-hidden','true')
 const root=layer.attachShadow({mode:'open'})
 if(!faceSheet){
  faceSheet=new CSSStyleSheet()
  const css=Array.from(document.querySelectorAll('link[rel=stylesheet]'),l=>Array.from(l.sheet.cssRules,r=>r.cssText).join('\n')).join('\n')
  faceSheet.replaceSync(css.replace(/url\((["']?)(?![a-z]+:|\/|#)/gi,'url($1/assets/')+
   'article#left,article#right{position:absolute;top:0;bottom:0;width:50%;overflow:hidden;min-height:0;background:var(--stock),var(--paper);box-shadow:inset 0 0 1px var(--ink)}article *{animation:none!important;transition:none!important}')
 }
 root.adoptedStyleSheets=[faceSheet]
 // Carry the edition attributes into the shadow tree so edition-specific rules also style the turning faces.
 const shelf=document.createElement('div')
 shelf.style.cssText='position:absolute;inset:0'
 Object.assign(shelf.dataset,{palette:document.body.dataset.palette,density:document.body.dataset.density})
 root.append(shelf)
 const duration=({subtle:340,enhanced:900}[pref.motion]||610)
 const sign=from.offsetLeft<to.offsetLeft?1:-1
 const back=to.cloneNode(true)
 for(const face of [under,front,back]){
  const left=face===front?sign===1:sign===-1
  face.style.left=left?'0':'50%'
  face.style.transformOrigin=left?'right center':'left center'
  face.classList.remove('turn')
  
  if(face!==under){
   const light=document.createElement('div')
   light.style.cssText='position:absolute;inset:0;z-index:5;background:linear-gradient('+(left?90:270)+'deg,#fff2,transparent 13%,#23173524 50%,transparent 92%,#21123933)'
   face.append(light)
   light.animate([{opacity:0},{opacity:1},{opacity:0}],{duration,fill:'both'})
  }
  shelf.append(face)
 }
 turning=layer
 $('book').append(layer)
 const timing={duration:duration/2,fill:'both'}
 const pose=(deg,skew,shade,shadow)=>({
  transform:'rotateY('+sign*deg+'deg) skewY('+sign*skew+'deg)',
  filter:'brightness('+shade+')',boxShadow:'0 9px '+shadow+'px #211c3740'
 })
 front.animate([pose(0,0,1,0),pose(43,1.6,.97,24),pose(90,3,.78,44)],{...timing,easing:'ease-in'})
 under.animate([{filter:'brightness(1)'},{filter:'brightness(.83)'},{filter:'brightness(1)'}],{duration})
 const end=back.animate([pose(-90,-3,.78,44),pose(-38,-1.6,1.035,24),pose(0,0,1,0)],{...timing,delay:duration/2,easing:'ease-out'})
 end.onfinish=()=>{if(turning===layer)stopTurn()}
}
function go(s,p=page){
 const changed=p!==page||s!==selected
 const flip=changed&&!(page===2&&p===2)&&document.querySelector('link[rel=stylesheet]')?.sheet&&pref.motion!=='off'&&matchMedia('(min-width:821px) and (prefers-reduced-motion:no-preference)').matches
 const [from,to]=(p===page?s>selected:rank(p)>rank(page))?[L,R]:[R,L]
 const front=flip&&from.cloneNode(true),under=flip&&to.cloneNode(true)
 selected=s;page=p;willTurn=!!flip
 try{render()}finally{willTurn=false}
 $('tabs').children[rank(page)]?.scrollIntoView({block:'nearest',inline:'nearest'})
 if(flip){
  try{flipSpread(from,to,front,under)}catch(error){stopTurn();console.warn('Page turn unavailable',error)}
 }
 else if(changed&&pref.motion!=='off'&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
  L.classList.remove('turn');void L.offsetWidth;L.classList.add('turn')
 }
}
window.addEventListener('resize',stopTurn)

function tab(p){section=0;go(p===1?today():selected,p);window.scrollTo(0,0)}
const summary=list=>fa(count(list))+' '+tr('از')+' '+fa(list.length)+' '+tr('کار انجام شد')
function pager(a=start,b=shift(start,6),step=7){
 return '<div class=pager>'+btn(document.documentElement.dir==='ltr'?'⟵':'⟶',"go(shift(selected,-"+step+"))")+'<span>'+fmt(a)+(a===b?'':' '+tr('تا')+' '+fmt(b))+' · '+fmt(a,{year:'numeric'})+'</span>'+btn(document.documentElement.dir==='ltr'?'⟶':'⟵','go(shift(selected,'+step+'))')+'</div>'
}
function strip(){
 return '<div class=strip>'+week.map(s=>'<button data-day="'+s+'" class="'+(s===selected?'picked':'')+'" onclick="go(this.dataset.day)"><small>'+shortDay(s)+'</small>'+fmt(s,{day:'numeric'})+'</button>').join('')+'</div>'
}
const mark=yes=>'<svg viewBox="0 0 32 32" aria-hidden=true fill=none stroke="currentColor" stroke-linecap=round stroke-width="1.6"><path d="M5 6 Q16 4 25 5 L26 25 Q14 27 5 26 L4 7"/>'+(yes?'<path class=mark stroke="var(--green)" stroke-width="3.4" d="M7 15 Q10 16 13 22 Q20 10 30 2"/>':'')+'</svg>'
function timeText(t){
 if(!t)return tr('شناور')
 return digits(t.split('–').map(x=>pref.clock==='12'?((+x.slice(0,2)%12||12)+x.slice(2)+(+x.slice(0,2)>=12?'pm':'am')):x).join('–'))
}
function ledger(list){
 return '<div class=ledger>'+list.map(t=>'<div class="task '+(t.done?'done':'')+'" draggable="'+(!t.done&&!t.shared)+'" data-id="'+esc(t.id)+'"><button role=checkbox aria-checked="'+!!t.done+'" aria-label="'+esc(t.title)+'" class=tick>'+mark(t.done)+'</button><button class=label dir=auto>'+(t.shared?'<small class=joint>'+tr('مشترک')+'</small> ':'')+esc(t.title)+'</button><span class=tag style="--c:'+colors[t.cat]+'">'+(t.shared?tr('قرار'):cats[t.cat])+'</span><time dir=ltr>'+esc(timeText(t.time))+'</time></div>').join('')+(list.length?'':'<p class=entry>'+tr('این روز هنوز برنامه‌ای ندارد')+'.</p>')+'</div>'
}
function interactions(){
 document.querySelectorAll('.task').forEach(el=>{
 const t=all.find(x=>x.id===el.dataset.id)
 if(!t)return
 if(t.shared){
  el.querySelector('.tick').onclick=()=>todoChange(db.roomId,t.shared,t.done?'no':'yes')
  el.querySelector('.label').onclick=()=>todoChange(db.roomId,t.shared,'edit')
  return
 }
 el.querySelector('.tick').onclick=()=>save({...t,done:!t.done},db.rev)
 el.querySelector('.label').onclick=()=>edit(t)
 if(el.classList.contains('slot'))return
 el.ondragstart=e=>{e.dataTransfer.setData('application/planner',t.id);el.style.opacity=.45}
 el.ondragend=()=>el.style.opacity=1
 })
 document.querySelectorAll('[data-day]').forEach(b=>{
 b.ondragover=e=>{e.preventDefault();b.classList.add('over')}
 b.ondragleave=()=>b.classList.remove('over')
 b.ondrop=async e=>{
 e.preventDefault();b.classList.remove('over')
 const id=e.dataTransfer.getData('application/planner'),s=b.dataset.day
 if(id&&!id.startsWith(s+'_')&&await ask(tr('انتقال به')+' '+fmt(s)+' '+tr('با همان ساعت')+tr('؟')))action('move',[id,s],s)
 }
 })
}
function report(list){
 return '<div class=focus>'+mandala(list)+stickerHTML(pref['page-'+start])+(pref['page-'+start]?.n>=0?'':art(ornament(1)))+(pref['page-'+start]?.n>=0||pref.mode==='minimal'?'':'<span class="flight" aria-hidden="true">'+art(ornament(2),52)+'<svg viewBox="0 0 50 59"><path d="M19 2 C26 23 51 4 38 22 S9 39 12 26 S36 31 17 56"/></svg></span>')+'<h3>'+summary(list)+'</h3></div><div class=legend>'+[...cats,tr('مشترک')].map((c,i)=>{const a=list.filter(t=>i===4?t.shared:t.cat===i&&!t.shared);if(i===4&&!a.length)return '';return '<span style="--c:'+(colors[i]||'var(--rose)')+'">'+c+' '+fa(count(a))+'/'+fa(a.length)+'</span>'}).join('')+'</div>'
}
function notes(k,filter=()=>true){
 return db.notes[k].filter(t=>!t.rating&&filter(t)).slice().reverse().map(t=>'<div class=entry><small>'+fmt(t.date)+' · '+fmt(t.date,{year:'numeric'})+'</small><p dir=auto>'+esc(displayNote(t))+'</p></div>').join('')
}
const goalPrefix='هدف هفته — '
function weeklyGoals(){
 const entries=db.notes.personal.map((entry,index)=>({entry,index}))
  .filter(({entry})=>week.includes(entry.date)&&entry.note.startsWith(goalPrefix)).reverse()
 return '<div class="note weekly-goals"><div class=row><h3>'+tr('هدف هفته')+'</h3>'+btn('＋ '+tr('نوشتن'),'goalEditor()')+'</div>'+
  entries.map(({entry,index})=>'<div class=entry><p dir=auto>'+esc(entry.note.slice(goalPrefix.length))+'</p><div class=goal-tools>'+
   btn(tr('ویرایش'),'goalEditor('+index+')','goal-edit')+btn(tr('حذف'),'goalEditor('+index+',true)','goal-remove')+'</div></div>').join('')+'</div>'
}
function goalEditor(index,remove=false){
 const old=db.notes.personal[index],day=old?.date||start
 const mode=remove?'remove':old?'edit':'add'
 const body=old?.note.slice(goalPrefix.length)||''
 const period=fmt(start)+' '+tr('تا')+' '+fmt(week[6],{day:'numeric',month:'long',year:'numeric'})
 modal.innerHTML='<form><h2>'+(remove?tr('حذف هدف هفته')+tr('؟'):old?tr('ویرایش هدف هفته'):tr('هدف تازه برای هفته'))+'</h2><small>'+period+'</small>'+
  (remove?'<p class=entry dir=auto>'+esc(body)+'</p>':'<textarea id=goalText rows=4 dir=auto required aria-label="'+tr('هدف هفته')+'" maxlength="'+Math.max(1500,body.length)+'"></textarea>')+
  '<p role=alert></p><button type=submit class=primary>'+(remove?tr('حذف هدف'):old?tr('ذخیرهٔ تغییرات'):tr('ثبت هدف'))+'</button> '+'<button type=button onclick="dismissJournal()">'+tr('انصراف')+'</button>'+'</form>'
 const form=modal.firstChild,field=$('goalText');if(remove)form.querySelector('.primary').classList.add('danger')
 if(field)field.value=body
 form.onsubmit=async event=>{
  event.preventDefault()
  const value=field?.value.trim()||''
  if(busy||(!remove&&!value))return
  const args=[mode,day,old?.goalId||old?.at||'',old?.note||'',value]
  busy=true
  try{
   await api('action',{op:'weeklyGoal',args,rev:db.rev})
   if(modal.firstChild===form){modal.close();toast(remove?tr('هدف حذف شد')+'.':tr('هدف ثبت شد')+'.')}
   await sync()
  }catch(error){
   form.querySelector('[role=alert]').textContent=tr('ذخیره نشد')+'. '+error.message
   await sync()
  }finally{busy=false}
 }
 openJournal()
 if(remove)form.querySelector('[type=button]').focus()
 else field.focus()
}
function noteBox(title,k,day=selected){
 return '<div class=note><div class=row><h3>'+tr(title)+'</h3>'+btn('＋ '+tr('نوشتن'),"writeNote('"+k+"','"+day+"','"+title+"')")+'</div>'+notes(k,t=>t.date===day&&t.note.startsWith(title+' —'))+'</div>'
}
const makeScales=()=>({
 mood:[tr('حال'),['😢','🙁','😐','🙂','😄'],[tr('خیلی بد'),tr('ناراحت'),isEnglish()?'Okay':tr('معمولی'),tr('خوب'),tr('عالی')]],
 energy:[tr('انرژی'),['😩','😴','🌱','⚡','🔥'],[tr('خیلی کم'),tr('کم'),tr('متوسط'),tr('زیاد'),tr('خیلی زیاد')]]
})
let scales=makeScales()
function ratings(k){
 const byDate=new Map()
 for(const row of db.notes[k]){
  if(!Object.hasOwn(scales,row.rating))continue
  if(!byDate.has(row.date))byDate.set(row.date,{})
  byDate.get(row.date)[row.rating]=row.score
 }
 return byDate
}
function checkIn(k,day){
 const values=ratings(k).get(day)||{}
 const choices=Object.entries(scales).map(([key,[name,icons,labels]])=>{
  const buttons=icons.map((icon,i)=>{
   const on=values[key]===i+1
   return '<button type=button data-scale="'+key+'" data-score="'+(i+1)+'" aria-pressed="'+on+'" title="'+labels[i]+'" aria-label="'+name+tr('،')+' '+labels[i]+'" onclick="rateDay(this)">'+icon+'</button>'
  }).join('')
  return '<div class=feelings role=group aria-label="'+name+'"><small>'+name+'</small>'+buttons+'</div>'
 }).join('')
 const history=notes(k,t=>t.date===day&&t.note.startsWith('حال و انرژی —'))
 return '<div class="note checkin" data-domain="'+k+'" data-date="'+day+'"><h3>'+tr('حال و انرژی')+'</h3>'+choices+(history?'<details><summary>'+tr('نوشته‌های قبلی')+'</summary>'+history+'</details>':'')+'</div>'
}
async function rateDay(button){
 const {domain,date}=button.closest('.checkin').dataset
 const {scale,score}=button.dataset
 const value=button.getAttribute('aria-pressed')==='true'?0:Number(score)
 const [name,icons]=scales[scale]
 await action(domain,[date,name+' — '+(icons[value-1]||tr('بدون انتخاب')),scale,String(value)])
 if(page===1||page===7)document.querySelector('[data-scale="'+scale+'"][data-score="'+score+'"]')?.focus({preventScroll:true})
}
function daily(){
 const list=tasks(selected)
 R.innerHTML=hero(dayName(selected)+tr('،')+' '+fmt(selected),page?'Dear diary':'My day',page&&theme===1?0:page?3:0)+(page?pager(selected,selected,1):'<div class=onlyMobile>'+pager()+'</div>'+strip())+rule+'<div class=row><small>'+summary(list)+'</small>'+btn('＋ '+tr('کار جدید'),'edit()','primary')+'</div>'+ledger(list)+'<div class=row><small>'+tr('برای ویرایش روی نام کار بزن')+'</small>'+btn(tr('امروز'),'go(today())')+'</div>'
 L.innerHTML=page?hero(tr('صفحهٔ روز من'),'Little things',7)+strip()+noteBox('اولویت‌ها','personal')+checkIn('personal',selected)+noteBox('یادداشت روز','personal')+noteBox('مرور روز','personal'):('<div class=row><h1>'+tr('این هفته')+'</h1><span class=script>'+caption('Weekly planner')+'</span></div>'+pager()+report(all)+rule+weeklyGoals()+'<small>'+tr('هر گلبرگ یک بازه است')+tr('،')+' '+tr('شامل غذا و استراحت')+'.</small>')
}
function writeNote(k,s=selected,title=''){
 modal.innerHTML='<form><h2>'+esc(tr(title)||tr('دفتر پیشرفت'))+'</h2><label>'+tr('بخش')+'<select id=domain><option value=language>'+tr('زبان')+'</option><option value=career>'+tr('مسیر شغلی')+'</option><option value=personal>'+tr('شخصی')+'</option><option value=reviews>'+tr('مرور هفتگی')+'</option></select></label><label>'+tr('تاریخ')+'<input type=date id=journalDay required></label><label>'+tr('یادداشت')+'<textarea id=note rows=6 maxlength=1500 dir=auto required></textarea></label><button class=primary>'+tr('ثبت')+'</button> <button type=button onclick="dismissJournal()">'+tr('لغو')+'</button></form>'
 $('domain').value=k;$('journalDay').value=s
 modal.firstChild.onsubmit=e=>{
 e.preventDefault()
 if(!$('note').value.trim())return
 const args=[$('journalDay').value,(title?title+' — ':'')+$('note').value.trim()],op=$('domain').value
 if(title)args.push('section',title)
 submitEntry(op,args)
 }
 openJournal();$('note').focus()
}
function habit(){
 modal.innerHTML='<form><h2>'+tr('عادت روزانه')+'</h2><label>'+tr('نام عادت')+'<input dir=auto id=habitName required maxlength=60 placeholder="'+tr('نام عادت')+'"></label><label>'+tr('شروع')+'<input type=date required id=habitDate></label><button class=primary>'+tr('افزودن')+'</button> <button type=button onclick="dismissJournal()">'+tr('لغو')+'</button></form>'
 $('habitDate').value=selected
 modal.firstChild.onsubmit=e=>{e.preventDefault();const title=$('habitName').value.trim();if(title){submitEntry('habit',[title,$('habitDate').value])}}
 openJournal()
}
function monthDays(){
 monthStart=monthEnd=selected
 while(monthKey(shift(monthStart,-1))===monthKey(selected))monthStart=shift(monthStart,-1)
 while(monthKey(shift(monthEnd,1))===monthKey(selected))monthEnd=shift(monthEnd,1)
 const days=[]
 for(let s=monthStart;s<=monthEnd;s=shift(s,1))days.push(s)
 return days
}
function month(){
 const days=monthDays()
 const entries=days.flatMap(tasks)
 R.innerHTML=hero(monthKey(selected),'Monthly calendar')+'<div class=pager>'+btn(document.documentElement.dir==='ltr'?'⟵':'⟶','go(shift(monthStart,-1))')+summary(entries)+btn(document.documentElement.dir==='ltr'?'⟶':'⟵','go(shift(monthEnd,1))')+'</div><div class=grid>'+week.map(s=>'<small>'+shortDay(s)+'</small>').join('')+range((idx(monthStart)-idx(start)+7)%7,()=>'<i></i>')+days.map(s=>{
 const a=tasks(s)
 return '<button data-day="'+s+'" class="'+(s===selected?'picked':'')+'" onclick="go(this.dataset.day)">'+fmt(s,{day:'numeric'})+'<small>'+(a.some(t=>t.shared)?'◆ ':'')+(a.length?fa(count(a))+'/'+fa(a.length):'　')+'</small></button>'
 }).join('')+'</div>'+rule+'<small>'+tr('انجام‌شده')+' / '+tr('کل کارها')+' · ◆ '+tr('قرار مشترک')+'</small>'+noteBox('رویداد مهم','personal',monthStart)
 MonthlyDayTimeline.render(selected,tasks(selected))
}
function reportData(days,now=today()){
 const scores=ratings('personal')
 const rows=days.map(day=>({day,items:tasks(day),scores:scores.get(day)||{}}))
 const elapsed=rows.filter(r=>r.day<=now)
 const list=elapsed.flatMap(r=>r.items)
 const future=rows.filter(r=>r.day>now).flatMap(r=>r.items)
 const habits=Object.entries(db.habits).map(([id,h])=>{
  const active=elapsed.filter(r=>r.day>=h.start)
  return {title:h.title,total:active.length,done:active.filter(r=>db.habitHistory[r.day]?.[id]).length}
 }).filter(h=>h.total)
 return {rows,list,future,habits}
}
function progressLine(title,n,total,color){
 return '<div class=metric><span dir=auto>'+esc(title)+'</span><span class=track><i style="width:'+100*n/total+'%;background:'+color+'"></i></span><small>'+fa(n)+' '+tr('از')+' '+fa(total)+'</small></div>'
}
function reports(){
 const monthly=section===1,days=monthly?monthDays():week
 const a=days[0],b=days.at(-1),now=today()
 const {rows,list,future,habits}=reportData(days,now)
 const open=list.filter(t=>!t.done)
 const tabs=[tr('هفتگی'),tr('ماهانه')].map((name,i)=>'<button aria-pressed="'+(section===i)+'" onclick="section='+i+';render()">'+name+'</button>').join('')
 const period=monthly?monthKey(a):fmt(a)+' '+tr('تا')+' '+fmt(b,{day:'numeric',month:'long',year:'numeric'})
 const nav='<div class=pager>'+btn(document.documentElement.dir==='ltr'?'⟵':'⟶',"go('"+shift(a,-1)+"')")+period+btn(document.documentElement.dir==='ltr'?'⟶':'⟵',"go('"+shift(b,1)+"')")+'</div>'
 const groups=[...cats,tr('مشترک')].map((title,i)=>{
  const group=list.filter(t=>t.shared?i===4:t.cat===i)
  return group.length?progressLine(title,count(group),group.length,colors[i]||'var(--rose)'):''
 }).join('')
 const headline=b<now?tr('گزارش نهایی'):a>now?tr('برنامهٔ پیش رو'):tr('گزارش تا امروز')
 R.innerHTML=hero(headline,monthly?'Monthly report':'Weekly report')+
  '<div class=row><div class=period>'+tabs+'</div>'+btn(tr('امروز'),'go(today())')+'</div>'+nav+rule+
  (list.length?'<div class=total><strong>'+fa(ratio(list))+tr('٪')+'</strong><div>'+summary(list)+'<br><small>'+fa(open.length)+' '+tr('کار ناتمام')+'</small></div></div>'+groups:a>now?'<p>'+tr('این بازه هنوز شروع نشده است')+'.</p>':'<p>'+tr('برای روزهای سپری‌شدهٔ این بازه کاری ثبت نشده است')+'.</p>')+
  (future.length?'<small>'+tr('روزهای آینده')+' · '+fa(future.length)+' '+tr('کار جدا از درصد پیشرفت')+'</small>':'')+
  (open.length?'<details><summary>'+tr('کارهای ناتمام')+' ('+fa(open.length)+')</summary>'+open.map(t=>'<div class=entry><small>'+fmt(t.id.slice(0,10))+'</small> · <bdi>'+esc(t.title)+'</bdi></div>').join('')+'</details>':'')+
  rule+'<h2>'+tr('پیوستگی عادت‌ها')+'</h2>'+(habits.map((h,i)=>progressLine(h.title,h.done,h.total,colors[i%4])).join('')||'<small>'+tr('عادتی در این بازه فعال نبوده است')+'.</small>')
 const weekly=monthly?null:ratings('reviews').get(a)
 const symbols=scores=>Object.entries(scales).map(([key,[title,icons,labels]])=>{
  const i=scores[key]-1
  return '<span class=emoji title="'+title+' · '+(labels[i]||tr('ثبت نشده'))+'">'+(icons[i]||'–')+'</span>'
 }).join('')
 const daysHTML=rows.map(({day,items,scores})=>'<button class=dayline data-date="'+day+'" onclick="go(this.dataset.date,1)"><span>'+dayName(day)+' '+fmt(day,{day:'numeric'})+'</span><small>'+(items.length?fa(count(items))+' '+tr('از')+' '+fa(items.length):'–')+'</small>'+symbols(scores)+'</button>').join('')
 const review=notes('reviews',t=>t.date>=a&&t.date<=b)
 L.innerHTML='<h2>'+tr('روز به روز')+'</h2><div class="dayline headings"><small>'+tr('تاریخ')+'</small><small>'+tr('انجام‌شده')+'</small><small>'+tr('حال')+'</small><small>'+tr('انرژی')+'</small></div>'+daysHTML+
  '<small>'+tr('برای دیدن برنامه')+tr('،')+' '+tr('روز را انتخاب کن')+'.</small>'+rule+
  (weekly?'<div class=row><h3>'+tr('حال و انرژی هفته')+'</h3><span>'+symbols(weekly)+'</span></div>':'')+
  (review?'<h3>'+tr('مرورهای ثبت‌شده')+'</h3>'+review:'')+btn(tr('مرور هفته'),'go(selected,7)','primary')
}
function habits(){
 const ids=Object.keys(db.habits),compact=pref.layout==='compact'
 let total=0,done=0,html=''
 ids.forEach((id,j)=>{
 const h=db.habits[id]
 let n=0
 const dots=week.map((s,i)=>{
 const ok=db.habitHistory[s]?.[id],active=s>=h.start&&s<=today()
 if(active){total++;if(ok){done++;n++}}
 return '<button '+(!active?'disabled':'')+' aria-pressed="'+!!ok+'" class="'+(ok?'picked':'')+'" onclick="track('+j+','+i+')">'+(ok?'✓':fmt(s,{day:'numeric'}))+'</button>'
 }).join('')
 html+='<div class=entry><div class=row><p dir=auto>'+esc(h.title)+'</p>'+fa(n)+'</div><div class=grid>'+dots+'</div></div>'
 })
 R.innerHTML=hero(tr('عادت‌های من'),'Daily rituals')+pager()+strip()+rule+'<div class=row>'+btn('＋ '+tr('عادت تازه'),'habit()','primary')+btn(compact?tr('گل هفتگی'):tr('فشرده'),"setting('layout','"+(compact?'flower':'compact')+"')")+'</div>'+(html||'<p class=entry>'+tr('برای شروع یک عادت روزانه اضافه کن')+'.</p>')
 L.innerHTML='<h2>'+tr('روزهای ثبت‌شده')+'</h2><div class=focus>'+(compact?art(ornament(0),155):mandala(Array.from({length:total},(_,i)=>({cat:3,done:i<done}))))+'<h3>'+fa(done)+' '+tr('از')+' '+fa(total)+'</h3><small>'+tr('مجموع روزهای هر عادت از شروع آن تا امروز در این هفته')+'</small></div>'+noteBox('یادداشت عادت‌ها','personal',start)
}
function track(j,i){
 const key=Object.keys(db.habits)[j],s=week[i]
 action('track',[key,s,db.habitHistory[s]?.[key]?'no':'yes'])
}
function career(){
 const groups=String(db.roadmap||'').split(/^## /m).slice(1)
 let index=0,total=0,done=0
 const steps=groups.slice(1).map((g,i)=>{
 const list=g.split('\n').filter(x=>x.startsWith('- [')).map(x=>{
 const id=index++,yes=db.marked[id]??x.startsWith('- [x]')
 total++;if(yes)done++
 return '<div class="task '+(yes?'done':'')+'"><button class=tick aria-label="'+esc(x.slice(6))+'" aria-pressed="'+yes+'" onclick="action(\'milestone\',[\''+id+'\',\''+(yes?'no':'yes')+'\'])">'+mark(yes)+'</button><span class=label dir=auto>'+esc(x.slice(6))+'</span></div>'
 }).join('')
 return '<details '+(section===i?'open':'')+'><summary>'+esc(g.split('\n')[0])+'</summary>'+list+'<p class=entry>'+esc(g.split('\n').slice(1).filter(x=>!x.startsWith('- [')).join('\n').trim())+'</p></details>'
 }).join('')
 R.innerHTML=hero(tr('مسیر شغلی'),'Career journey',7)+'<div class=path>'+steps+'</div>'
 L.innerHTML='<h2>'+tr('پیشرفت مسیر')+'</h2><div class=focus>'+mandala(Array.from({length:total},(_,i)=>({done:i<done,cat:2})))+fa(done)+' '+tr('از')+' '+fa(total)+' '+tr('گام')+'</div><details><summary>'+tr('سابقه و هدف')+'</summary><p class=entry>'+esc(groups[0])+'</p></details>'+btn('＋ '+tr('ثبت پیشرفت'),"writeNote('career')",'primary')+notes('career')
}
function journal(){
 const lang=page===4,reflect=page===7,k=lang?'language':reflect?'reviews':'personal'
 let fields=lang?(section?['واژگان و Romaji','کانجی','روزنگار ژاپنی','تکلیف ژاپنی','هدف ژاپنی']:['واژگان انگلیسی','Shadowing','تکلیف انگلیسی','هدف انگلیسی']):reflect?['دستاوردها','چالش‌ها','حال و انرژی','هدف هفتهٔ بعد']:['فکرهای امروز','اولویت‌ها','دفتر آزاد']
 R.innerHTML=hero(tr(pages[page]),en[page],lang?3:0)+pager()+(lang?'<div class=row>'+btn(tr('انگلیسی'),'section=0;render()',section?'':'paper')+btn(tr('ژاپنی'),'section=1;render()',section?'paper':'')+'</div>':'')+rule+fields.map(f=>f==='حال و انرژی'?checkIn('reviews',start):'<div class=row style="border-bottom:1px dashed var(--line);padding:8px">'+tr(f)+btn('＋ '+tr('ثبت'),"writeNote('"+k+"','"+(reflect?start:selected)+"','"+f+"')")+'</div>').join('')+(lang&&section?'<label>'+tr('تمرین کانجی')+'<textarea dir=auto lang=ja id=kanji rows=2 placeholder="日本語"></textarea></label>'+btn(tr('ذخیرهٔ تمرین'),"if($('kanji').value.trim())action('language',[selected,'کانجی — '+$('kanji').value,'section','کانجی'])"):'')+btn('＋ '+tr('یادداشت آزاد'),"writeNote('"+k+"')",'primary')
 const list=lang?all.filter(t=>t.cat===section):all
 L.innerHTML='<h2>'+tr('صفحه‌های این هفته')+'</h2>'+(lang||reflect?'<p>'+summary(list)+'</p>':'')+(reflect?'<div class=legend>'+cats.map((c,i)=>c+' '+fa(count(list.filter(t=>t.cat===i)))).join(' · ')+'</div>'+[true,false].map(y=>'<details><summary>'+(y?tr('انجام‌شده'):tr('ناتمام'))+'</summary>'+list.filter(t=>!!t.done===y).map(t=>'<p>'+fmt(t.id.slice(0,10))+' · '+esc(t.title)+'</p>').join('')+'</details>').join(''):'')+rule+(notes(k,t=>week.includes(t.date))||'<div class=focus>'+art(ornament(theme===1?3:0),170)+'<small>'+tr('یادداشتی برای این هفته ثبت نشده است')+'.</small></div>')+'<details><summary>'+tr('بایگانی هفته‌های دیگر')+'</summary>'+notes(k,t=>!week.includes(t.date))+'</details>'
}
function select(k,title,values,defaultValue){
 return '<label>'+title+'<select onchange="setting(\''+k+'\',this.value)">'+Object.entries(values).map(([key,v])=>'<option value="'+key+'" '+(String(pref[k]??defaultValue)===key?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'
}
function settings(){
 const latin={4:'Caveat',5:'Patrick Hand'},faFonts={0:tr('گنجنامه'),1:tr('عارف رقعه'),2:tr('وزیرمتن'),3:tr('نستعلیق'),8:tr('دیجی پاییز ۲'),9:tr('دیجی نگاره'),10:tr('دیجی راوی')}
 R.innerHTML=hero(tr('خط و کاغذ'),'Handwriting',8)+'<div class=options>'+select('heading',tr('عنوان فارسی'),faFonts,9)+select('font',tr('متن فارسی'),faFonts,10)+select('script',tr('عنوان انگلیسی'),latin,4)+select('latin',tr('متن انگلیسی'),latin,5)+select('japanese',tr('ژاپنی'),{6:'Klee One',7:'Yomogi'},6)+select('ornament',tr('خط تزئینی'),latin,4)+select('size',tr('اندازه'),{16:16,18:18,20:20,22:22},18)+select('leading',tr('فاصلهٔ سطرها'),{'1.5':1.5,'1.65':1.65,'1.9':1.9},1.65)+'</div><div class=note><h2>'+tr('دفتر خاطرات من')+'</h2><p>'+tr('یادگیری ۵ کانجی جدید و تمرین')+' Shadowing</p><p dir=ltr lang=en>Weekly Reflection · slow mornings, steady steps</p><p dir=ltr lang=ja>日本語の勉強。きょうは にほんごを べんきょうしました。</p></div>'
 L.innerHTML='<h2>'+tr('نمایش و زمان')+'</h2>'+rule+'<div class=options>'+select('motion',tr('حرکت'),{off:tr('خاموش'),subtle:tr('ملایم'),standard:tr('معمولی'),enhanced:tr('پررنگ')},'standard')+select('mode',tr('تزئینات'),{full:tr('تزئینی'),balanced:tr('متعادل'),minimal:tr('خلوت')},'balanced')+select('language',tr('زبان برنامه'),{fa:'فارسی',en:'English',...(pref.language==='ja'?{ja:'日本語 (tabs & dates)'}:{})},'fa')+select('direction',tr('چیدمان'),{auto:tr('همراه زبان'),rtl:tr('راست به چپ'),ltr:tr('چپ به راست')},'auto')+select('calendar',tr('تقویم'),{gregory:tr('میلادی'),persian:tr('شمسی')},'gregory')+select('first',tr('شروع هفته'),{0:tr('دوشنبه'),5:tr('شنبه'),6:tr('یکشنبه')},0)+select('digits',tr('اعداد'),{auto:tr('همراه زبان'),fa:tr('فارسی'),latin:isEnglish()?'Latin':'لاتین'},'auto')+select('format',tr('تاریخ'),{long:tr('نام ماه'),numeric:tr('عددی')},'long')+select('timePicker',tr('انتخاب ساعت'),clockModes(),'grid')+select('clock',tr('ساعت'),{24:tr('۲۴ ساعته'),12:tr('۱۲ ساعته')},24)+select('zone',tr('ساعت بالای صفحه'),{tokyo:'Tokyo',local:tr('دستگاه')},'tokyo')+'</div><small>'+tr('برنامه و تاریخ کارها به وقت توکیو است')+'.</small>'+rule+'<label>'+tr('نام دفتر')+'<input maxlength=36 dir=auto value="'+esc(pref.title||tr('دفتر من'))+'" onchange="if(this.value.trim())setting(\'title\',this.value)"></label>'
}
function previewTheme(name,i){
 const vars=palettes[i][1].split(' ').map((c,k)=>'--'+['paper','sand','rose','green','ink'][k]+':#'+c).join(';')
 const sample=Array.from({length:16},(_,k)=>({done:k<10,cat:k%4}))
 return '<button class="edition" data-edition="'+i+'" onclick="setting(&quot;palette&quot;,'+i+')" style="'+vars+';--cover:#'+palettes[i][2]+'" aria-pressed="'+(theme===i)+'"><b>'+name+'</b><span>'+art(ornament(0,i))+mandala(sample,i,pigments(i),true)+'</span><span class="sample">☑ '+tr('مطالعه')+'<br>□ '+tr('پیاده‌روی')+'</span><i class="swatches"></i></button>'
}
// Keep the original nine numeric sticker IDs stable across editions.
const extras='wisteria vial hydrangea luna diary lilac fern peony eucalyptus fuji tea maple tazhib ruby bird moth stars galaxy'.split(' ')
const stickerArt=id=>extras[id-9]??id
function studio(){
 const themes=palettes.map(p=>tr(p[0]))
 R.innerHTML='<h1>'+tr('آراستن دفتر')+'</h1><p class=script>'+caption('Paper & petals')+'</p><div class=themes>'+[6,0,1,2,3,4,5].map(i=>previewTheme(themes[i],i)).join('')+'</div>'+rule+'<div class=options>'+select('cover',tr('جلد'),{...themes,auto:tr('هماهنگ با تم')},'auto')+select('paper',tr('کاغذ'),{...[tr('نقطه‌ای'),tr('خط‌دار'),tr('شطرنجی'),tr('ساده')],auto:tr('هماهنگ با تم')},'auto')+select('pattern',tr('ماندالا'),{...themes,auto:tr('هماهنگ با تم')},'auto')+select('season',tr('فصل آبرنگ ژاپنی'),{spring:tr('بهار'),summer:tr('تابستان'),autumn:tr('پاییز'),winter:tr('زمستان')},'spring')+select('scale',tr('اندازه'),{230:tr('کوچک'),322:tr('متوسط'),420:tr('بزرگ')},322)+select('opacity',tr('وضوح'),{35:tr('۳۵٪'),65:tr('۶۵٪'),100:tr('۱۰۰٪')},100)+'</div>'
 const item=pref['page-'+start]||{}
  R.innerHTML+=rule+'<h3>'+tr('ترکیب‌های من')+'</h3>'+range(3,i=>'<div class=row><span>'+fa(i+1)+'</span>'+btn(tr('ذخیره'), "setting('preset"+(i+1)+"','save')")+(pref['preset'+(i+1)]?btn(tr('اعمال'),"action('restore-preset',['"+(i+1)+"'])"):'')+'</div>')
 L.innerHTML='<h2>'+tr('برچسب این هفته')+'</h2>'+pager()+'<div class=stickers>'+Array.from({length:9},(_,i)=>i).concat(extras.flatMap((name,i)=>editions[theme].includes(name)||theme===1&&name==='vial'||theme===3&&name==='maple'?[i+9]:[])).map(i=>btn(art(stickerArt(i),53),'sticker('+i+')')).join('')+'</div><div class=focus id=stage>'+mandala(all)+stickerHTML(item)+'</div><div class=options>'+[['x',tr('افقی'),0,85,0],['y',tr('عمودی'),0,80,60],['size',tr('اندازه'),30,145,80],['rotate',tr('چرخش'),-180,180,0]].map(([name,label,min,max,v])=>'<label>'+label+'<input type=range min="'+min+'" max="'+max+'" value="'+Number(item[name]??v)+'" oninput="adjust(this,\''+name+'\')" onchange="sticker(null,\''+name+'\',this.value)"></label>').join('')+'</div>'+btn(tr('حذف برچسب'),'sticker(-1)')
}
function stickerHTML(t){
 return t&&Number.isInteger(t.n)&&t.n>=0?'<div class=sticker style="left:'+Number(t.x??0)+'%;top:'+Number(t.y??60)+'%;transform:rotate('+Number(t.rotate||0)+'deg)">'+art(stickerArt(t.n),Number(t.size||80))+'</div>':''
}
function adjust(el,k){
 const t=pref['page-'+start]
 if(!t)return
 $('stage').innerHTML=mandala(all)+stickerHTML({...t,[k]:+el.value})
}
function sticker(n,k,v){
 const key='page-'+start,t={...pref[key]}
 if(n!=null)t.n=n
 if(k)t[k]=Number(v)
 setting(key,JSON.stringify(t))
}
function other(){
 ;[null,null,month,habits,journal,career,journal,journal,studio,settings,()=>housePage(true),()=>housePage(false),reports,visionPage,booksPage,lettersPage][page]()
}
function showCover(){
 modal.className='cover'
 modal.innerHTML='<div class=focus>'+art(ornament(4),125)+'<h1>'+esc(pref.title||tr('دفتر من'))+'</h1>'+mandala(all)+btn(tr('باز کردن دفتر'),'modal.close()','paper')+'</div>'
 modal.onclose=()=>{modal.className='';modal.onclose=null;L.classList.remove('turn');void L.offsetWidth;L.classList.add('turn')}
 modal.showModal()
}
function render(){
 stopTurn()
 if(typeof Motion==='object')Motion.before()
 const posies=typeof Collage==='object'?Collage.capture():null
 bouquetCount=0
 const focus=document.activeElement
 const k=focus.closest?.('.task')?.dataset.id
 paper();start=first(selected);week=Array.from({length:7},(_,i)=>shift(start,i));all=week.flatMap(tasks)
 $('tabs').innerHTML=pageOrder.map(i=>btn(pref.language==='ja'?jp[i]:tr(pages[i]),'tab('+i+')',i===page?'on':'')).join('')
 $('binding').innerHTML='<i></i>'.repeat(12)
 R.dataset.footer=fmt(selected,{year:'numeric'})+'   ·   '+tr(pages[page]);L.dataset.footer=theme===6?'Planner Journal':'Personal Planner'
 if(page<=1)daily();else other()
 if(page===0||page===1){
  const moved=db.moves||[]
  const list=moved.filter(m=>week.includes(m.from))
  if(list.length)R.innerHTML+='<details><summary>'+tr('انتقال و تعلیق این هفته')+'</summary>'+list.map(m=>'<p>'+esc(m.title)+' · '+fmt(m.from)+' · '+(m.op==='pause'?tr('معلق تا')+' ':tr('انتقال به')+' ')+fmt(m.to)+'</p>').join('')+'</details>'
 }
 decorateSpread()
 if(typeof Motion==='object')Motion.scrap()
 if(typeof Decor==='object')Decor.mount()
 if(posies)Collage.settle(posies)
 if(page===8)document.querySelectorAll('.stickers button').forEach((b,i)=>b.setAttribute('aria-label',tr('برچسب')+' '+fa(i+1)))
 interactions()
 if(typeof Motion==='object')Motion.after()

 if(k&&!modal.open)document.querySelector('.task[data-id="'+CSS.escape(k)+'"] .tick')?.focus({preventScroll:true})
}
tick();sync();setInterval(()=>{tick();if(!document.hidden)sync()},3000)