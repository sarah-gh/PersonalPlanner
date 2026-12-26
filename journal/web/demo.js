// GitHub Pages demo: stands in for the desktop server. The notebook lives in this browser's
// localStorage and starts from demo.json, moved forward so its weeks line up with today.
const offline=replica(plannerRules,apply,validateTask)
const demoKey='planner-journal-demo-v2'
let localState
const uid=()=>crypto.randomUUID?crypto.randomUUID():[4,2,2,2,6].map(n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,'0')).join('')).join('-')
async function demoState(){
 try{const saved=localStorage.getItem(demoKey);if(saved)return JSON.parse(saved)}catch{}
 const r=await fetch('demo.json',{cache:'no-cache'})
 if(!r.ok)throw Error(tr('ذخیره انجام نشد'))
 const {base,state}=await r.json()
 // Shift every date by whole weeks so weekdays (and the Sunday letters) stay valid.
 const now=today(),monday=plannerRules.shift(now,-plannerRules.idx(now))
 const weeks=Math.round((Date.parse(monday)-Date.parse(base))/604800000)
 const moved=JSON.stringify(state).replace(/\b(\d{4}-\d\d-\d\d)(?=[T"_])/g,s=>plannerRules.shift(s,weeks*7))
 return JSON.parse(moved)
}
async function api(url,payload){
 if(!localState)localState=await demoState()
 if(url==='state')return {...offline.view(localState),rev:localState.rev}
 if(url!=='save'&&url!=='action')throw Error(isEnglish()?'Not available in the online demo':'در نسخهٔ نمایشی در دسترس نیست')
 if(payload.rev!==localState.rev)throw Error(tr('دوباره تلاش کن'))
 const m={...payload,uid:uid(),at:new Date().toISOString(),op:url==='save'?'save':payload.op}
 m.prev=offline.before(localState,m)
 const state=JSON.parse(JSON.stringify(localState))
 try{offline.run(state,m)}catch(e){throw Error(e.message==='unsupported'?(isEnglish()?'Not available in the online demo':'در نسخهٔ نمایشی در دسترس نیست'):tr('زمان و تداخل یا وضعیت کار را بررسی کن'))}
 state.rev=(state.rev||0)+1
 localState=state
 try{localStorage.setItem(demoKey,JSON.stringify(state))}catch{}
 return {}
}
function demoLabel(){
 const en=isEnglish()
 const get=$('demoGet'),reset=$('demoReset')
 if(get){get.textContent=en?'Download the app':'دانلود اپ';get.title=en?'Android, Windows and Linux builds':'نسخه‌های اندروید، ویندوز و لینوکس'}
 if(reset){reset.textContent=en?'Reset demo':'بازنشانی';reset.title=en?'Bring back the sample notebook':'برگرداندن دفتر نمونه'}
 return '● '+(en?'Online demo · saved in this browser':'نسخهٔ نمایشی · ذخیره در همین مرورگر')
}
async function resetDemo(){
 if(!await ask(isEnglish()?'Erase your changes and bring back the sample notebook?':'تغییرهایت پاک شود و دفتر نمونه برگردد؟'))return
 localStorage.removeItem(demoKey);location.reload()
}
