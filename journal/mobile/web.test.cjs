const {app,BrowserWindow}=require('electron'),fs=require('fs'),http=require('http'),path=require('path'),assert=require('assert/strict')
app.setPath('userData',fs.mkdtempSync(path.join(require('os').tmpdir(),'planner-android-test-')))
const root=path.resolve(__dirname,'android/app/src/main/assets/public')
function finish(err){fs.writeFileSync(path.join(__dirname,'tooling/web-test.txt'),err?String(err.stack):'PASS');app.exit(err?1:0)}
setTimeout(()=>finish(Error('timeout')),17000)
app.whenReady().then(()=>{
 const server=http.createServer((req,res)=>{
 const f=path.resolve(root,'.'+(req.url==='/'?'/index.html':req.url))
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404).end();return}
 if(req.url==='/'){
 res.setHeader('Content-Type','text/html;charset=utf-8')
 res.end(fs.readFileSync(f,'utf8').replace('<head>',`<head><script>
 let sample={version:0,conflicts:[],pending:0}
 window.Capacitor={Plugins:{Notebook:{request:async m=>{
 if(['host','leave','join'].includes(m.op)){
  sample.state??=m.initial
  sample.groupMode=m.op==='leave'?'':'peer'
  sample.state.preferences.roomId=sample.groupMode?'testroom':''
  sample.version++
 }
 if(m.op==='put'){sample.state=m.state;sample.version++;sample.pending++;window.lastChange=m.change}
 return JSON.parse(JSON.stringify(sample))
 }}}}
 </script>`))
 }else res.end(fs.readFileSync(f))
 }).listen(39237,'127.0.0.1',async()=>{
 try{
 const w=new BrowserWindow({show:false,width:390,height:850,webPreferences:{backgroundThrottling:false}})
 const js=s=>w.webContents.executeJavaScript(s)
 await w.loadURL('http://127.0.0.1:39237/')
 await new Promise(r=>setTimeout(r,900))
 assert.equal(await js('!!db'),true)
 await js("edit();$('floating').click();$('title').value='تمرین 日本語';modal.firstChild.requestSubmit()")
 await new Promise(r=>setTimeout(r,300))
 assert.equal(await js("tasks(selected)[0].title"),'تمرین 日本語')
 await js("document.querySelector('.tick').click()")
 await new Promise(r=>setTimeout(r,300))
 assert(await js("tasks(selected)[0].done"))
 await js("awaitable=action('language',[selected,'sample'])")
 assert.equal(await js("db.notes.language.length"),1)
 await js("tab(1);rateDay(document.querySelectorAll('.feelings button')[3])")
 assert.equal(await js("ratings('personal').get(selected)?.mood"),4)
 await js("tab(12)")
 assert.equal(await js("document.querySelectorAll('button.dayline').length"),7)
 await js("mobile()")
 assert(await js("modal.open&&!!$('scan')"))
 await js("modal.close();tab(10);phoneGroup();$('hostGroup').click()")
 await new Promise(r=>setTimeout(r,300))
 assert.equal(await js("db.roomId"),'testroom')
 assert(await js("!!$('showInvite') && !!$('leaveGroup')"))
 await js("modal.close();newTodo();$('what').value='group';$('kind').value='event';$('kind').onchange();$('hour').value='07:30';modal.firstChild.requestSubmit()")
 await new Promise(r=>setTimeout(r,300))
 assert.equal(await js("tasks(selected).filter(t=>t.shared).length"),1)
 await js("document.querySelector('.task .tick').click()")
 await new Promise(r=>setTimeout(r,300))
 assert(await js("tasks(selected).find(t=>t.shared).done"))
 await js("document.querySelector('.todo-edit').click();$('what').value='updated';$('kind').value='none';$('kind').onchange();modal.firstChild.requestSubmit()")
 await new Promise(r=>setTimeout(r,350))
 assert.equal(await js("tasks(selected).filter(t=>t.shared).length"),0)
 assert(await js("Object.values(db.lists.testroom).some(t=>t.title==='updated'&&t.done&&!t.day)"))
 await js("document.querySelector('.todo-edit').click();$('kind').value='event';$('kind').onchange();$('hour').value='13:15';modal.firstChild.requestSubmit()")
 await new Promise(r=>setTimeout(r,350))
 assert(await js("tasks(selected).some(t=>t.shared&&t.time==='13:15'&&t.done)"))
 await js("bridge.request({op:'leave'}).then(sync)")
 assert.equal(await js("tasks(selected).filter(t=>t.shared).length"),0)
 assert.equal(await js("tasks(selected)[0].title"),'تمرین 日本語')
 await js("phoneGroup();$('groupCode').value='PPGROUP:test';$('joinGroup').click()")
 await new Promise(r=>setTimeout(r,300))
 assert(await js("tasks(selected).find(t=>t.shared).done"))
 await js("if(modal.open)modal.close();setting('language','en')")
 await new Promise(r=>setTimeout(r,350))
 assert(await js("document.documentElement.lang==='en'&&tasks(selected).some(t=>t.title==='تمرین 日本語')"))
 await js('mobile()')
 assert(await js("modal.innerText.includes('Private notebook')&&!/[آ-ی]/.test(modal.innerText)"))
 await js("modal.close();tab(11);plantEditor();$('plantName').value='Rose';modal.firstChild.requestSubmit()")
 await new Promise(r=>setTimeout(r,350))
 assert(await js("document.querySelector('.pot-card').innerText.includes('Rose')"))
 await js("document.querySelector('.pot-log').click();modal.firstChild.requestSubmit()")
 await new Promise(r=>setTimeout(r,350))
 assert(await js("document.querySelector('.pot-log').innerText==='Watered today'"))
 await js('checkImport(portableState(localState));true')
 await js("tab(10);document.querySelector('.todo-delete').click();document.querySelector('.question .primary').click()")
 await new Promise(r=>setTimeout(r,350))
 assert.equal(await js("tasks(selected).filter(t=>t.shared).length"),0)
 await js("document.querySelector('.batch-open').click();$('listName').value='Super';$('batchLines').value=Array.from({length:10},(_,i)=>'Item '+i).join(String.fromCharCode(10));modal.firstChild.requestSubmit()")
 await new Promise(r=>setTimeout(r,350))
 assert.equal(await js("document.querySelectorAll('.todo-group .quick-item').length"),10)
 assert(await js("document.querySelector('.quick-item').offsetHeight<=42"))
 await js("document.querySelector('.quick-item .tick').click()")
 await new Promise(r=>setTimeout(r,300))
 await js("document.querySelector('.file-all').click();document.querySelector('.question .primary').click()")
 await new Promise(r=>setTimeout(r,300))
 assert.equal(await js("document.querySelectorAll('.todo-group .quick-item').length"),9)
 await js("document.querySelector('.todo-restore').click()")
 await new Promise(r=>setTimeout(r,300))
 assert.equal(await js("document.querySelectorAll('.todo-group .quick-item').length"),10)
 assert(await js("filedTodo({done:true,doneDay:'2026-12-01'},'2026-12-01')&&!filedTodo({done:false,doneDay:'2026-11-30'},'2026-12-01')"))
 server.close();finish()
 }catch(e){finish(e)}
 })
})

