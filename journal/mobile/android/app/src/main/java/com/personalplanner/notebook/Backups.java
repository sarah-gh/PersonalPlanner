package com.personalplanner.notebook;

import android.content.Context;
import android.util.AtomicFile;
import java.io.*;
import java.util.*;
import org.json.*;
import com.getcapacitor.JSObject;

// Local.io owns the notebook and all snapshots. Never copy the open SQLite file.
final class Backups {
 static File folder(Context c){return new File(c.getFilesDir(),"snapshots");}
 static File[] list(Context c){
  File[] entries=folder(c).listFiles((dir,name)->name.matches("[0-9]+-(daily|manual|restore)[.]json"));
  if(entries==null)return new File[0];
  Arrays.sort(entries,Comparator.comparing(File::getName).reversed());
  return entries;
 }
 static void save(Context c,JSONObject doc,String kind)throws Exception{
  if(!doc.has("state"))return;
  long now=System.currentTimeMillis();
  if(kind.equals("daily")&&now-Local.settings(c).getLong("dailySnapshot",0)<86400000L)return;
  JSONObject copy=new JSONObject();
  for(String key:new String[]{"state","pending","conflicts"})copy.put(key,doc.opt(key));
  File dir=folder(c);
  if(!dir.isDirectory()&&!dir.mkdirs())throw new IOException();
  AtomicFile file=new AtomicFile(new File(dir,now+"-"+kind+".json"));
  FileOutputStream stream=file.startWrite();
  try{stream.write(copy.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8));file.finishWrite(stream);}
  catch(Exception e){file.failWrite(stream);throw e;}
  if(kind.equals("daily"))Local.settings(c).edit().putLong("dailySnapshot",now).apply();
  File[] all=list(c);
  int count=0;
  for(File f:all)if(f.getName().endsWith("-"+kind+".json")&&++count>14)new AtomicFile(f).delete();
 }
 static JSObject entries(Context c)throws Exception{
  JSONArray rows=new JSONArray();
  for(File file:list(c))rows.put(new JSONObject().put("id",file.getName()).put("stamp",Long.parseLong(file.getName().split("-")[0])));
  JSObject result=new JSObject();result.put("snapshots",rows);return result;
 }
 static void restore(Context c,JSONObject current,String key,JSONObject imported)throws Exception{
  if(!Local.code(c).isEmpty())throw new IOException();
  JSONObject copy=null;
  if(imported!=null)copy=new JSONObject().put("state",imported);
  else for(File f:list(c))if(f.getName().equals(key)){
   copy=new JSONObject(new String(new AtomicFile(f).readFully(),java.nio.charset.StandardCharsets.UTF_8));break;
  }
  if(copy==null)throw new IOException();
  JSONObject next=copy.getJSONObject("state"),prefs=next.getJSONObject("preferences");
  JSONObject old=current.optJSONObject("state");
  JSONObject prev=old==null?new JSONObject():old.getJSONObject("preferences");
  JSONObject lists=prefs.optJSONObject("lists"),kept=new JSONObject();
  if(lists!=null&&lists.has("private"))kept.put("private",lists.getJSONObject("private"));
  JSONObject shared=prev.optJSONObject("lists");
  if(shared!=null)for(Iterator<String> i=shared.keys();i.hasNext();){
   String room=i.next();if(!room.equals("private"))kept.put(room,shared.get(room));
  }
  prefs.put("lists",kept).put("roomId",prev.optString("roomId",""));
  save(c,current,"restore");
  current.put("state",next).put("version",current.getLong("version")+1);
  for(String k:new String[]{"pending","conflicts"})current.put(k,copy.has(k)?copy.getJSONArray(k):new JSONArray());
  Local.write(c,current);
 }
}
