// Collage edition art: cut-paper flowers, gingham bouquet, envelope, polaroid, butterfly and
// ransom-note titles. Drawn as SVG from a seed, so every item keeps the same shape between renders.
const Collage=(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
 function hash(s){let h=2166136261;for(const c of String(s)){h^=c.codePointAt(0);h=Math.imul(h,16777619)}return h>>>0}
 function rng(seed){let a=hash(seed)||1;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
 const pick=(r,a)=>a[Math.floor(r()*a.length)]
 const n=x=>(+x).toFixed(1)
 let uidCount=0

 // ---- flowers, drawn around (0,0) ----
 const species=[
  {name:'peony',colors:['#f3c6cf','#e79aac','#c9677f']},
  {name:'hydrangea',colors:['#b9b4e3','#8f86cf','#6b62b0']},
  {name:'daisy',colors:['#fffaf0','#f2d27a','#c79a3c']},
  {name:'anemone',colors:['#f6e7ea','#d9879c','#3d2531']},
  {name:'tulip',colors:['#e86f86','#c4425e','#8e2340']},
  {name:'ranunculus',colors:['#f7cfb7','#eba184','#c96a4d']}
 ]
 const byName=Object.fromEntries(species.map((s,i)=>[s.name,i]))
 function ring(count,rx,ry,ty,fill,turn=0){
  let s='<g fill="'+fill+'">'
  for(let k=0;k<count;k++)s+='<ellipse transform="rotate('+n(turn+360*k/count)+')" cy="'+ty+'" rx="'+rx+'" ry="'+ry+'"/>'
  return s+'</g>'
 }
 function flowerArt(kind,seed,tint){
  const r=rng(seed),sp=species[kind%species.length],[a,b,c]=tint?[tint,tint,'#5a2a3a']:sp.colors,t=r()*40
  switch(sp.name){
   case 'peony':return ring(8,12,15,-12,a,t)+ring(7,10,12,-8,b,t+20)+ring(6,7,8,-4,c,t+8)+'<circle r="4" fill="'+c+'"/>'
   case 'hydrangea':{let s='';for(let k=0;k<11;k++){const ang=k*2.4+r(),d=Math.sqrt(k)*6.2;s+='<g transform="translate('+n(Math.cos(ang)*d)+' '+n(Math.sin(ang)*d)+') rotate('+n(r()*90)+')">'+ring(4,3.4,4.6,-4,k%3?a:b)+'<circle r="1.3" fill="'+c+'"/></g>'}return s}
   case 'daisy':return ring(14,3.6,13,-12,a,t)+'<circle r="7" fill="'+b+'"/><circle r="4" fill="'+c+'" opacity=".55"/>'
   case 'anemone':return ring(6,11,14,-11,a,t)+ring(6,6,8,-7,b,t+30)+'<circle r="6" fill="'+c+'"/>'+[0,1,2,3,4,5,6,7].map(k=>'<circle r="1.2" fill="'+c+'" cx="'+n(Math.cos(k*.785)*9)+'" cy="'+n(Math.sin(k*.785)*9)+'"/>').join('')
   case 'tulip':return '<path fill="'+b+'" d="M-13 -2 Q-15 -20 -7 -26 L0 -16 L7 -26 Q15 -20 13 -2 Q0 12 -13 -2Z"/><path fill="'+a+'" d="M-7 -1 Q-9 -20 0 -28 Q9 -20 7 -1 Q0 6 -7 -1Z"/><path fill="'+c+'" opacity=".35" d="M-2 -4 Q0 -20 2 -4Z"/>'
   default:{let s='';for(let k=4;k>0;k--)s+='<circle r="'+(k*4+1)+'" fill="'+[c,b,a,b][k-1]+'"/><circle r="'+(k*4-1)+'" fill="'+a+'" opacity=".55" cy="-1"/>';return s}
  }
 }
 const leaf=(x,y,rot,s,dark)=>'<path class=c-leaf transform="translate('+n(x)+' '+n(y)+') rotate('+n(rot)+') scale('+n(s)+')" fill="'+(dark?'#5f7a55':'#8aa27a')+'" d="M0 0 Q10 -14 0 -38 Q-10 -14 0 0Z"/>'

 // ---- bouquet ----
 // Every item owns one fixed place on a sunflower spiral, decided only by its position in the
 // list. Ticking an item opens the bud in its own place, so the rest of the bouquet stays put.
 // When the list outgrows the cone, the whole posy shrinks to fit, and settle() animates it.
 const golden=2.39996323,spacing=17
 const place=i=>{const r=spacing*Math.sqrt(i+.35),a=i*golden;return [r*Math.cos(a),r*Math.sin(a)*.8]}
 const budArt=kind=>{const c=species[kind%species.length].colors[1]
  return '<path class=c-bud d="M0 -17 Q10 -6 0 7 Q-10 -6 0 -17Z" fill="'+c+'" opacity=".9"/><path class=c-bud d="M0 -11 Q7 -2 0 7 Q-7 -2 0 -11Z" fill="#cfe0c4"/><path d="M-6 3 Q0 11 6 3" fill="#8aa27a"/>'}
 function pose(item,i){
  const [x,y]=place(i),r=rng(item.seed),rot=(r()-.5)*50,s=.86+r()*.26
  return 'translate('+n(x)+'px,'+n(y)+'px) rotate('+n(item.open?rot:rot*.35)+'deg) scale('+(item.open?n(s):'.8')+')'
 }
 const fitScale=count=>Math.min(1.08,118/(spacing*Math.sqrt(Math.max(count,1)+.35)+22)).toFixed(3)
 // Each piece has its own stem, drawn in a layer behind every head. It leaves the bottom of
 // the head and bends down into the cone, so no bud floats in the air.
 const stemPath=(x,y,fit)=>{const ty=118/fit,tx=x*.16
  return 'M'+n(tx)+' '+n(ty)+' Q'+n(x*.8)+' '+n((y+ty)*.5)+' '+n(x)+' '+n(y+4)}
 // items: [{k,kind,seed,open,tint}] in list order; open items are flowers, the rest buds.
 function bouquet(items,o={}){
  const uid='c'+(++uidCount),shown=items.slice(0,400)
  const pieces=shown.map((f,i)=>'<g class="c-piece'+(f.open?' c-bloom':'')+'" data-k="'+esc(f.k??i)+'" data-state="'+(f.open?'open':'bud')+'" data-kind="'+((f.kind|0)%species.length)+'" style="transform:'+pose(f,i)+'"><g class=c-cut style="--d:'+Math.min(i,18)*40+'ms">'+(f.open?flowerArt(f.kind,f.seed,f.tint):budArt(f.kind))+'</g></g>')
  const fit=fitScale(shown.length),at='transform:translate(200px,188px) scale('+fit+')'
  const stems=shown.map((f,i)=>{const [x,y]=place(i);return '<path class=c-stem data-k="'+esc(f.k??i)+'" pathLength="1" d="'+stemPath(x,y,+fit)+'"/>'}).join('')
  return '<svg class="c-bouquet '+(o.cls||'')+'"'+(o.key?' data-key="'+esc(o.key)+'"':'')+' viewBox="'+(o.crop?'40 20 320 520':'0 0 400 540')+'" role=img aria-label="'+esc(o.label||'')+'">'+
   '<defs><pattern id="gg'+uid+'" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(8)"><rect width="18" height="18" fill="#f6e6ea"/><rect width="9" height="18" fill="#b5536f" opacity=".32"/><rect width="18" height="9" fill="#b5536f" opacity=".32"/></pattern></defs>'+
   '<g class=c-paper>'+
   '<g>'+leaf(120,250,-48,1.3,1)+leaf(282,248,46,1.3)+leaf(150,232,-20,1.1)+leaf(250,230,22,1.15,1)+leaf(200,236,0,1.2)+leaf(96,206,-70,1)+leaf(306,204,68,1,1)+'</g>'+
   '<g class=c-stems fill="none" stroke="#6f8a62" stroke-width="2.4" stroke-linecap="round" style="'+at+'">'+stems+'</g>'+
   // The centre is drawn last so it sits on top, like the first stem placed in a real posy.
   '<g class=c-group style="'+at+'">'+pieces.reverse().join('')+'</g>'+
   '<path d="M98 262 L302 262 L208 520 Q200 530 192 520Z" fill="url(#gg'+uid+')" stroke="#fffaf5" stroke-width="4" stroke-linejoin="round"/>'+
   '<path d="M98 262 L302 262 L262 300 Q200 286 98 262Z" fill="#f9eef1" stroke="#fffaf5" stroke-width="3" opacity=".92"/>'+
   '<path d="M150 360 Q200 380 248 356" fill="none" stroke="#7b2443" stroke-width="5" stroke-linecap="round"/><path d="M200 368 l-26 40 M200 368 l22 44" stroke="#7b2443" stroke-width="4" stroke-linecap="round"/>'+
   (o.tag?'<g transform="translate(200 452) rotate(-4)"><rect x="-46" y="-22" width="92" height="40" fill="#fffaf2" stroke="#b5536f" stroke-width="1.5"/><text text-anchor="middle" y="9" font-size="24" font-family="vazirmatn" fill="#3b2730">'+esc(o.tag)+'</text></g>':'')+
   '</g></svg>'
 }

 // ---- single pieces for hero corners, stickers and page edges ----
 function single(kind,seed){
  return '<svg viewBox="-40 -50 80 100" class=c-single><g class=c-paper>'+leaf(-4,30,-35,1,1)+leaf(6,30,30,.9)+
   '<path d="M0 46 Q-2 20 0 6" stroke="#6f8a62" stroke-width="2.6" fill="none"/>'+
   '<g transform="translate(0 -6) scale(1.35)"><g class=c-cut>'+flowerArt(kind,seed)+'</g></g></g></svg>'
 }
 function envelope(){
  return '<svg viewBox="0 0 240 150" class=c-envelope><g class=c-paper><rect x="6" y="10" width="228" height="134" rx="6" fill="#e7b6c2" stroke="#fffaf5" stroke-width="4"/>'+
   '<path d="M8 142 L120 76 L232 142" fill="none" stroke="#cf94a5" stroke-width="2"/><path d="M8 12 L120 92 L232 12Z" fill="#efc6d0" stroke="#d79eaf" stroke-width="2"/>'+
   '<g transform="translate(120 88)"><circle r="17" fill="#8e2340"/><circle r="12" fill="none" stroke="#5f1129" stroke-width="2" opacity=".6"/><path d="M-5 -2 Q0 -9 5 -2 Q0 6 -5 -2Z" fill="#b33e5e"/></g></g></svg>'
 }
 function polaroid(seed,fixed){
  const r=rng(seed),scene=fixed||pick(r,['sea','dusk','field']),id='p'+(++uidCount)
  const art={
   sea:'<rect width="80" height="80" fill="#9ec9e2"/><rect y="37" width="80" height="15" fill="#4f8fb3"/><rect y="52" width="80" height="28" fill="#e8d6b4"/><path d="M0 50 q5 -3 10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0 t10 0" stroke="#fff" fill="none" stroke-width="1.5" opacity=".8"/>',
   dusk:'<defs><linearGradient id="'+id+'" x2="0" y2="1"><stop offset="0" stop-color="#e7a3b6"/><stop offset="1" stop-color="#f4c7a8"/></linearGradient></defs><rect width="80" height="80" fill="url(#'+id+')"/><circle cx="40" cy="50" r="11" fill="#ffe3b0"/><rect y="52" width="80" height="28" fill="#8b5a74"/>',
   field:'<rect width="80" height="80" fill="#cfdcc4"/><circle cx="24" cy="32" r="12" fill="#f3c6cf"/><circle cx="52" cy="44" r="15" fill="#e79aac"/><circle cx="36" cy="62" r="10" fill="#b9b4e3"/>'
  }[scene]
  return '<svg viewBox="0 0 100 118" class=c-polaroid><g class=c-paper><rect width="100" height="118" fill="#fffdf8"/><svg x="10" y="10" width="80" height="80" viewBox="0 0 80 80">'+art+'</svg></g></svg>'
 }
 function butterfly(seed){
  const r=rng(seed),[a,b]=pick(r,[['#e79aac','#b5536f'],['#b9b4e3','#6b62b0'],['#f2d27a','#c79a3c']])
  return '<svg viewBox="-30 -26 60 52" class=c-butterfly><g class=c-paper>'+
   '<path d="M0 0 C-8 -24 -30 -22 -24 -6 C-20 2 -8 2 0 0Z" fill="'+a+'"/><path d="M0 0 C8 -24 30 -22 24 -6 C20 2 8 2 0 0Z" fill="'+a+'"/>'+
   '<path d="M0 2 C-6 14 -20 20 -18 8 C-16 2 -6 2 0 2Z" fill="'+b+'"/><path d="M0 2 C6 14 20 20 18 8 C16 2 6 2 0 2Z" fill="'+b+'"/>'+
   '<rect x="-1.4" y="-10" width="2.8" height="20" rx="1.4" fill="#3b2730"/></g></svg>'
 }

 // Named art used by the edition tables in book.js: 'c:peony', 'c:bouquet', 'c:envelope'...
 function art(name,w=90,cls=''){
  const [kind,seed='x']=name.split('#')
  let svg
  if(kind==='bouquet')svg=bouquet(species.slice(0,5).flatMap((_,i)=>[{kind:i,seed:'deco'+i,open:true},{kind:(i+2)%6,seed:'deco2'+i,open:true}]),{crop:true})
  else if(kind==='envelope')svg=envelope()
  else if(kind==='polaroid')svg=polaroid(seed+cls)
  else if(kind==='butterfly')svg=butterfly(seed+cls)
  else svg=single(byName[kind]??0,kind+seed)
  return '<i aria-hidden=true class="art collage-art c-'+kind+' '+cls+'" style="--w:'+w+'px">'+svg+'</i>'
 }

 // Ransom-note title. Persian words stay whole so their letters keep joining; digit groups
 // get a chip per digit inside a left-to-right run.
 function ransom(text,seed){
  const r=rng(seed||text),looks=[['#f7f1e8','#3b2730','serif'],['#6e1f3c','#fbeff2','ruqaa'],['#e7b6c2','#4a1f30','vazir'],['#3b2730','#f5e9dd','serif'],['#efd5da','#6e1f3c','ganj'],['#fffaf2','#a3122a','patrick'],['#d8c3a5','#3b2730','vazir']]
  let i=0
  const chip=c=>{const [bg,fg,font]=pick(r,looks);return '<span class="chip f-'+font+'" style="--bg:'+bg+';--fg:'+fg+';--tilt:'+n((r()-.5)*8)+'deg;--lift:'+n((r()-.5)*4)+'px;--i:'+(i++)+'">'+esc(c)+'</span>'}
  return '<span class=ransom aria-hidden=true>'+String(text).split(/\s+/).filter(Boolean).map(w=>/^[0-9۰-۹٠-٩]{1,4}[،,]?$/.test(w)?'<span class=word dir=ltr>'+[...w].map(chip).join('')+'</span>':chip(w)).join('')+'</span>'
 }

 // ---- moving between renders ----
 // The planner rebuilds each page from data. capture() remembers where every flower stood;
 // settle() then slides each one from its old place to its new one, opens new buds with a
 // small burst of petals, folds removed flowers away, and eases the posy to its new size.
 const calm=()=>document.body.classList.contains('off')||matchMedia('(prefers-reduced-motion:reduce)').matches
 const ease='cubic-bezier(.25,.8,.25,1)'
 function capture(root=document){
  const shot=new Map()
  for(const svg of root.querySelectorAll('svg.c-bouquet[data-key]')){
   const items=new Map()
   for(const el of svg.querySelectorAll('.c-piece'))items.set(el.dataset.k,{pose:el.style.transform,state:el.dataset.state,node:el})
   const stems=new Map([...svg.querySelectorAll('.c-stem')].map(el=>[el.dataset.k,el]))
   shot.set(svg.dataset.key,{group:svg.querySelector('.c-group')?.style.transform,items,stems})
  }
  return shot
 }
 function burst(group,pose,kind){
  const colors=species[kind%species.length].colors,host=document.createElementNS('http://www.w3.org/2000/svg','g')
  host.style.transform=pose.replace(/rotate\([^)]*\)\s*scale\([^)]*\)/,'')
  host.innerHTML=Array.from({length:7},(_,k)=>'<ellipse rx="3.2" ry="5.4" fill="'+colors[k%3]+'" stroke="#fffaf5" stroke-width="1"/>').join('')
  group.append(host)
  ;[...host.children].forEach((p,k)=>{const a=k/7*Math.PI*2+.4,d=30+(k%3)*9
   p.animate([{transform:'rotate(0deg) translate(0,0) scale(.4)',opacity:1},{transform:'translate('+n(Math.cos(a)*d)+'px,'+n(Math.sin(a)*d-12)+'px) rotate('+(k*70)+'deg) scale(1)',opacity:0}],{duration:900+k*40,easing:'cubic-bezier(.2,.7,.4,1)',fill:'forwards'})})
  setTimeout(()=>host.remove(),1300)
 }
 function settle(shot,root=document){
  for(const svg of root.querySelectorAll('svg.c-bouquet[data-key]')){
   const old=shot?.get(svg.dataset.key)
   if(!old)continue
   svg.classList.add('settled')
   if(calm())continue
   const group=svg.querySelector('.c-group'),seen=new Set()
   const layer=svg.querySelector('.c-stems')
   if(old.group&&old.group!==group.style.transform)for(const g of [group,layer])g?.animate([{transform:old.group},{transform:group.style.transform}],{duration:800,easing:ease})
   // Stems bend to their new place, grow up out of the cone, or wilt away.
   for(const el of svg.querySelectorAll('.c-stem')){
    const was=old.stems?.get(el.dataset.k),d=el.getAttribute('d')
    if(!was)el.animate([{strokeDasharray:1,strokeDashoffset:1},{strokeDasharray:1,strokeDashoffset:0}],{duration:700,easing:ease})
    else if(was.getAttribute('d')!==d)el.animate([{d:'path("'+was.getAttribute('d')+'")'},{d:'path("'+d+'")'}],{duration:800,easing:ease})
   }
   if(layer)for(const [k,was] of old.stems||[])if(!svg.querySelector('.c-stem[data-k="'+CSS.escape(k)+'"]')){
    const ghost=was.cloneNode(true)
    layer.prepend(ghost)
    ghost.animate([{opacity:1},{opacity:0}],{duration:520,easing:'ease-in',fill:'forwards'}).onfinish=()=>ghost.remove()
   }
   for(const el of svg.querySelectorAll('.c-piece')){
    const was=old.items.get(el.dataset.k),cut=el.querySelector('.c-cut')
    seen.add(el.dataset.k)
    if(!was){cut.animate([{transform:'scale(0)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:650,easing:'cubic-bezier(.2,1.4,.4,1)'});continue}
    if(was.pose!==el.style.transform)el.animate([{transform:was.pose},{transform:el.style.transform}],{duration:800,easing:ease})
    if(was.state===el.dataset.state)continue
    // The old bud or flower stays a moment longer and folds away under the new piece.
    const ghost=was.node.cloneNode(true)
    ghost.style.transform=was.pose
    el.before(ghost)
    ghost.querySelector('.c-cut').animate([{transform:'scale(1)',opacity:1},{transform:'scale(.2)',opacity:0}],{duration:420,easing:'ease-in',fill:'forwards'}).onfinish=()=>ghost.remove()
    if(el.dataset.state==='open'){
     cut.animate([{transform:'scale(.15) rotate(-70deg)',opacity:0},{transform:'scale(1.18) rotate(6deg)',opacity:1,offset:.6},{transform:'scale(1) rotate(0deg)',opacity:1}],{duration:950,delay:160,easing:'cubic-bezier(.3,1.2,.4,1)',fill:'backwards'})
     burst(group,el.style.transform,+el.dataset.kind||0)
    }else cut.animate([{transform:'scale(.3)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:520,delay:200,easing:ease,fill:'backwards'})
   }
   for(const [k,was] of old.items)if(!seen.has(k)){
    const ghost=was.node.cloneNode(true)
    group.prepend(ghost)
    ghost.animate([{transform:was.pose,opacity:1},{transform:was.pose+' translateY(26px) scale(.2)',opacity:0}],{duration:520,easing:'ease-in',fill:'forwards'}).onfinish=()=>ghost.remove()
   }
  }
 }

 return {esc,rng,hash,species,bouquet,art,ransom,flowerArt,envelope,capture,settle,single,polaroid,butterfly}
})()
