// Small moments of motion for every edition: a burst when a task is ticked, a stamp when a whole
// list is finished, the day marker gliding along the week, and the page settling in when it opens.
// Also the collage edition's scrapbook strip, which fills the empty end of the day page.
const Motion=(()=>{
 const calm=()=>document.body.classList.contains('off')||matchMedia('(prefers-reduced-motion:reduce)').matches
 const say=(fa,en)=>isEnglish()?en:fa
 let prev=null,lastView=''
 const viewKey=()=>page+'|'+start+'|'+(page<=1?selected:'')
 function before(){
  const picked=document.querySelector('.strip .picked')
  // A plain redraw (a tick, a save, a sync) must not replay the page's entrance animations,
  // and neither must a page that is about to turn: its contents turn with the paper.
  document.body.classList.toggle('settled-view',viewKey()===lastView||willTurn)
  // Looping motions carry on from the same moment instead of restarting with the new elements.
  const t=performance.now()/1000,b=document.body.style
  b.setProperty('--amb-sway',-(t%13)+'s');b.setProperty('--amb-flap',-(t%4.2)+'s');b.setProperty('--amb-tw',-(t%3.2)+'s')
  prev={turn:willTurn,done:new Map([...document.querySelectorAll('.task[data-id]')].map(el=>[el.dataset.id,el.classList.contains('done')])),view:lastView,page,ring:picked&&picked.getBoundingClientRect(),day:picked?.dataset.day}
 }
 function after(){
  const p=prev,view=viewKey()
  prev=null;lastView=view
  if(!p||calm())return
  const fresh=[...document.querySelectorAll('.task.done[data-id]')].filter(el=>p.done.get(el.dataset.id)===false)
  fresh.forEach(el=>el.classList.add('just-done'))
  fresh.forEach((el,i)=>setTimeout(()=>celebrate(el),i*90))
  for(const ledger of document.querySelectorAll('.ledger')){
   const rows=[...ledger.querySelectorAll('.task')]
   if(rows.length>1&&rows.every(t=>t.classList.contains('done'))&&rows.some(t=>fresh.includes(t)))setTimeout(()=>allDone(ledger),260)
  }
  const ring=document.querySelector('.strip .picked')
  if(p.turn)return
  if(p.ring&&ring&&p.page===page&&p.day!==ring.dataset.day)glide(p.ring,ring)
  if(p.view&&p.view!==view)enter()
 }

 // ---- particles in the edition's own shapes ----
 const shapes={
  petal:c=>'<path d="M0 -6C5 -3 5 3 0 6C-5 3 -5 -3 0 -6Z" fill="'+c+'"/>',
  leaf:c=>'<path d="M-6 4C-4 -4 2 -6 6 -6C6 0 2 6 -6 4Z" fill="'+c+'"/>',
  star:c=>'<path d="M0 -6L1.8 -1.8L6 -1.6L2.6 1.2L3.7 5.6L0 3L-3.7 5.6L-2.6 1.2L-6 -1.6L-1.8 -1.8Z" fill="'+c+'"/>',
  sparkle:c=>'<path d="M0 -6Q1 -1 6 0Q1 1 0 6Q-1 1 -6 0Q-1 -1 0 -6Z" fill="'+c+'"/>',
  diamond:c=>'<path d="M0 -6L4 0L0 6L-4 0Z" fill="'+c+'"/>',
  dot:c=>'<circle r="3.4" fill="'+c+'"/>',
  paper:c=>'<rect x="-5" y="-3" width="10" height="6" fill="'+c+'"/>',
  heart:c=>'<path d="M0 5C-6 1 -6 -4 -3 -5C-1 -5.6 0 -4 0 -3C0 -4 1 -5.6 3 -5C6 -4 6 1 0 5Z" fill="'+c+'"/>'
 }
 const kinds=[['petal','dot'],['sparkle','petal'],['leaf','petal'],['petal','petal','dot'],['diamond','sparkle'],['star','sparkle'],['paper','heart','dot','paper']]
 function particle(i){
  const set=kinds[theme]||kinds[0],c=colors[i%colors.length]||'#c9677f'
  return '<svg viewBox="-7 -7 14 14">'+shapes[set[i%set.length]](c)+'</svg>'
 }
 function layer(){
  const box=document.createElement('div')
  box.className='fx-layer';box.setAttribute('aria-hidden','true')
  document.body.append(box)
  return box
 }
 function burst(target,count=10,spread=46){
  if(!target)return
  const r=target.getBoundingClientRect(),box=layer()
  box.style.left=r.left+r.width/2+'px';box.style.top=r.top+r.height/2+'px'
  let left=count
  for(let i=0;i<count;i++){
   const p=document.createElement('i')
   p.innerHTML=particle(i)
   box.append(p)
   const a=Math.PI*2*i/count+Math.random()*.5,d=spread*(.6+Math.random()*.6),turn=(Math.random()-.5)*540
   p.animate([{transform:'translate(-50%,-50%) scale(.3)',opacity:1},{transform:'translate(calc(-50% + '+Math.cos(a)*d+'px),calc(-50% + '+Math.sin(a)*d+'px)) rotate('+turn+'deg) scale(1)',opacity:1,offset:.6},{transform:'translate(calc(-50% + '+Math.cos(a)*d*1.15+'px),calc(-50% + '+(Math.sin(a)*d*1.15+18)+'px)) rotate('+turn*1.3+'deg) scale(.7)',opacity:0}],{duration:760+Math.random()*240,easing:'cubic-bezier(.2,.7,.3,1)'}).onfinish=()=>{if(!--left)box.remove()}
  }
 }
 function celebrate(el){
  el.animate([{transform:'none'},{transform:'scale(1.03) translateY(-1px)'},{transform:'none'}],{duration:380,easing:'ease-out'})
  const tick=el.querySelector('.tick')
  tick?.animate([{transform:'scale(1)'},{transform:'scale(1.35) rotate(-8deg)'},{transform:'scale(.92)'},{transform:'none'}],{duration:420,easing:'ease-out'})
  burst(tick,pref.motion==='subtle'?6:11)
 }
 // Every task on the list is done: confetti over the page and a rubber stamp.
 function allDone(ledger){
  const sheet=ledger.closest('article')
  if(!sheet)return
  const r=sheet.getBoundingClientRect(),box=layer(),count=pref.motion==='subtle'?12:26
  box.style.left=r.left+'px';box.style.top=Math.max(0,r.top)+'px'
  let left=count
  for(let i=0;i<count;i++){
   const p=document.createElement('i')
   p.innerHTML=particle(i)
   box.append(p)
   const x=Math.random()*r.width,fall=Math.min(innerHeight,r.height)*(.55+Math.random()*.4),sway=(Math.random()-.5)*80
   p.style.left=x+'px'
   p.animate([{transform:'translate(0,-20px) rotate(0) scale(.8)',opacity:0},{opacity:1,offset:.12},{transform:'translate('+sway+'px,'+fall*.5+'px) rotate('+(Math.random()*360)+'deg) scale(1.1)',offset:.55},{transform:'translate('+(-sway*.4)+'px,'+fall+'px) rotate('+(Math.random()*720)+'deg) scale(.9)',opacity:0}],{duration:1500+Math.random()*900,delay:Math.random()*350,easing:'ease-in-out',fill:'backwards'}).onfinish=()=>{if(!--left)box.remove()}
  }
  const stamp=document.createElement('div')
  stamp.className='fx-stamp';stamp.setAttribute('aria-hidden','true')
  stamp.textContent='✓ '+say('همه انجام شد!','All done!')
  if(getComputedStyle(ledger).position==='static')ledger.style.position='relative'
  ledger.append(stamp)
  stamp.animate([{transform:'translate(-50%,-50%) rotate(-14deg) scale(2.2)',opacity:0},{transform:'translate(-50%,-50%) rotate(-9deg) scale(.94)',opacity:1,offset:.35},{transform:'translate(-50%,-50%) rotate(-9deg) scale(1)',opacity:1,offset:.45},{transform:'translate(-50%,-50%) rotate(-9deg) scale(1)',opacity:1,offset:.85},{transform:'translate(-50%,-50%) rotate(-9deg) scale(1.04)',opacity:0}],{duration:2100,easing:'ease-out'}).onfinish=()=>stamp.remove()
 }
 // The day marker slides from the old day to the new one.
 function glide(from,ring){
  const to=ring.getBoundingClientRect(),cs=getComputedStyle(ring),ghost=document.createElement('div')
  ghost.className='fx-ring'
  Object.assign(ghost.style,{left:to.left+'px',top:to.top+'px',width:to.width+'px',height:to.height+'px',background:cs.backgroundColor,outline:cs.outline,borderRadius:cs.borderRadius})
  document.body.append(ghost)
  ring.classList.add('ring-wait')
  const dx=from.left-to.left,dy=from.top-to.top
  ghost.animate([{transform:'translate('+dx+'px,'+dy+'px) scale(1)'},{transform:'translate('+dx*.45+'px,'+(dy*.45-6)+'px) scale(1.08,.92)',offset:.45},{transform:'none'}],{duration:340,easing:'cubic-bezier(.3,.7,.3,1)'}).onfinish=()=>{ghost.remove();ring.classList.remove('ring-wait')}
 }
 // A page that opens without a page turn (phone, or motion set to subtle) settles in piece by piece.
 function enter(){
  for(const sheet of [R,L]){
   [...sheet.children].filter(el=>!el.classList.contains('deco-layer')&&!el.classList.contains('c-corner')).slice(0,14).forEach((el,i)=>el.animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:340,delay:i*38,easing:'cubic-bezier(.2,.7,.3,1)',fill:'backwards'}))
  }
 }

 // ---- the collage edition's scrapbook pieces ----
 const quotes=[['یک قدم کوچک هم قدم است','Small steps still count'],['امروز را آرام زندگی کن','Live today gently'],['به خودت مهربان باش','Be kind to yourself'],['گل‌ها هم آهسته باز می‌شوند','Flowers bloom slowly too'],['نفس عمیق، شروعی دوباره','Deep breath, begin again'],['لحظه‌های کوچک، خاطره‌های بزرگ','Little moments, big memories'],['هر روز یک صفحهٔ تازه است','Every day is a fresh page'],['کمی شادی برای امروز','A little joy for today']]
 const piece=(s,w,r,extra='')=>'<span class=c-bit style="--w:'+w+'%;--r:'+r+'deg'+extra+'">'+Stickers.draw(s)+'</span>'
 function scrap(){
  if(theme!==6||pref.mode==='minimal'||typeof Stickers!=='object')return
  const dir=document.documentElement.dir
  // Decorations setting: 'balanced' is the strip below the day's tasks; 'full' adds a tape on the
  // facing page, a pen sparkle by the title and a busier strip; 'minimal' (handled above) shows none.
  const full=pref.mode==='full'
  if(full){
   L.insertAdjacentHTML('afterbegin','<div class="c-corner c-corner-b" aria-hidden=true>'+Stickers.draw({k:'t-stripe',v:5})+'</div>')
   for(const h of [R,L].map(s=>s.querySelector('.hero, :scope>.row'))) h?.insertAdjacentHTML('beforeend','<span class=c-doodle aria-hidden=true>'+Stickers.draw({k:'d-sparkle'})+'</span>')
  }
  if(page>1)return
  const r=Collage.rng('scrap'+selected),pick=a=>a[Math.floor(r()*a.length)]
  const [qfa,qen]=quotes[Math.floor(r()*quotes.length)],words=isEnglish()?qen:qfa
  const day=new Date(selected+'T00:00:00Z')
  const date=isEnglish()?day.toLocaleDateString('en',{timeZone:'UTC',day:'numeric',month:'short'}):fmt(selected,{day:'numeric',month:'short'})
  const extras=[
   ()=>piece({k:'p-photo',v:Math.floor(r()*3)},17,(r()*10-3).toFixed(1)),
   ()=>piece({k:'p-stamp',v:Math.floor(r()*4)},13,(r()*12-6).toFixed(1)),
   ()=>piece({k:'f-'+pick(Stickers.flowerKinds)},12,(r()*20-10).toFixed(1)),
   ()=>piece({k:'p-ticket',v:Math.floor(r()*4),t:date},24,(r()*8-4).toFixed(1)),
   ()=>piece({k:'o-butterfly',v:Math.floor(r()*5)},11,(r()*30-15).toFixed(1),';--lift:-26px'),
   ()=>piece({k:'o-heart',v:Math.floor(r()*5)},8,(r()*20-10).toFixed(1),';--lift:-12px')
  ]
  const order=extras.map((f,i)=>[r(),f]).sort((a,b)=>a[0]-b[0]).slice(0,full?5:3).map(x=>x[1])
  const note=piece({k:'p-note',v:Math.floor(r()*5),t:words},34,(r()*6-3).toFixed(1)).replace(/<\/span>$/,'<span class=c-bit-tape>'+Stickers.draw({k:'t-gingham',v:Math.floor(r()*6)})+'</span></span>')
  R.insertAdjacentHTML('beforeend','<div class=c-scrap aria-hidden=true dir="'+dir+'">'+note+order.map(f=>f()).join('')+'</div>')
 }
 return {before,after,scrap,burst}
})()
