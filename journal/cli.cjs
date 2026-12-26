const path=require('path'),fs=require('fs')
const root=path.join(process.env.LOCALAPPDATA,'PersonalPlanner','Data')
const file=path.join(root,'planner.sqlite')
const {calendar:tasks,shift,idx,date}=require('./schedule.js')
const {load,open}=require('./storage.cjs')
function run([op='today',...args]){
 const today=new Date(Date.now()+32400000).toISOString().slice(0,10)
 if(!fs.existsSync(file))throw Error('Launch the desktop app once')
 if(['today','day','week','unfinished'].includes(op)){
  const d=load(file),day=date(args[0]||today)
  if(op==='today'||op==='day')return {rev:d.rev,day,tasks:tasks(d,day)}
  const start=shift(day,-idx(day)),days={}
  let total=0,completed=0
  for(let i=0;i<7;i++){
   const s=shift(start,i),list=tasks(d,s)
   total+=list.length;completed+=list.filter(t=>t.done).length
   days[s]=op==='week'?list:list.filter(t=>!t.done)
  }
  return {rev:d.rev,total,completed,days}
 }
 if(op==='personal'&&!args.length){const d=load(file);return {rev:d.rev,personal:d.preferences.entries||[]}}
 if(['career','language','reviews','habits','suspended','schedule','habitHistory'].includes(op)&&!args.length){
  const d=load(file);return {rev:d.rev,[op]:d[op]}
 }
 const revision=args.shift()
 if(!/^\d+$/.test(revision))throw Error('Supply the current revision as first argument')
 const store=open(root,__dirname)
 try{
  if(store.data.rev!==Number(revision))throw Error('Revision conflict. Read again.')
  store.backup('auto')
  store.action(op,args,Number(revision))
  return {rev:store.data.rev,ok:true}
 }finally{store.close()}
}
try{console.log(JSON.stringify(run(process.argv.slice(2)),null,2))}
catch(e){console.error(e.message);process.exitCode=1}

