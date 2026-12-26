// Decorate mode: a scrapbook game on the week and day spreads. Stickers sit on the paper itself,
// so they turn with the page. Each week ('w-<monday>') and each day ('d-<day>') keeps its own
// collage. Positions are shares of the page, so the same collage fits the desktop and the phone.
const Decor=(()=>{
 const S=Stickers
 const say=(fa,en)=>isEnglish()?en:fa
 const clone=x=>JSON.parse(JSON.stringify(x))
 const calm=()=>document.body.classList.contains('off')||matchMedia('(prefers-reduced-motion:reduce)').matches
 const keyNow=()=>page===0?'w-'+start:page===1?'d-'+selected:null
 const sheetOf=side=>side==='L'?L:R
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
 const round=v=>Math.round(v*100)/100
 let editing=false,draft=[],draftKey=null,history=[],sel=-1,saveTimer=null,viewKey='',gesture=null,category='flowers',tray=null,bar=null,fab=null,unlocked={}

 const stored=k=>(db.decor&&db.decor[k])||[]
 const items=k=>editing&&k===draftKey?draft:stored(k)
 const label=k=>({flowers:say('گل‌ها','Flowers'),tape:say('نوار چسب','Washi tape'),paper:say('کاغذ','Paper'),things:say('اشیا','Little things'),words:say('کلمات','Words'),doodles:say('خط‌خطی','Doodles'),rewards:say('جایزه‌ها','Rewards')})[k]

 // ---- drawing ----
 function itemHTML(s,i){
  const info=S.info[s.k]||{},flip=s.f&&!info.text
  return '<div class="st st-'+(info.cat||'x')+(editing&&i===sel?' sel':'')+'" data-i="'+i+'" style="left:'+s.x+'%;top:'+s.y+'%;width:'+s.w+'%;--r:'+(s.r||0)+'deg;z-index:'+(i+2)+'"><div class=st-in'+(flip?' style="transform:scaleX(-1)"':'')+'>'+S.draw(s)+'</div></div>'
 }
 function handles(){
  return '<button type=button class="h h-rs" data-h=rs aria-label="'+say('چرخش و اندازه','Rotate and resize')+'"><svg viewBox="0 0 20 20"><path d="M4 10a6 6 0 1 0 2-4.5M4 3v3.5h3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><button type=button class="h h-del" data-h=del aria-label="'+say('حذف','Remove')+'">×</button>'
 }
 function layerHTML(k,side){
  return items(k).map((s,i)=>s.side===side?itemHTML(s,i):'').join('')
 }
 function mount(){
  ensureFab()
  const k=keyNow()
  if(editing&&k!==draftKey){
   if(k)switchTo(k)
   else{close(true);return}
  }
  for(const side of ['R','L']){
   const sheet=sheetOf(side)
   if(!k)continue
   const layer=document.createElement('div')
   layer.className='deco-layer'+(editing?' live':'')
   layer.dataset.side=side
   layer.setAttribute('aria-hidden',editing?'false':'true')
   layer.innerHTML=layerHTML(k,side)
   sheet.append(layer)
   if(editing)bind(layer)
  }
  if(editing){placeHandles();placeBar()}
  fab.hidden=!k||editing
  const fresh=k&&k!==viewKey
  viewKey=k
  if(fresh&&!editing&&!willTurn)stickIn()
 }
 function redraw(){
  const k=draftKey
  for(const layer of document.querySelectorAll('.deco-layer'))layer.innerHTML=layerHTML(k,layer.dataset.side)
  placeHandles();placeBar()
 }
 // Stickers press onto a page that has just been opened, one after another.
 function stickIn(){
  if(calm())return
  document.querySelectorAll('.deco-layer .st').forEach((el,i)=>el.animate([{transform:'translateY(-14px) scale(1.18)',opacity:0,filter:'drop-shadow(0 14px 10px #3b273040)'},{transform:'translateY(2px) scale(.98)',opacity:1,offset:.7},{transform:'none',opacity:1,filter:'drop-shadow(0 0 0 #0000)'}],{duration:420,delay:140+i*70,easing:'cubic-bezier(.2,.8,.3,1.2)',fill:'backwards'}))
 }
 function drop(el){
  if(calm()||!el)return
  el.animate([{transform:'translateY(-22px) scale(1.32) rotate(6deg)',opacity:.2,filter:'drop-shadow(0 18px 12px #3b273055)'},{transform:'translateY(3px) scale(.94)',opacity:1,offset:.62},{transform:'scale(1.03)',offset:.82},{transform:'none',filter:'drop-shadow(0 0 0 #0000)'}],{duration:460,easing:'ease-out'})
 }
 const elOf=i=>document.querySelector('.deco-layer .st[data-i="'+i+'"]')

 // ---- selection, handles and the floating toolbar ----
 function placeHandles(){
  document.querySelectorAll('.deco-layer .h').forEach(h=>h.remove())
  document.querySelectorAll('.deco-layer .st.sel').forEach(e=>e.classList.remove('sel'))
  const el=elOf(sel)
  if(!el)return
  el.classList.add('sel')
  el.insertAdjacentHTML('beforeend',handles())
 }
 function select(i){sel=i;placeHandles();placeBar()}
 function placeBar(){
  if(!bar)return
  const el=elOf(sel),s=draft[sel]
  if(!el||!s){bar.hidden=true;return}
  const info=S.info[s.k]||{}
  bar.querySelector('[data-a=color]').hidden=(info.variants||1)<2
  bar.querySelector('[data-a=text]').hidden=!info.text
  bar.querySelector('[data-a=flip]').hidden=!!info.text
  bar.hidden=false
  const r=el.getBoundingClientRect(),w=bar.offsetWidth
  bar.style.left=clamp(r.left+r.width/2-w/2,6,innerWidth-w-6)+'px'
  bar.style.top=(r.top-bar.offsetHeight-14<60?Math.min(r.bottom+12,innerHeight-bar.offsetHeight-(tray?.offsetHeight||0)-8):r.top-bar.offsetHeight-14)+'px'
 }

 // ---- editing ----
 function change(fn){
  history.push(clone(draft));if(history.length>40)history.shift()
  fn()
  scheduleSave()
 }
 function add(s,animate=true){
  change(()=>{draft.push(s);sel=draft.length-1})
  redraw()
  if(animate)drop(elOf(sel))
 }
 function remove(i){
  const el=elOf(i)
  const go=()=>{change(()=>{draft.splice(i,1);sel=-1});redraw()}
  if(!el||calm())return go()
  el.animate([{transform:'none',opacity:1},{transform:'translateY(-26px) rotate(18deg) scale(.55)',opacity:0}],{duration:260,easing:'ease-in'}).onfinish=go
 }
 function act(a){
  const s=draft[sel]
  if(!s)return
  if(a==='del')return remove(sel)
  if(a==='copy'){add({...clone(s),x:clamp(s.x+4,-5,105),y:clamp(s.y+4,-5,105)});return}
  if(a==='text')return editText(sel)
  change(()=>{
   if(a==='front'){draft.push(draft.splice(sel,1)[0]);sel=draft.length-1}
   if(a==='back'){draft.unshift(draft.splice(sel,1)[0]);sel=0}
   if(a==='flip')s.f=s.f?0:1
   if(a==='color')s.v=((s.v|0)+1)%(S.info[s.k]?.variants||1)
  })
  redraw()
  if(a==='color'||a==='flip')elOf(sel)?.animate([{transform:'scale(.9)'},{transform:'scale(1.06)'},{transform:'none'}],{duration:260})
 }
 function undo(){
  if(!history.length)return
  draft=history.pop();sel=-1;redraw();scheduleSave()
 }
 function editText(i,then){
  const s=draft[i]
  modal.innerHTML='<form class=deco-text><h2>'+say('متن برچسب','Sticker text')+'</h2><input id=decoWords dir=auto maxlength=80 autocomplete=off><div class=flex><button class=primary>'+say('ذخیره','Save')+'</button> <button type=button id=decoCancel>'+say('لغو','Cancel')+'</button></div></form>'
  $('decoWords').value=s?.t||''
  modal.querySelector('form').onsubmit=e=>{
   e.preventDefault()
   const t=$('decoWords').value.trim().slice(0,80)
   modal.close()
   if(then)return then(t)
   change(()=>{if(t)draft[i].t=t;else delete draft[i].t});redraw()
  }
  $('decoCancel').onclick=()=>modal.close()
  modal.showModal();$('decoWords').focus()
 }

 // ---- pointer gestures on a live layer ----
 function local(sheet,x,y){const r=sheet.getBoundingClientRect();return [(x-r.left)/r.width*100,(y-r.top)/r.height*100]}
 function bind(layer){
  layer.onpointerdown=e=>{
   const item=e.target.closest('.st'),h=e.target.closest('.h')
   if(!item){select(-1);return}
   const i=+item.dataset.i,s=draft[i]
   if(!s)return
   e.preventDefault()
   if(h?.dataset.h==='del'){remove(i);return}
   if(i!==sel)select(i)
   const el=elOf(i),sheet=sheetOf(s.side)
   if(gesture&&gesture.i===i&&gesture.mode==='move'&&gesture.points.size===1){
    // A second finger on the same sticker: pinch to resize and twist to rotate.
    gesture.points.set(e.pointerId,[e.clientX,e.clientY])
    const [a,b]=[...gesture.points.values()]
    Object.assign(gesture,{mode:'pinch',d0:Math.hypot(b[0]-a[0],b[1]-a[1]),a0:Math.atan2(b[1]-a[1],b[0]-a[0]),w0:s.w,r0:s.r||0})
    layer.setPointerCapture(e.pointerId);return
   }
   const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2
   gesture={i,layer,sheet,el,before:clone(draft),points:new Map([[e.pointerId,[e.clientX,e.clientY]]]),x0:s.x,y0:s.y,px:e.clientX,py:e.clientY,moved:false,
    mode:h?.dataset.h==='rs'?'rs':'move',cx,cy,d0:Math.hypot(e.clientX-cx,e.clientY-cy),a0:Math.atan2(e.clientY-cy,e.clientX-cx),w0:s.w,r0:s.r||0}
   layer.setPointerCapture(e.pointerId)
   el.classList.add('lift');sheet.classList.add('deco-top')
   bar.hidden=true
  }
  layer.onpointermove=e=>{
   const g=gesture
   if(!g||!g.points.has(e.pointerId))return
   g.points.set(e.pointerId,[e.clientX,e.clientY])
   const s=draft[g.i]
   if(!s)return
   if(g.mode==='move'){
    const r=g.sheet.getBoundingClientRect(),dx=e.clientX-g.px,dy=e.clientY-g.py
    if(Math.abs(dx)+Math.abs(dy)>3)g.moved=true
    s.x=round(clamp(g.x0+dx/r.width*100,-8,108));s.y=round(clamp(g.y0+dy/r.height*100,-8,108))
   }else if(g.mode==='rs'){
    const d=Math.hypot(e.clientX-g.cx,e.clientY-g.cy),a=Math.atan2(e.clientY-g.cy,e.clientX-g.cx)
    s.w=round(clamp(g.w0*d/Math.max(8,g.d0),4,90));s.r=round(((g.r0+(a-g.a0)*180/Math.PI)+540)%360-180);g.moved=true
   }else{
    const [a,b]=[...g.points.values()],d=Math.hypot(b[0]-a[0],b[1]-a[1]),ang=Math.atan2(b[1]-a[1],b[0]-a[0])
    s.w=round(clamp(g.w0*d/Math.max(8,g.d0),4,90));s.r=round(((g.r0+(ang-g.a0)*180/Math.PI)+540)%360-180);g.moved=true
   }
   g.el.style.left=s.x+'%';g.el.style.top=s.y+'%';g.el.style.width=s.w+'%';g.el.style.setProperty('--r',s.r+'deg')
  }
  const end=e=>{
   const g=gesture
   if(!g||!g.points.has(e.pointerId))return
   g.points.delete(e.pointerId)
   if(g.points.size)return
   gesture=null
   g.el.classList.remove('lift');g.sheet.classList.remove('deco-top')
   const s=draft[g.i]
   if(g.moved&&s){
    // Dropped over the facing page: the sticker moves to that page.
    const other=g.sheet===R?L:R,o=other.getBoundingClientRect()
    if(g.mode==='move'&&e.clientX>=o.left&&e.clientX<=o.right&&e.clientY>=o.top&&e.clientY<=o.bottom&&other.offsetParent){
     const [x,y]=local(other,e.clientX,e.clientY);s.side=other===L?'L':'R';s.x=round(x);s.y=round(y)
    }
    history.push(g.before);if(history.length>40)history.shift()
    scheduleSave();redraw()
    if(g.mode==='move')elOf(g.i)?.animate([{transform:'scale(1.06)'},{transform:'scale(.97)'},{transform:'none'}],{duration:240,easing:'ease-out'})
   }else placeBar()
  }
  layer.onpointerup=layer.onpointercancel=end
  layer.onwheel=e=>{
   const item=e.target.closest('.st')
   if(!item||+item.dataset.i!==sel)return
   e.preventDefault()
   const s=draft[sel]
   change(()=>{if(e.shiftKey)s.r=round(((s.r||0)+Math.sign(e.deltaY)*6+540)%360-180);else s.w=round(clamp(s.w*(e.deltaY<0?1.07:.93),4,90))})
   const el=elOf(sel);el.style.width=s.w+'%';el.style.setProperty('--r',s.r+'deg');placeBar()
  }
 }

 // ---- the sticker tray ----
 const presets=()=>isEnglish()?['today','good day','dream','self care','thank you','weekend','✿ bloom','coffee','♡','slow down','yay!','me time']:['امروز','روز خوب','آرامش','رؤیا','ممنونم','آخر هفته','قهوه','♡','آهسته','هورا!','وقت خودم','today']
 const ransomWords=()=>isEnglish()?['hello','love','happy','wow']:['سلام','عشق','شاد','hello']
 function rewardState(){
  const list=page===1?tasks(selected):all,pct=ratio(list),week=ratio(all)
  return {'r-medal':list.length>0&&pct>=50,'r-gold':list.length>0&&pct===100,'r-seal':all.length>0&&week>=70}
 }
 const rewardHint={'r-medal':()=>say('نیمی از کارهای این صفحه را انجام بده تا باز شود','Finish half of this page’s tasks to unlock'),'r-gold':()=>say('همهٔ کارهای این صفحه را انجام بده تا باز شود','Finish every task on this page to unlock'),'r-seal':()=>say('۷۰٪ کارهای هفته را انجام بده تا باز شود','Finish 70% of the week’s tasks to unlock')}
 const rewardText=k=>k==='r-medal'?fa(ratio(page===1?tasks(selected):all))+'%':k==='r-gold'?say('عالی!','Great!'):''
 function trayItems(){
  const [,,list]=S.catalog.find(c=>c[0]===category)
  let entries
  if(category==='words')entries=[...presets().map((t,i)=>({k:'w-chip',v:i%8,t})),...ransomWords().map((t,i)=>({k:'w-ransom',v:i,t}))]
  else entries=list.flatMap(([k,variants])=>k==='f-bouquet'||variants===1?[{k}]:Array.from({length:Math.min(variants,k[0]==='t'?6:3)},(_,v)=>({k,v})))
  const state=rewardState()
  return (category==='words'?'<form class=tray-own onsubmit="event.preventDefault();Decor.own(this)"><input name=t dir=auto maxlength=40 placeholder="'+say('کلمهٔ خودت…','Your own words…')+'"><button name=chip>'+say('برچسب','Label')+'</button><button name=ransom type=button onclick="Decor.own(this.form,\'w-ransom\')">'+say('حروف بریده','Cut letters')+'</button></form>':'')+
   entries.map(s=>{
    const locked=s.k[0]==='r'&&!state[s.k]
    if(s.k[0]==='r'&&!locked)s.t=rewardText(s.k)
    return '<button type=button class="tray-item'+(locked?' locked':'')+(s.k[0]==='r'&&!locked&&!unlocked[s.k]?' fresh':'')+'" data-s="'+S.esc(JSON.stringify(s))+'" title="'+(locked?S.esc(rewardHint[s.k]()):'')+'"><span class=mini>'+S.draw(s)+'</span>'+(locked?'<i class=lock>🔒</i>':'')+'</button>'
   }).join('')
 }
 function trayHTML(){
  return '<div class=tray-head><b>'+(page===1?say('تزئین این روز','Decorate this day'):say('تزئین این هفته','Decorate this week'))+'</b><small>'+(page===1?fmt(selected):fmt(start)+' – '+fmt(shift(start,6)))+'</small><span class=tray-tools>'+
   '<button type=button data-t=surprise title="'+say('چند برچسب شانسی','A few random stickers')+'">🎲 '+say('غافلگیرم کن','Surprise me')+'</button><button type=button data-t=undo title="'+say('برگرد','Undo')+'">↶</button><button type=button data-t=clear title="'+say('پاک کردن این صفحه','Clear this page')+'">🧹</button><button type=button data-t=done class=primary>✓ '+say('تمام','Done')+'</button></span></div>'+
   '<div class=tray-cats role=tablist>'+S.catalog.map(([k])=>'<button type=button role=tab data-c="'+k+'" aria-selected="'+(k===category)+'">'+label(k)+'</button>').join('')+'</div><div class=tray-items>'+trayItems()+'</div><small class=tray-tip>'+say('بکش و روی صفحه بینداز · با دستگیره بچرخان و بزرگ کن · روی گوشی با دو انگشت','Drag onto the page · turn and resize with the handle · pinch on a phone')+'</small>'
 }
 function buildTray(){
  tray?.remove()
  tray=document.createElement('div')
  tray.className='deco-tray';tray.setAttribute('role','dialog');tray.setAttribute('aria-label',say('برچسب‌ها','Stickers'))
  tray.innerHTML=trayHTML()
  document.body.append(tray)
  tray.onclick=e=>{
   const c=e.target.closest('[data-c]'),t=e.target.closest('[data-t]')
   if(c){category=c.dataset.c;refreshTray();return}
   if(t)({surprise,undo,clear,done:()=>close()})[t.dataset.t]()
  }
  tray.onpointerdown=trayDrag
  Object.assign(unlocked,rewardState())
 }
 function refreshTray(){
  if(!tray)return
  const box=tray.querySelector('.tray-items'),scroll=box.scrollLeft
  tray.innerHTML=trayHTML()
  tray.querySelector('.tray-items').scrollLeft=category===tray.dataset.shown?scroll:0
  tray.dataset.shown=category
  Object.assign(unlocked,rewardState())
 }
 function own(form,k){
  const t=form.t.value.trim()
  if(!t)return form.t.focus()
  addAuto({k:k||'w-chip',v:Math.floor(Math.random()*8),t})
  form.t.value=''
 }
 // Press a sticker to put it in a free spot; drag it to put it exactly where it goes.
 function trayDrag(e){
  const b=e.target.closest('.tray-item')
  if(!b||e.button>0)return
  if(e.pointerType==='mouse')e.preventDefault()
  const s=JSON.parse(b.dataset.s)
  if(b.classList.contains('locked')){toast(rewardHint[s.k]());b.animate([{transform:'translateX(0)'},{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'none'}],{duration:280});return}
  const x0=e.clientX,y0=e.clientY
  let ghost=null
  const move=ev=>{
   if(!ghost&&Math.hypot(ev.clientX-x0,ev.clientY-y0)<7)return
   if(!ghost){
    ghost=document.createElement('div');ghost.className='deco-ghost'
    const w=(R.offsetParent?R:L).getBoundingClientRect().width*(S.size(s.k)/100)
    ghost.style.width=Math.max(48,w)+'px';ghost.innerHTML=S.draw(s);document.body.append(ghost)
   }
   ghost.style.left=ev.clientX+'px';ghost.style.top=ev.clientY+'px'
  }
  const up=ev=>{
   removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',up)
   if(!ghost){if(ev.type==='pointerup')addAuto(s,b);return}
   ghost.remove()
   const sheet=[R,L].find(sh=>{if(!sh.offsetParent)return false;const r=sh.getBoundingClientRect();return ev.clientX>=r.left&&ev.clientX<=r.right&&ev.clientY>=r.top&&ev.clientY<=r.bottom})
   if(!sheet)return
   const [x,y]=local(sheet,ev.clientX,ev.clientY)
   add({...s,side:sheet===L?'L':'R',x:round(x),y:round(y),w:S.size(s.k),r:round((Math.random()-.5)*16)})
  }
  addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',up)
 }
 // The page that shows most on screen, then the spot on it farthest from text and stickers.
 function bestSide(){
  const seen=sh=>{if(!sh.offsetParent)return 0;const r=sh.getBoundingClientRect();return Math.max(0,Math.min(r.bottom,innerHeight-(tray?.offsetHeight||0))-Math.max(r.top,0))*Math.max(0,Math.min(r.right,innerWidth)-Math.max(r.left,0))}
  const a=seen(R),b=seen(L)
  if(Math.abs(a-b)<a*.15)return draft.filter(s=>s.side==='R').length<=draft.filter(s=>s.side==='L').length?'R':'L'
  return a>=b?'R':'L'
 }
 const busyText='.task,.ledger,h1,h2,h3,.note,textarea,input,.strip,.pager,.row,.mandala,.c-bouquet,.hero,.grid,.track,p'
 // Tries many places and keeps the one whose whole footprint covers the least text and the fewest
 // stickers, inside the part of the page that shows above the tray.
 function spot(side,w,k=''){
  const sheet=sheetOf(side),r=sheet.getBoundingClientRect(),others=draft.filter(s=>s.side===side)
  const bottom=innerHeight-(tray?.offsetHeight||0)
  const pw=w/100*r.width,ph=pw*({t:.24,w:.32,d:.6}[k[0]]||.9)
  let best=null,score=-1e9
  for(let n=0;n<140;n++){
   const x=8+Math.random()*84,y=5+Math.random()*90,px=r.left+x/100*r.width,py=r.top+y/100*r.height
   let sc=Math.min(400,...others.map(o=>Math.hypot((o.x-x)*r.width/100,(o.y-y)*r.height/100)-(o.w/100*r.width+pw)/2.6))
   const seen=py-ph/2>56&&py+ph/2<bottom&&px>0&&px<innerWidth
   if(seen){
    sc+=150
    for(const [dx,dy] of [[0,0],[-.4,-.4],[.4,-.4],[-.4,.4],[.4,.4],[0,-.45],[0,.45]]){
     const hit=document.elementsFromPoint(px+dx*pw,py+dy*ph).find(el=>!el.closest('.deco-layer'))
     if(hit&&hit.closest(busyText))sc-=dx||dy?140:420
    }
   }
   if(sc>score){score=sc;best=[x,y]}
  }
  return best
 }
 function addAuto(s,from){
  const side=bestSide(),w=S.size(s.k),[x,y]=spot(side,w,s.k)
  const item={...s,side,x:round(x),y:round(y),w,r:round((Math.random()-.5)*(s.k[0]==='t'?70:18))}
  change(()=>{draft.push(item);sel=draft.length-1})
  redraw()
  const el=elOf(sel)
  if(!el||calm())return
  if(from){
   // Fly from the tray to the page.
   const a=from.getBoundingClientRect(),b=el.getBoundingClientRect()
   el.animate([{transform:'translate('+(a.left+a.width/2-b.left-b.width/2)+'px,'+(a.top+a.height/2-b.top-b.height/2)+'px) scale(.45) rotate(-12deg)',opacity:.6},{transform:'translateY(-10px) scale(1.12)',opacity:1,offset:.75},{transform:'none'}],{duration:520,easing:'cubic-bezier(.3,.7,.3,1)'})
  }else drop(el)
 }
 function surprise(){
  const pick=a=>a[Math.floor(Math.random()*a.length)]
  const pool=cat=>S.catalog.find(c=>c[0]===cat)[2].map(e=>e[0])
  const plan=[pick(pool('tape')),pick(pool('flowers')),pick(pool('flowers')),pick(pool('things')),pick(pool('doodles')),pick(['p-stamp','p-photo','p-ticket','p-heart','w-chip','p-doily'])]
  plan.forEach((k,n)=>setTimeout(()=>{
   if(!editing)return
   const s={k,v:Math.floor(Math.random()*(S.info[k]?.variants||1))}
   if(k==='w-chip')s.t=pick(presets())
   addAuto(s)
  },n*170))
 }
 async function clear(){
  if(!draft.length)return
  if(!await ask(say('همهٔ برچسب‌های این صفحه برداشته شوند؟','Remove every sticker from this page?'),say('پاک کن','Clear'),true))return
  const els=[...document.querySelectorAll('.deco-layer .st')]
  els.forEach((el,i)=>calm()||el.animate([{transform:'none',opacity:1},{transform:'translateY(-30px) rotate('+(i%2?20:-20)+'deg) scale(.5)',opacity:0}],{duration:300,delay:i*25,fill:'forwards'}))
  setTimeout(()=>{change(()=>{draft=[];sel=-1});redraw()},calm()?0:300+els.length*25)
 }

 // ---- saving: a short pause after the last change, one action per page ----
 function scheduleSave(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>persist(draftKey,draft),650)}
 function persist(k,list){
  clearTimeout(saveTimer)
  if(!k)return
  if(gesture&&k===draftKey){saveTimer=setTimeout(()=>persist(draftKey,draft),400);return}
  const json=JSON.stringify(list.map(({k,side,x,y,w,r,f,v,t})=>({k,side,x,y,w,r:r||0,...(f?{f:1}:{}),...(v?{v}:{}),...(t?{t}:{})})))
  if(json===JSON.stringify(stored(k)))return
  if(busy){setTimeout(()=>persist(k,k===draftKey?draft:list),300);return}
  action('decor',[k,json])
 }
 function switchTo(k){
  persist(draftKey,clone(draft))
  draftKey=k;draft=clone(stored(k));history=[];sel=-1
  refreshTray()
 }

 // ---- opening and closing ----
 function open(){
  const k=keyNow()
  if(!k)return
  editing=true;draftKey=k;draft=clone(stored(k));history=[];sel=-1
  buildTray()
  bar=document.createElement('div');bar.className='deco-bar';bar.hidden=true
  bar.innerHTML=[['copy','⧉',say('تکثیر','Duplicate')],['front','⬆',say('جلو بیاور','Bring forward')],['back','⬇',say('عقب ببر','Send back')],['flip','⇋',say('برگردان','Flip')],['color','🎨',say('رنگ دیگر','Another colour')],['text','✎',say('متن','Text')],['del','🗑',say('حذف','Remove')]].map(([a,i,t])=>'<button type=button data-a="'+a+'" title="'+t+'" aria-label="'+t+'">'+i+'</button>').join('')
  bar.onclick=e=>{const b=e.target.closest('[data-a]');if(b)act(b.dataset.a)}
  document.body.append(bar)
  document.body.classList.add('decorating')
  render()
  if(!calm())tray.animate([{transform:'translateY(105%)'},{transform:'translateY(-6px)',offset:.8},{transform:'none'}],{duration:420,easing:'cubic-bezier(.2,.8,.3,1)'})
 }
 function close(skipRender){
  persist(draftKey,clone(draft))
  editing=false;sel=-1;draftKey=null;history=[]
  document.body.classList.remove('decorating')
  const t=tray;tray=null;bar?.remove();bar=null
  if(t){if(calm())t.remove();else t.animate([{transform:'none'},{transform:'translateY(105%)'}],{duration:260,easing:'ease-in'}).onfinish=()=>t.remove()}
  if(!skipRender)render()
  if(!calm())document.querySelectorAll('.deco-layer .st').forEach((el,i)=>el.animate([{transform:'scale(1.05)'},{transform:'scale(.97)'},{transform:'none'}],{duration:300,delay:i*30}))
 }
 function ensureFab(){
  if(fab)return
  fab=document.createElement('button')
  fab.type='button';fab.className='deco-fab';fab.hidden=true
  fab.onclick=open
  document.body.append(fab)
 }
 function labelFab(){if(fab)fab.innerHTML='<span class=fab-art>'+S.draw({k:'o-butterfly',v:0})+'</span><span>'+say('تزئین','Decorate')+'</span>',fab.title=page===1?say('این روز را تزئین کن','Decorate this day'):say('این هفته را تزئین کن','Decorate this week')}
 addEventListener('keydown',e=>{
  if(!editing||e.target.closest?.('input,textarea,select')||modal.open)return
  const s=draft[sel]
  if(e.key==='Escape'){e.preventDefault();sel>=0?select(-1):close();return}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();undo();return}
  if(!s)return
  const step=e.shiftKey?2:.5
  const keys={ArrowLeft:()=>s.x-=step,ArrowRight:()=>s.x+=step,ArrowUp:()=>s.y-=step,ArrowDown:()=>s.y+=step,'[':()=>s.r=(s.r||0)-5,']':()=>s.r=(s.r||0)+5,'+':()=>s.w=clamp(s.w*1.06,4,90),'=':()=>s.w=clamp(s.w*1.06,4,90),'-':()=>s.w=clamp(s.w/1.06,4,90)}
  if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();remove(sel);return}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='d'){e.preventDefault();act('copy');return}
  if(keys[e.key]){e.preventDefault();change(keys[e.key]);s.x=round(s.x);s.y=round(s.y);s.w=round(s.w);redraw()}
 })
 addEventListener('resize',()=>editing&&placeBar())
 addEventListener('scroll',()=>editing&&!gesture&&placeBar(),{passive:true})
 // A reward that has just been earned while the tray is open gets a little shine.
 function rewardsChanged(){
  if(!tray)return
  const now=rewardState()
  if(Object.keys(now).some(k=>now[k]&&!unlocked[k])){if(category!=='rewards')tray.querySelector('[data-c=rewards]')?.classList.add('fresh');else refreshTray()}
  Object.assign(unlocked,now)
 }
 return {mount:()=>{mount();labelFab();rewardsChanged()},open,close,own,get editing(){return editing}}
})()
