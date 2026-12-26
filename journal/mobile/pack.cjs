const fs=require('fs'),path=require('path')
process.chdir(__dirname)
const read=f=>fs.readFileSync('../'+f,'utf8').replaceAll('\r','')
const includeDigi=process.env.PLANNER_INCLUDE_DIGI==='1'
if(includeDigi){
 for(const font of ['digipaeez.ttf','diginegare.ttf','digiravi.ttf'])fs.accessSync('../assets/fonts/'+font,fs.constants.R_OK)
}
const out='android/app/src/main/assets/public/'
fs.mkdirSync(out,{recursive:true})
fs.rmSync(out+'assets',{recursive:true,force:true})
// The Digi fonts carry a personal-use licence, so a shared build leaves them out.
fs.cpSync('../assets',out+'assets',{recursive:true,filter:f=>includeDigi||!path.basename(f).startsWith('digi')})
const storage=read('storage.cjs')
const phone=fs.readFileSync('phone.js','utf8')+'\n'+fs.readFileSync('interface.js','utf8')
const app=read('actions.cjs').replace(/^const \{tasks[^\n]+/,'const {tasks,date,shift,idx,checkSlot}=plannerRules').replace(/^const uid=.*$/m,'').replace('module.exports=apply','return apply')
const code='const apply=(()=>{'+app+'})()\n'+storage.slice(storage.indexOf('const record='),storage.indexOf('function seed(')).replace("require('./schedule.js')",'plannerRules')+'\n'+read('replica.js')+'\n'+phone
const html=read('planner.html').replace('/*RULES*/',()=>read('schedule.js')).replace(/if\(location.hash\)[\s\S]*?function toast/,()=>code+'\nfunction toast').replace(/async function pairing[\s\S]*?<\/script>/,'</script>').replace("let selected=today()<'2026-12-21'?'2026-12-21':today()","let selected=today()").replace('<meta charset=', '<head><meta charset=').replace('<body>','</head><body>').replace('<input id=title','<input id=title')
fs.writeFileSync(out+'index.html',html)
let book=read('assets/book.js')
 .replace("$('mobile').hidden=$('quit').hidden=!db.pc","$('mobile').hidden=false;$('quit').hidden=true;connection()")
 .replace(/^ +\$\('tabs'\)\.innerHTML=.*$/m,' phoneTabs()')
 .replace(/^ +\$\('tabs'\)\.children.*scrollIntoView.*$/m,'')
 .replace(' decorateSpread()\n',' phoneExtras()\n decorateSpread()\n')
if(!includeDigi)book=book.replace(",'digipaeez','diginegare','digiravi'",",'ganj','arefruqaa','ganj'").replace(/,8:tr\('دیجی[^}]+/,'')
if(!book.includes(' phoneTabs()')||!book.includes(' phoneExtras()'))throw Error('Missing mobile hooks')
fs.writeFileSync(out+'assets/book.js',book)
if(!includeDigi)fs.writeFileSync(out+'assets/book.css',fs.readFileSync(out+'assets/book.css','utf8').replace(/^@font-face\{font-family:digi.*$/gm,''))
fs.appendFileSync(out+'assets/book.css','\n'+fs.readFileSync('interface.css','utf8'))
fs.appendFileSync(out+'assets/book.css','\nbody{padding-top:env(safe-area-inset-top);padding-bottom:max(24px,env(safe-area-inset-bottom))}#mobile{font-size:13px;color:var(--ink);border:1px solid var(--line);padding:4px 8px}header{gap:5px}')
new Function(html.split('<script>')[1].split('</script>')[0])


