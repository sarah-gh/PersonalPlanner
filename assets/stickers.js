// Scrapbook sticker sheet: every sticker is drawn as SVG from its kind, a colour variant and,
// for paper and word stickers, the user's own text. Nothing is an image file, so the stickers
// stay crisp at any size and work offline on the phone too.
const Stickers=(()=>{
 const n=x=>(+x).toFixed(1)
 let uid=0
 const id=()=>'st'+(++uid)
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
 const persian=s=>/[\u0600-\u06FF]/.test(s)
 const hand=s=>persian(s)?'vazirmatn, ganj, sans-serif':'caveat, patrickhand, cursive'
 const svg=(w,h,body,cls='')=>'<svg viewBox="0 0 '+w+' '+h+'" class="'+cls+'" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>'
 // Width of a line of text, measured once per font so word stickers fit their words.
 const ctx=document.createElement('canvas').getContext('2d')
 function measure(s,size,font){ctx.font=size+'px '+font;return ctx.measureText(s).width||s.length*size*.55}
 function wrap(s,max,size,font){
  const words=String(s).split(/\s+/).filter(Boolean),lines=[]
  let line=''
  for(const w of words){const next=line?line+' '+w:w;if(line&&measure(next,size,font)>max){lines.push(line);line=w}else line=next}
  if(line)lines.push(line)
  return lines.slice(0,5)
 }
 function textBlock(s,cx,cy,max,size,fill,font=hand(s)){
  if(!s)return ''
  const lines=wrap(s,max,size,font),h=size*1.25,top=cy-(lines.length-1)*h/2
  return '<text text-anchor="middle" font-family="'+font+'" font-size="'+size+'" fill="'+fill+'"'+(persian(s)?' direction="rtl"':'')+'>'+lines.map((l,i)=>'<tspan x="'+cx+'" y="'+n(top+i*h+size*.35)+'">'+esc(l)+'</tspan>').join('')+'</text>'
 }
 function rand(seed){return Collage.rng(seed)}
 // Rough paper edge: a rectangle whose sides wobble like torn paper.
 function torn(w,h,seed,edges='tb',amp=3.2){
  const r=rand(seed),pts=[]
  const side=(x0,y0,x1,y1,rough)=>{const steps=rough?14:1;for(let i=0;i<steps;i++){const t=i/steps;pts.push([x0+(x1-x0)*t+(rough&&y0===y1?0:rough?(r()-.5)*amp*2:0),y0+(y1-y0)*t+(rough&&y0===y1?(r()-.5)*amp*2:0)])}}
  side(amp,amp,w-amp,amp,edges.includes('t'));side(w-amp,amp,w-amp,h-amp,edges.includes('r'));side(w-amp,h-amp,amp,h-amp,edges.includes('b'));side(amp,h-amp,amp,amp,edges.includes('l'))
  return 'M'+pts.map(p=>n(p[0])+' '+n(p[1])).join(' L')+'Z'
 }

 // ---- washi tape ----
 const tapeColors=[['#f3c6cf','#c9677f'],['#cfdcc4','#6f8a62'],['#d9d2f0','#6b62b0'],['#f6dfb0','#c79a3c'],['#e8c3a8','#a85d3b'],['#f0d7dc','#6e1f3c']]
 function tape(kind,v){
  const [light,dark]=tapeColors[v%tapeColors.length],p=id(),w=150,h=34,teeth=8
  let edge='M0 0 H'+w
  for(let i=1;i<=teeth;i++)edge+=' L'+n(w-(i%2?3.4:0))+' '+n(h*i/teeth)
  edge+=' H0'
  for(let i=teeth-1;i>=0;i--)edge+=' L'+n(i%2?3.4:0)+' '+n(h*i/teeth)
  const pattern={
   gingham:'<rect width="12" height="12" fill="#fffaf6"/><rect width="6" height="12" fill="'+dark+'" opacity=".38"/><rect width="12" height="6" fill="'+dark+'" opacity=".38"/>',
   stripe:'<rect width="12" height="12" fill="'+light+'"/><rect width="5" height="12" fill="'+dark+'" opacity=".55"/>',
   dots:'<rect width="12" height="12" fill="'+light+'"/><circle cx="3" cy="3" r="1.7" fill="#fffaf6"/><circle cx="9" cy="9" r="1.7" fill="#fffaf6"/>',
   floral:'<rect width="18" height="18" fill="'+light+'"/><g fill="#fffaf6"><circle cx="5" cy="4" r="1.6"/><circle cx="7.6" cy="5.6" r="1.6"/><circle cx="6.6" cy="8.4" r="1.6"/><circle cx="3.6" cy="8.4" r="1.6"/><circle cx="2.6" cy="5.6" r="1.6"/></g><circle cx="5" cy="6.6" r="1.1" fill="'+dark+'"/><circle cx="14" cy="14" r="1.3" fill="'+dark+'" opacity=".5"/>',
   plain:'<rect width="12" height="12" fill="'+light+'"/><path d="M0 3H12M0 9H12" stroke="#fff" stroke-opacity=".18"/>'
  }[kind]
  const size=kind==='floral'?18:12,turn=kind==='stripe'?' patternTransform="rotate(45)"':''
  return svg(w,h,'<defs><pattern id="'+p+'" width="'+size+'" height="'+size+'" patternUnits="userSpaceOnUse"'+turn+'>'+pattern+'</pattern></defs><path d="'+edge+'" fill="url(#'+p+')" opacity=".9"/><path d="'+edge+'" fill="none" stroke="#fff" stroke-opacity=".35"/><rect x="4" y="2" width="'+(w-8)+'" height="5" fill="#fff" opacity=".16"/>','st-tape')
 }
 function lace(v){
  const w=150,h=30,c=['#fffaf4','#f6e3e6','#efe6d6'][v%3]
  let top='M0 7',bottom=''
  for(let x=0;x<w;x+=10)top+=' q5 -7 10 0'
  for(let x=w;x>0;x-=10)bottom+=' q-5 7 -10 0'
  const holes=Array.from({length:15},(_,i)=>'<circle cx="'+(5+i*10)+'" cy="15" r="2.1"/>').join('')
  return svg(w,h,'<path d="'+top+' V23'+bottom+'Z" fill="'+c+'" opacity=".95"/><g fill="none" stroke="#d9c2bb" stroke-width=".9">'+holes+'<path d="M0 9.5H150M0 20.5H150" stroke-dasharray="2 2"/></g>','st-tape')
 }

 // ---- paper pieces ----
 const paperTints=['#fbf5ea','#f7e3e7','#e9efe1','#ece7f6','#f6ead2']
 const inkFor=v=>['#4a2f38','#6e1f3c','#3f5536','#4c4380','#7a5322'][v%5]
 function note(v,t,seed){
  const w=170,h=124,c=paperTints[v%paperTints.length]
  return svg(w,h,'<path d="'+torn(w,h,seed+'n','tb')+'" fill="'+c+'"/><g stroke="#b5536f" stroke-opacity=".14">'+[34,56,78,100].map(y=>'<path d="M14 '+y+'H'+(w-14)+'"/>').join('')+'</g>'+textBlock(t,w/2,h/2+2,w-34,19,inkFor(v)),'st-paper')
 }
 function lined(v,t,seed){
  const w=150,h=170
  const holes=Array.from({length:7},(_,i)=>'<circle cx="11" cy="'+(18+i*22)+'" r="4" fill="#e8ddd2"/>').join('')
  return svg(w,h,'<path d="'+torn(w,h,seed+'l','l',2.4)+'" fill="#fffdf8"/><g stroke="#8fb3d4" stroke-opacity=".5">'+Array.from({length:7},(_,i)=>'<path d="M22 '+(34+i*20)+'H144"/>').join('')+'</g><path d="M34 6V166" stroke="#d98a96" stroke-opacity=".6"/>'+holes+textBlock(t,88,h/2+8,100,17,inkFor(v)),'st-paper')
 }
 function grid(v,t,seed){
  const w=150,h=150,c=['#fffdf8','#f4f7f1','#fbf3f4'][v%3],p=id()
  return svg(w,h,'<defs><pattern id="'+p+'" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M12 0V12H0" fill="none" stroke="#9bb3c9" stroke-opacity=".45" stroke-width=".8"/></pattern></defs><path d="'+torn(w,h,seed+'g','rb',2.6)+'" fill="'+c+'"/><path d="'+torn(w,h,seed+'g','rb',2.6)+'" fill="url(#'+p+')"/>'+textBlock(t,w/2,h/2,w-30,18,inkFor(v+1)),'st-paper')
 }
 function heartNote(v,t){
  const w=150,h=136,c=['#f3c6cf','#f7e3e7','#e7b6c2','#fffaf2'][v%4]
  return svg(w,h,'<path d="M75 130 C20 92 4 66 6 40 C8 16 28 4 48 6 C62 8 71 18 75 28 C79 18 88 8 102 6 C122 4 142 16 144 40 C146 66 130 92 75 130Z" fill="'+c+'"/>'+textBlock(t,75,58,92,17,'#6e1f3c'),'st-paper')
 }
 function ticket(v,t){
  const w=180,h=78,[bg,ink]=[['#f0d7dc','#6e1f3c'],['#dfe8d6','#3f5536'],['#f6ead2','#7a5322'],['#e3def3','#4c4380']][v%4]
  const body='M0 0H'+w+'V30A9 9 0 0 0 '+w+' 48V'+h+'H0V48A9 9 0 0 0 0 30Z'
  const big=t||'♡'
  return svg(w,h,'<path d="'+body+'" fill="'+bg+'"/><path d="M6 6H'+(w-6)+'V'+(h-6)+'H6Z" fill="none" stroke="'+ink+'" stroke-opacity=".35" stroke-dasharray="3 2"/><path d="M132 4V74" stroke="'+ink+'" stroke-opacity=".45" stroke-dasharray="2 3"/>'+
   '<text x="66" y="22" text-anchor="middle" font-family="vazirmatn, sans-serif" font-size="9" letter-spacing="2" fill="'+ink+'" opacity=".7">ADMIT ONE</text>'+textBlock(big,66,47,108,persian(big)?18:22,ink)+
   '<text x="156" y="44" text-anchor="middle" font-family="caveat, cursive" font-size="20" fill="'+ink+'" transform="rotate(-90 156 40)">No.'+(17+v*23)+'</text>','st-paper')
 }
 function stamp(v){
  const w=92,h=112,m=id(),[bg,frame]=[['#f3c6cf','#b5536f'],['#cfdcc4','#6f8a62'],['#d9d2f0','#6b62b0'],['#f6dfb0','#c79a3c']][v%4]
  let holes=''
  for(let x=4;x<=w;x+=8)holes+='<circle cx="'+x+'" cy="0" r="3.2"/><circle cx="'+x+'" cy="'+h+'" r="3.2"/>'
  for(let y=4;y<=h;y+=8)holes+='<circle cx="0" cy="'+y+'" r="3.2"/><circle cx="'+w+'" cy="'+y+'" r="3.2"/>'
  return svg(w,h,'<defs><mask id="'+m+'"><rect width="'+w+'" height="'+h+'" fill="#fff"/><g fill="#000">'+holes+'</g></mask></defs><g mask="url(#'+m+')"><rect width="'+w+'" height="'+h+'" fill="#fffdf8"/><rect x="9" y="9" width="'+(w-18)+'" height="'+(h-28)+'" fill="'+bg+'"/><g transform="translate(46 50) scale(1.05)">'+Collage.flowerArt(v%6,'stamp'+v)+'</g><text x="'+(w-14)+'" y="'+(h-8)+'" text-anchor="end" font-family="caveat, cursive" font-size="15" fill="'+frame+'">25</text><path d="M12 '+(h-14)+'h30" stroke="'+frame+'" stroke-width="1.4"/></g>','st-paper')
 }
 function tag(v,t){
  const w=150,h=86,c=['#d8b98f','#f0d7dc','#fffaf2','#cfdcc4'][v%4]
  return svg(w,h,'<path d="M-2 40 C14 28 18 52 36 44" fill="none" stroke="#8e6a4a" stroke-width="1.6"/><path d="M34 22 L54 6 H144 V80 H54 L34 64Z" fill="'+c+'"/><circle cx="52" cy="43" r="6" fill="#fffaf2" stroke="#8e6a4a" stroke-opacity=".5"/>'+textBlock(t,100,44,76,17,'#4a2f38'),'st-paper')
 }
 function doily(v){
  const r0=60,c=['#fffdf9','#fbeef1','#f1ecdd'][v%3],teeth=28
  let edge=''
  for(let i=0;i<teeth;i++){const a=i/teeth*Math.PI*2,b=(i+.5)/teeth*Math.PI*2,c2=(i+1)/teeth*Math.PI*2;edge+=(i?'':'M'+n(64+Math.cos(a)*r0)+' '+n(64+Math.sin(a)*r0))+' Q'+n(64+Math.cos(b)*(r0+7))+' '+n(64+Math.sin(b)*(r0+7))+' '+n(64+Math.cos(c2)*r0)+' '+n(64+Math.sin(c2)*r0)}
  const holes=Array.from({length:18},(_,i)=>{const a=i/18*Math.PI*2;return '<circle cx="'+n(64+Math.cos(a)*48)+'" cy="'+n(64+Math.sin(a)*48)+'" r="3"/>'}).join('')+Array.from({length:10},(_,i)=>{const a=i/10*Math.PI*2;return '<ellipse transform="rotate('+(i*36)+' 64 64)" cx="64" cy="36" rx="3" ry="7"/>'}).join('')
  return svg(128,128,'<path d="'+edge+'Z" fill="'+c+'"/><g fill="none" stroke="#d9c2bb" stroke-width="1">'+holes+'<circle cx="64" cy="64" r="16"/><circle cx="64" cy="64" r="40" stroke-dasharray="2 3"/></g>','st-paper')
 }
 function polaroid(v,t){
  const scene=['dusk','sea','field'][v%3]
  const inner=Collage.polaroid('stp'+v,scene).replace('<svg viewBox="0 0 100 118" class=c-polaroid>','').replace(/<\/svg>$/,'')
  return svg(100,118,inner+(t?textBlock(t,50,104,86,persian(t)?10:13,'#4a2f38'):''),'st-photo')
 }

 // ---- little objects, cut out with a white border ----
 const warm=[['#e86f86','#b33e5e'],['#f2d27a','#c79a3c'],['#b9b4e3','#6b62b0'],['#9fc39a','#5d7f55'],['#f3c6cf','#c9677f']]
 const objects={
  butterfly:v=>Collage.butterfly('b'+['a','q','c','x','m'][v%5]),
  bow:v=>{const [a,b]=warm[v%5];return svg(120,90,'<path d="M60 40 C40 10 8 8 10 32 C12 56 42 52 60 40Z" fill="'+a+'"/><path d="M60 40 C80 10 112 8 110 32 C108 56 78 52 60 40Z" fill="'+a+'"/><path d="M56 44 L36 86 L46 80 L52 88 L60 46Z M64 44 L84 86 L74 80 L68 88 L60 46Z" fill="'+b+'"/><path d="M60 40 C46 26 26 22 22 32" fill="none" stroke="'+b+'" stroke-opacity=".5" stroke-width="2"/><path d="M60 40 C74 26 94 22 98 32" fill="none" stroke="'+b+'" stroke-opacity=".5" stroke-width="2"/><ellipse cx="60" cy="41" rx="9" ry="10" fill="'+b+'"/>','st-cut')},
  heart:v=>{const [a,b]=warm[v%5];return svg(100,90,'<path d="M50 86 C14 60 2 42 4 24 C6 8 20 2 32 4 C42 6 48 13 50 20 C52 13 58 6 68 4 C80 2 94 8 96 24 C98 42 86 60 50 86Z" fill="'+a+'"/><path d="M50 86 C70 70 88 54 92 34 C84 56 66 72 50 86Z" fill="'+b+'" opacity=".45"/><ellipse cx="28" cy="24" rx="9" ry="5" transform="rotate(-30 28 24)" fill="#fff" opacity=".45"/>','st-cut')},
  star:v=>{const [a,b]=[['#f2d27a','#c79a3c'],['#f3c6cf','#c9677f'],['#b9b4e3','#6b62b0'],['#fffaf0','#c79a3c']][v%4];return svg(100,96,'<path d="M50 4 L62 36 L96 37 L69 58 L79 92 L50 72 L21 92 L31 58 L4 37 L38 36Z" fill="'+a+'" stroke="'+b+'" stroke-width="2.4" stroke-linejoin="round"/><path d="M50 18 L56 38" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"/>','st-cut')},
  cherry:()=>svg(100,100,'<path d="M30 70 C34 40 50 20 64 8 M70 72 C66 46 64 26 64 8" fill="none" stroke="#6f8a62" stroke-width="3" stroke-linecap="round"/><path d="M64 8 C74 2 92 6 94 18 C80 22 70 18 64 8Z" fill="#8aa27a"/><circle cx="28" cy="76" r="18" fill="#c4425e"/><circle cx="72" cy="78" r="18" fill="#a3122a"/><circle cx="22" cy="70" r="5" fill="#fff" opacity=".5"/><circle cx="66" cy="72" r="5" fill="#fff" opacity=".5"/>','st-cut'),
  cup:v=>{const c=['#f3c6cf','#cfdcc4','#d9d2f0','#fffaf2'][v%4];return svg(120,100,'<path d="M42 30 Q44 18 52 12 M60 30 Q62 18 70 12" fill="none" stroke="#b9a7a0" stroke-width="2.4" stroke-linecap="round" opacity=".7"/><ellipse cx="58" cy="88" rx="48" ry="9" fill="#fffaf2" stroke="#d9c2bb" stroke-width="1.5"/><path d="M22 40 H94 C94 64 82 82 58 82 C34 82 22 64 22 40Z" fill="'+c+'" stroke="#b5536f" stroke-opacity=".5" stroke-width="1.5"/><path d="M94 48 C110 46 112 66 92 66" fill="none" stroke="'+c+'" stroke-width="6"/><ellipse cx="58" cy="40" rx="36" ry="6" fill="#a7735a"/><circle cx="46" cy="60" r="4" fill="#fff" opacity=".7"/><circle cx="58" cy="64" r="4" fill="#fff" opacity=".7"/><circle cx="70" cy="60" r="4" fill="#fff" opacity=".7"/>','st-cut')},
  moon:v=>{const c=['#f6dfb0','#fffaf0','#d9d2f0'][v%3];return svg(90,100,'<path d="M60 6 C24 10 8 44 18 70 C28 94 62 102 84 84 C54 86 34 64 38 40 C40 24 48 12 60 6Z" fill="'+c+'" stroke="#c79a3c" stroke-opacity=".6" stroke-width="2"/><circle cx="34" cy="62" r="4" fill="#c79a3c" opacity=".25"/><circle cx="28" cy="44" r="2.6" fill="#c79a3c" opacity=".25"/>','st-cut')},
  sun:()=>{const rays=Array.from({length:12},(_,i)=>'<path transform="rotate('+i*30+' 50 50)" d="M50 2 L56 18 H44Z" fill="#f2b35e"/>').join('');return svg(100,100,rays+'<circle cx="50" cy="50" r="28" fill="#f6d27a"/><circle cx="41" cy="46" r="2.4" fill="#7a5322"/><circle cx="59" cy="46" r="2.4" fill="#7a5322"/><path d="M42 57 Q50 64 58 57" fill="none" stroke="#7a5322" stroke-width="2" stroke-linecap="round"/><circle cx="36" cy="55" r="4" fill="#e79aac" opacity=".55"/><circle cx="64" cy="55" r="4" fill="#e79aac" opacity=".55"/>','st-cut')},
  cloud:v=>{const c=['#fffdf9','#e3eef7','#f7e3e7'][v%3];return svg(130,80,'<path d="M24 70 C6 70 4 46 22 42 C20 22 46 14 56 30 C62 10 96 10 98 34 C118 30 128 52 114 64 C110 70 104 70 100 70Z" fill="'+c+'" stroke="#c9d6e2" stroke-width="2"/>','st-cut')},
  strawberry:()=>svg(90,104,'<path d="M45 26 C20 22 6 40 10 58 C14 78 32 98 45 100 C58 98 76 78 80 58 C84 40 70 22 45 26Z" fill="#e2445c"/>'+[[30,46],[45,40],[60,46],[24,62],[38,58],[52,58],[66,62],[34,76],[48,74],[60,78],[44,88]].map(([x,y])=>'<ellipse cx="'+x+'" cy="'+y+'" rx="1.6" ry="2.4" fill="#ffe3a6"/>').join('')+'<path d="M45 30 L30 18 L40 22 L45 8 L50 22 L60 18Z" fill="#6f8a62"/>','st-cut'),
  key:()=>svg(140,60,'<circle cx="26" cy="30" r="20" fill="none" stroke="#c79a3c" stroke-width="7"/><circle cx="26" cy="30" r="7" fill="none" stroke="#c79a3c" stroke-width="3"/><path d="M46 30 H130 M108 30 V46 M120 30 V42" fill="none" stroke="#c79a3c" stroke-width="7" stroke-linecap="round"/>','st-cut'),
  leaf:v=>{const c=['#8aa27a','#a5b69b','#6f8a62'][v%3];return svg(80,130,'<path d="M40 126 C38 90 40 50 42 8" fill="none" stroke="#5d7f55" stroke-width="2.4"/>'+[20,40,60,80,100].map((y,i)=>'<path transform="translate(41 '+y+') rotate('+(i%2?40:-40)+')" d="M0 0 C-6 -16 -6 -26 0 -34 C6 -26 6 -16 0 0Z" fill="'+c+'"/>').join(''),'st-cut')},
  clip:()=>svg(40,110,'<path d="M14 30 V86 C14 100 32 100 32 86 V20 C32 4 6 4 6 20 V90 C6 112 38 112 38 90 V34" fill="none" stroke="#a9a3a6" stroke-width="3.6" stroke-linecap="round"/>','st-metal'),
  pin:v=>{const c=['#c4425e','#6b62b0','#c79a3c','#6f8a62'][v%4];return svg(70,90,'<path d="M35 46 L33 88" stroke="#8d8790" stroke-width="2.6" stroke-linecap="round"/><ellipse cx="35" cy="44" rx="20" ry="7" fill="'+c+'" opacity=".85"/><path d="M24 40 C24 22 26 14 35 14 C44 14 46 22 46 40Z" fill="'+c+'"/><circle cx="35" cy="16" r="15" fill="'+c+'"/><circle cx="30" cy="11" r="4.5" fill="#fff" opacity=".45"/>','st-cut')}
 }

 // ---- doodles: pen lines in the page's ink colour ----
 const doodles={
  sparkle:()=>svg(110,90,'<g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"><path d="M40 8 Q44 36 70 40 Q44 44 40 72 Q36 44 10 40 Q36 36 40 8Z"/><path d="M84 52 Q86 64 98 66 Q86 68 84 80 Q82 68 70 66 Q82 64 84 52Z"/><path d="M86 10 V26 M78 18 H94"/></g>'),
  swirl:()=>svg(110,110,'<path d="M55 56 C55 50 64 50 64 58 C64 68 48 70 46 58 C43 42 66 36 74 52 C84 72 58 88 42 78 C20 64 30 30 56 28 C86 26 100 56 90 80" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>'),
  arrow:()=>svg(150,70,'<g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 50 C30 14 56 64 78 36 C92 18 108 26 136 30"/><path d="M122 18 L138 30 L120 42"/></g>'),
  hearts:()=>{const h=(x,y,s)=>'<path transform="translate('+x+' '+y+') scale('+s+')" d="M0 12 C-10 4 -12 -4 -6 -8 C-3 -10 0 -8 0 -4 C0 -8 3 -10 6 -8 C12 -4 10 4 0 12Z"/>';return svg(120,70,'<g fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round">'+h(22,38,1.6)+h(60,22,1.1)+h(94,40,1.9)+'</g>')},
  underline:()=>svg(170,36,'<path d="M6 20 C30 8 44 30 66 18 S104 6 120 20 S150 28 164 14 M30 28 C70 24 110 30 150 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'),
  loop:()=>svg(150,90,'<path d="M128 22 C110 6 40 6 18 30 C2 48 20 80 72 82 C120 84 146 64 140 40 C134 18 94 10 70 12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'),
  flower:()=>svg(100,120,'<g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">'+Array.from({length:6},(_,i)=>'<ellipse transform="rotate('+i*60+' 50 42)" cx="50" cy="24" rx="9" ry="16"/>').join('')+'<circle cx="50" cy="42" r="7"/><path d="M50 58 C48 80 52 96 50 116 M50 92 C40 80 28 82 24 88 C34 96 44 96 50 92"/></g>'),
  stars:()=>{const s=(x,y,k)=>'<path transform="translate('+x+' '+y+') scale('+k+')" d="M0 -10 L3 -3 L10 -3 L4 2 L6 10 L0 5 L-6 10 L-4 2 L-10 -3 L-3 -3Z"/>';return svg(130,80,'<g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">'+s(20,26,1.5)+s(62,54,1)+s(100,22,1.8)+s(112,64,.8)+'</g>')},
  xo:()=>svg(150,50,'<text x="75" y="36" text-anchor="middle" font-family="caveat, cursive" font-size="40" fill="currentColor">x o x o</text>')
 }

 // ---- word chips, cut from magazines ----
 const chipLooks=[['#f7f1e8','#3b2730'],['#6e1f3c','#fbeff2'],['#e7b6c2','#4a1f30'],['#3b2730','#f5e9dd'],['#efd5da','#6e1f3c'],['#fffaf2','#a3122a'],['#d8c3a5','#3b2730'],['#cfdcc4','#3f5536']]
 const chipFonts=['georgia, serif','vazirmatn, sans-serif','caveat, cursive','ganj, serif','patrickhand, sans-serif']
 function chip(v,t){
  const s=t||'today',[bg,fg]=chipLooks[v%chipLooks.length],font=persian(s)?['vazirmatn, sans-serif','ganj, serif','arefruqaa, serif'][v%3]:chipFonts[v%chipFonts.length],size=26
  const w=Math.max(54,Math.ceil(measure(s,size,font))+28),h=46
  return svg(w,h,'<path d="'+torn(w,h,'c'+s+v,'tblr',1.6)+'" fill="'+bg+'"/>'+'<text x="'+w/2+'" y="31" text-anchor="middle" font-family="'+font+'" font-size="'+size+'" fill="'+fg+'"'+(persian(s)?' direction="rtl"':'')+'>'+esc(s)+'</text>','st-chip')
 }
 // Each word, or each letter of a Latin word, on its own scrap.
 function ransom(v,t){
  const s=t||'hello',r=rand('r'+s+v),parts=persian(s)?s.split(/\s+/).filter(Boolean):[...s.replace(/\s+/g,' ')]
  let x=4,body=''
  // Persian reads right to left, so its first word goes on the right.
  for(const p of persian(s)?[...parts].reverse():parts){
   if(p===' '){x+=10;continue}
   const [bg,fg]=chipLooks[Math.floor(r()*chipLooks.length)],font=persian(p)?['vazirmatn, sans-serif','ganj, serif'][Math.floor(r()*2)]:chipFonts[Math.floor(r()*chipFonts.length)],size=persian(p)?24:22+Math.floor(r()*10)
   const w=Math.ceil(measure(p,size,font))+14,h=44,tilt=n((r()-.5)*12),dy=n((r()-.5)*6)
   body+='<g transform="translate('+x+' '+(6+ +dy)+') rotate('+tilt+' '+w/2+' '+h/2+')"><rect width="'+w+'" height="'+h+'" fill="'+bg+'"/><text x="'+w/2+'" y="30" text-anchor="middle" font-family="'+font+'" font-size="'+size+'" fill="'+fg+'"'+(persian(p)?' direction="rtl"':'')+'>'+esc(p)+'</text></g>'
   x+=w+4
  }
  return svg(x+4,58,body,'st-chip')
 }

 // ---- rewards, earned by finishing the page's tasks ----
 function medal(v,t){
  return svg(100,140,'<path d="M30 6 L48 60 L34 64 Z" fill="#c9677f"/><path d="M70 6 L52 60 L66 64 Z" fill="#6e1f3c"/><path d="M30 6 L44 6 L56 52 L48 60Z" fill="#e79aac"/><path d="M70 6 L56 6 L44 52 L52 60Z" fill="#9b3b5a"/><circle cx="50" cy="92" r="38" fill="#f2d27a" stroke="#c79a3c" stroke-width="4"/><circle cx="50" cy="92" r="28" fill="none" stroke="#c79a3c" stroke-width="1.6" stroke-dasharray="3 3"/>'+textBlock(t||'★',50,93,50,persian(t||'')?15:20,'#7a5322'),'st-cut st-reward')
 }
 function gold(v,t){
  return svg(140,134,'<path d="M70 4 L88 48 L136 50 L98 80 L112 128 L70 100 L28 128 L42 80 L4 50 L52 48Z" fill="#f6d27a" stroke="#c79a3c" stroke-width="3.4" stroke-linejoin="round"/><path d="M70 22 L82 52 L114 54 L90 74 L98 106 L70 88 L42 106 L50 74 L26 54 L58 52Z" fill="#fbe7a6"/>'+textBlock(t||'★',70,72,64,persian(t||'')?15:19,'#7a5322'),'st-cut st-reward')
 }
 function seal(v,t){
  const r=rand('seal'+v),pts=Array.from({length:18},(_,i)=>{const a=i/18*Math.PI*2,d=44+r()*8;return n(60+Math.cos(a)*d)+' '+n(60+Math.sin(a)*d)})
  return svg(120,120,'<path d="M'+pts.join(' L')+'Z" fill="#8e2340" stroke="#6e1f3c" stroke-width="3" stroke-linejoin="round"/><circle cx="60" cy="60" r="32" fill="none" stroke="#5f1129" stroke-width="3" opacity=".6"/><path d="M60 78 C40 64 36 54 40 46 C44 38 56 40 60 48 C64 40 76 38 80 46 C84 54 80 64 60 78Z" fill="#b33e5e"/><ellipse cx="44" cy="36" rx="10" ry="5" fill="#fff" opacity=".18" transform="rotate(-30 44 36)"/>'+(t?textBlock(t,60,104,90,11,'#fbeff2'):''),'st-cut st-reward')
 }

 // ---- the sheet ----
 const flowerKinds=['peony','hydrangea','daisy','anemone','tulip','ranunculus']
 const catalog=[
  ['flowers','گل‌ها',[...flowerKinds.map(f=>['f-'+f,1]),['f-bouquet',1],['f-leaf',3]]],
  ['tape','نوار چسب',[['t-gingham',6],['t-stripe',6],['t-dots',6],['t-floral',6],['t-plain',6],['t-lace',3]]],
  ['paper','کاغذ',[['p-note',5,'text'],['p-lined',5,'text'],['p-grid',3,'text'],['p-heart',4,'text'],['p-tag',4,'text'],['p-ticket',4,'text'],['p-stamp',4],['p-photo',3,'text'],['p-envelope',1],['p-doily',3]]],
  ['things','اشیا',[['o-butterfly',5],['o-bow',5],['o-heart',5],['o-star',4],['o-cherry',1],['o-cup',4],['o-moon',3],['o-sun',1],['o-cloud',3],['o-strawberry',1],['o-key',1],['o-leaf',3],['o-clip',1],['o-pin',4]]],
  ['words','کلمات',[['w-chip',8,'text'],['w-ransom',6,'text']]],
  ['doodles','خط‌خطی',Object.keys(doodles).map(k=>['d-'+k,1])],
  ['rewards','جایزه‌ها',[['r-medal',1,'text'],['r-gold',1,'text'],['r-seal',1,'text']]]
 ]
 const info=Object.fromEntries(catalog.flatMap(([cat,,items])=>items.map(([k,variants,text])=>[k,{cat,variants,text:!!text}])))
 function draw(s){
  const [kind,name]=s.k.split('-'),v=s.v|0,t=s.t||''
  switch(kind){
   case 'f':
    if(name==='bouquet')return Collage.art('bouquet',100).replace(/^<i[^>]*>/,'').replace(/<\/i>$/,'')
    if(name==='leaf')return objects.leaf(v)
    return Collage.single(Math.max(0,flowerKinds.indexOf(name)),'st'+name+v)
   case 't':return name==='lace'?lace(v):tape(name,v)
   case 'p':return ({note,lined,grid,heart:heartNote,tag,ticket,stamp,photo:polaroid,doily}[name]||(()=>Collage.envelope()))(v,t,'p'+v+t)
   case 'o':return (objects[name]||objects.heart)(v)
   case 'w':return name==='ransom'?ransom(v,t):chip(v,t)
   case 'd':return (doodles[name]||doodles.sparkle)()
   case 'r':return ({medal,gold,seal}[name]||gold)(v,t)
  }
  return ''
 }
 // Natural width of each kind as a share of the page, before the user resizes it.
 function size(k){
  const kind=k[0]
  if(kind==='t')return 30
  if(kind==='w')return 22
  if(kind==='d')return 18
  if(k==='p-photo'||k==='p-stamp')return 18
  if(kind==='p')return 26
  if(kind==='r')return 18
  if(k==='f-bouquet')return 30
  return 16
 }
 return {catalog,info,draw,size,esc,flowerKinds}
})()
