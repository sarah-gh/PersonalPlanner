package com.personalplanner.notebook;

import android.content.Context;
import android.net.*;
import java.net.*;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;

// All document reads and writes run on Local.io. Network calls never block that queue.
final class Groups {
 static volatile boolean foreground;
 private static volatile ServerSocket server;
 static String bound="";
 private static boolean polling;
 private static long attempt;
 private static final ExecutorService peers=Executors.newFixedThreadPool(4);
 private static final Semaphore slots=new Semaphore(4);
 static Network wifi(Context c)throws Exception{
  ConnectivityManager cm=c.getSystemService(ConnectivityManager.class);
  for(Network n:cm.getAllNetworks()){
   NetworkCapabilities cap=cm.getNetworkCapabilities(n);
   if(cap!=null&&cap.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)&&cap.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN))return n;
  }
  throw new IOException();
 }
 static String address(Context c)throws Exception{
  LinkProperties links=c.getSystemService(ConnectivityManager.class).getLinkProperties(wifi(c));
  if(links!=null)for(LinkAddress link:links.getLinkAddresses()){
   InetAddress a=link.getAddress();
   if(a instanceof Inet4Address&&a.isSiteLocalAddress())return a.getHostAddress();
  }
  throw new IOException();
 }
 static JSONObject child(JSONObject parent,String name)throws Exception{
  if(!parent.has(name))parent.put(name,new JSONObject());
  return parent.getJSONObject(name);
 }
 static JSONObject list(JSONObject doc,JSONObject group)throws Exception{
  String id=GroupWire.room(group.getString("key"));
  JSONObject prefs=doc.getJSONObject("state").getJSONObject("preferences");
  if(!id.equals(prefs.optString("roomId")))throw new IOException();
  return child(child(prefs,"lists"),id);
 }
 static String uuid(String s)throws Exception{
  if(!s.matches("[0-9a-f-]{36}"))throw new IOException();
  return s;
 }
 // Whitelist the wire representation in both directions. Never serialize the notebook.
 static JSONObject row(JSONObject v)throws Exception{
  String day=v.getString("day"),time=v.getString("time"),title=v.getString("title"),author=v.getString("author");
  long version=v.getLong("version");
  if(!day.isEmpty()||!time.isEmpty()){
   if(!day.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}")||!time.matches("([01][0-9]|2[0-3]):[0-5][0-9]"))throw new IOException();
   java.time.LocalDate.parse(day);
  }
  if(title.trim().isEmpty()||title.length()>120||author.length()>32||version<1||version>9007199254740991L)throw new IOException();
  JSONObject result=new JSONObject().put("day",day).put("time",time).put("title",title).put("author",author)
    .put("version",version).put("event",uuid(v.getString("event"))).put("done",v.getBoolean("done")).put("archived",v.optBoolean("archived"));
  if(v.has("group")){
   String group=v.getString("group");
   if(group.length()>60)throw new IOException();
   result.put("group",group);
  }
  if(v.optBoolean("filed"))result.put("filed",true);
  if(v.has("doneDay"))result.put("doneDay",java.time.LocalDate.parse(v.getString("doneDay")).toString());
  if(v.has("pot")){
   String pot=v.getString("pot"),next=v.getString("next");
   if(!pot.matches("[0-5]")||!day.isEmpty())throw new IOException();
   if(!next.isEmpty())java.time.LocalDate.parse(next);
   result.put("pot",pot).put("next",next);
  }else if(v.has("plantId")){
   if(!day.isEmpty())throw new IOException();
   String watered=v.getString("watered");
   java.time.LocalDate.parse(watered);
   result.put("plantId",uuid(v.getString("plantId"))).put("watered",watered);
  }
  return result;
 }
 static String rows(JSONObject list)throws Exception{
  JSONArray a=new JSONArray();
  for(Iterator<String> it=list.keys();it.hasNext();){
   String id=uuid(it.next());
   a.put(new JSONArray().put(id).put(row(list.getJSONObject(id))));
  }
  return a.toString();
 }
 static boolean merge(JSONObject list,JSONArray a)throws Exception{
  boolean changed=false;
  for(int i=0;i<a.length();i++){
   JSONArray pair=a.getJSONArray(i);
   String id=uuid(pair.getString(0));
   JSONObject next=row(pair.getJSONObject(1)),old=list.optJSONObject(id);
   if(old==null||next.getLong("version")>old.getLong("version")||
    (next.getLong("version")==old.getLong("version")&&next.getString("event").compareTo(old.getString("event"))>0)){
    list.put(id,next);changed=true;
   }
  }
  return changed;
 }
 static String receive(Context c,String key,boolean host,JSONArray incoming)throws Exception{
  JSONObject doc=Local.read(c),g=doc.getJSONObject("group");
  if(!key.equals(g.getString("key")))throw new IOException();
  JSONObject items=list(doc,g);
  boolean changed=merge(items,incoming);
  String reply=host?rows(items):"";
  if(changed)Local.write(c,doc.put("version",doc.getLong("version")+1));
  Local.settings(c).edit().putLong("groupLast",System.currentTimeMillis()).apply();
  return reply;
 }
 static JSONArray fetch(Context c,String ip,String key,String data)throws Exception{
  try(Socket s=wifi(c).getSocketFactory().createSocket()){
   s.connect(new InetSocketAddress(ip,GroupWire.PORT),3500);
   return new JSONArray(GroupWire.client(s,key,data));
  }
 }
 static void stop(){
  PeerDiscovery.stop();
  ServerSocket old=server;server=null;bound="";
  if(old!=null)try{old.close();}catch(IOException ignored){}
 }
 static void listen(Context c,String key){
  if(!foreground){stop();return;}
  try{
   String ip=address(c);
   if(server!=null&&!server.isClosed()&&bound.equals(ip+"/"+key)){PeerDiscovery.start(c,ip,key);return;}
   stop();
   ServerSocket listener=new ServerSocket();
   listener.setReuseAddress(true);
   try{listener.bind(new InetSocketAddress(ip,GroupWire.PORT),6);}catch(Exception e){listener.close();throw e;}
   server=listener;bound=ip+"/"+key;PeerDiscovery.start(c,ip,key);
   new Thread(()->{
    try(ServerSocket ignored=listener){
     while(server==listener){
      Socket socket=listener.accept();
      if(!slots.tryAcquire()){socket.close();continue;}
      peers.execute(()->{
       try(Socket s=socket){
        GroupWire.serve(s,key,input->Local.io.submit(()->{
         if(server!=listener||!foreground)throw new IOException();
         return receive(c,key,true,new JSONArray(input));
        }).get(10,TimeUnit.SECONDS));
       }catch(Exception ignoredPeer){}finally{slots.release();}
      });
     }
    }catch(Exception ignored){}
   },"planner-group-host").start();
  }catch(Exception e){stop();}
 }
 static void refresh(Context c,JSONObject doc,boolean force,Runnable done)throws Exception{
  JSONObject g=doc.optJSONObject("group");
  if(g==null){stop();done.run();return;}
  String key=g.getString("key");
  listen(c,key);
  long now=android.os.SystemClock.elapsedRealtime();
  if(polling||(!force&&attempt>0&&now-attempt<5000)){done.run();return;}
  String own=bound.isEmpty()?"":bound.split("/")[0];
  Set<String> targets=PeerDiscovery.addresses();
  String seed=g.optString("ip","");
  if(Local.valid(seed+"/"+key))targets.add(seed);
  String last=Local.settings(c).getString("recentPeer","");
  if(Local.valid(last+"/"+key))targets.add(last);
  targets.remove(own);
  if(targets.isEmpty()){done.run();return;}
  String out=rows(list(doc,g));
  polling=true;attempt=now;
  java.util.concurrent.atomic.AtomicInteger remaining=new java.util.concurrent.atomic.AtomicInteger(targets.size());
  for(String ip:targets)peers.execute(()->{
   JSONArray input=null;
   try{input=fetch(c,ip,key,out);}catch(Exception ignored){}
   JSONArray reply=input;
   Local.io.execute(()->{
    try{
     if(reply!=null){
      receive(c,key,false,reply);
      Local.settings(c).edit().putString("recentPeer",ip).apply();
     }
    }catch(Exception ignored){}
    finally{if(remaining.decrementAndGet()==0){polling=false;done.run();}}
   });
  });
 }
 // The personal notebook can refresh independently of newer peer edits.
 static boolean reconcile(JSONObject doc,JSONObject next,String invite)throws Exception{
  JSONObject remote=next.getJSONObject("preferences"),g=doc.optJSONObject("group");
  String id=remote.optString("roomId","");
  boolean changed=false;
  if(g==null&&!doc.optBoolean("leftGroup")&&Local.valid(invite)){
   String[] p=invite.split("/");
   if(GroupWire.room(p[1]).equals(id)){
    g=new JSONObject().put("ip",p[0]).put("key",p[1]);
    doc.put("group",g);changed=true;
   }
  }
  if(g==null&&!doc.optBoolean("leftGroup"))return false;
  JSONObject state=doc.optJSONObject("state");
  JSONObject local=state==null?null:state.optJSONObject("preferences");
  JSONObject lists=local==null?null:local.optJSONObject("lists");
  if(lists!=null)for(Iterator<String> it=lists.keys();it.hasNext();){
   String room=it.next();
   if(room.matches("[a-f0-9]{64}"))merge(child(child(remote,"lists"),room),new JSONArray(rows(lists.getJSONObject(room))));
  }
  remote.put("roomId",g==null?"":GroupWire.room(g.getString("key")));
  return changed;
 }
 static void configure(Context c,JSONObject doc,String op,String value,JSONObject initial)throws Exception{
  JSONObject old=doc.optJSONObject("group");
  if(!doc.has("state"))doc.put("state",initial);
  JSONObject prefs=doc.getJSONObject("state").getJSONObject("preferences");
  if(op.equals("leave")){
   doc.remove("group");doc.put("leftGroup",true);prefs.put("roomId","");
  }else{
   boolean create=op.equals("host");
   if(old!=null)throw new Exception("ابتدا از گروه کنونی خارج شو.");
   if(!create&&!Local.valid(value))throw new Exception("کد دعوت معتبر نیست.");
   String key=create?GroupWire.hex(GroupWire.bytes(16)):value.split("/")[1];
   String ip=create?address(c):value.split("/")[0];
   String id=GroupWire.room(key);
   if(!prefs.optString("roomId","").isEmpty()&&!id.equals(prefs.optString("roomId")))
    throw new Exception("برای حفظ کارهای قبلی، کد همان گروه را وارد کن.");
   prefs.put("roomId",id);
   doc.remove("leftGroup");
   doc.put("group",new JSONObject().put("key",key).put("ip",ip));
  }
  Local.write(c,doc.put("version",doc.getLong("version")+1));
  stop();attempt=0;
  Local.settings(c).edit().remove("groupLast").remove("recentPeer").apply();
  if(!op.equals("leave"))Local.schedule(c);
 }
}