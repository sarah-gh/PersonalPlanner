const {app,BrowserWindow}=require('electron'),fs=require('fs'),path=require('path')
const root=path.resolve(__dirname,'../../mobile/android/app/src/main/res'),dir=path.resolve(__dirname,'../../docs/proofs')
app.setPath('userData',fs.mkdtempSync(path.join(require('os').tmpdir(),'widget-preview-')))
const read=n=>fs.readFileSync(path.join(root,n+'.xml'),'utf8')
const attr=(tag,name)=>tag.match(new RegExp('android:'+name+'="([^"]+)"'))[1]
const px=(t,n)=>parseFloat(attr(t,n))
const shape=read('drawable/paper'),stroke=shape.match(/<stroke[^>]+/)[0]
const font=fs.readFileSync(path.resolve(__dirname,'../assets/fonts/vazirmatn.ttf')).toString('base64')
app.whenReady().then(async()=>{
 const w=new BrowserWindow({width:1080,height:510,useContentSize:true,frame:false,show:false,webPreferences:{backgroundThrottling:false}})
 const wc=w.webContents
 for(const [name,en,done,count,rows] of [
 ['fa',false,2,5,['○  10:00   تمرین زبان انگلیسی','○  14:30   مطالعه','○  18:00   مشترک · خرید هفتگی']],
 ['en',true,2,5,['○  10:00   English practice','○  14:30   Reading','○  18:00   Shared · Grocery shopping']],
 ['done',false,5,5,['کارهای امروز تمام شدند']],
 ['empty',false,0,0,['برای امروز کاری ثبت نشده']]]){
 const xml=read('layout/today'+(en?'_en':'')),[title,tasks]=xml.match(/<TextView[^>]+/g),bar=xml.match(/<ProgressBar[^>]+/)[0]
 const html=`<!DOCTYPE html><meta charset=utf-8><style>
 @font-face{font-family:Vazir;src:url(data:font/ttf;base64,${font});font-weight:100 900}
 body{margin:0;background:transparent}
 main{font-family:Arial,Vazir,sans-serif;white-space:pre;box-sizing:border-box;height:170px;width:360px;transform-origin:top left;transform:scale(3);background:${attr(shape,'color')};border:${px(stroke,'width')}px solid ${attr(stroke,'color')};border-radius:${px(shape,'radius')}px;padding:${px(xml,'padding')}px;direction:${attr(xml,'layoutDirection')}}
 header{color:${attr(title,'textColor')};font-size:${px(title,'textSize')}px;font-weight:700;line-height:24px;text-align:${attr(title,'gravity')}}
 section{height:${px(bar,'layout_height')}px;display:flex;align-items:center}
 div{height:4px;background:${attr(bar,'progressBackgroundTint')};width:100%}
 i{display:block;height:100%;background:${attr(bar,'progressTint')};width:${100*done/Math.max(count,1)}%}
 article{color:${attr(tasks,'textColor')};font-size:${px(tasks,'textSize')}px;line-height:${px(tasks,'textSize')*1.35+px(tasks,'lineSpacingExtra')}px;text-align:${attr(tasks,'gravity')}}
 </style><main><header>${en?'Monday, December 21':'دوشنبه، ۲۱ دسامبر'}   ·   ${done} / ${count}</header><section><div><i></i></div></section><article>${rows.join('\n')}</article></main>`
 await w.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent(html))
 await wc.executeJavaScript('document.fonts.ready.then(()=>true)')
 await new Promise(r=>setTimeout(r,250))
 const img=await wc.capturePage(undefined,{stayHidden:true,stayAwake:true})
 fs.writeFileSync(path.join(dir,'widget-'+name+'.png'),img.resize({width:720}).toPNG())
 }
 app.exit(0)
}).catch(e=>{console.error(e);app.exit(1)})
