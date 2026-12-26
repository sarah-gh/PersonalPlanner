package com.personalplanner.notebook;
import android.content.*;
import android.database.*;
import android.database.sqlite.*;
import android.net.*;
import android.app.job.*;
import java.net.*;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;
import java.security.*;
import javax.crypto.*;
import javax.crypto.spec.*;
import org.json.*;

final class Local {
 static final ExecutorService io=Executors.newSingleThreadExecutor();
 static SQLiteDatabase db;
 static JSONObject read(Context c)throws Exception{
  if(db==null){
   db=c.openOrCreateDatabase("notebook.sqlite",0,null);
   db.execSQL("CREATE TABLE IF NOT EXISTS planner (id INTEGER PRIMARY KEY,body TEXT NOT NULL)");
  }
  try(Cursor cur=db.rawQuery("SELECT body FROM planner WHERE id=1",null)){
   if(cur.moveToFirst())return new JSONObject(cur.getString(0));
  }
  return new JSONObject("{\"version\":0,\"pending\":[],\"conflicts\":[]}");
 }
 static void write(Context c,JSONObject doc)throws Exception{
  db.execSQL("INSERT OR REPLACE INTO planner VALUES (1,?)",new Object[]{doc.toString()});
  try{Backups.save(c,doc,"daily");}catch(Exception ignored){}
  Widget.refresh(c,doc);
 }
 static SharedPreferences settings(Context c){return c.getSharedPreferences("pairing",0);}
 static String code(Context c){return settings(c).getString("code","");}
 static void schedule(Context c){
  JobScheduler jobs=c.getSystemService(JobScheduler.class);
  JobInfo.Builder b=new JobInfo.Builder(953,new ComponentName(c,SyncJob.class)).setPersisted(true).setPeriodic(900000L);
  if(android.os.Build.VERSION.SDK_INT>=28)b.setRequiredNetwork(new NetworkRequest.Builder().addTransportType(NetworkCapabilities.TRANSPORT_WIFI).build());
  else b.setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY);
  jobs.schedule(b.build());
 }
 static long last;
 static boolean working;
 static synchronized void sync(Context context,boolean force,Runnable end){
  Context c=context.getApplicationContext();
  String code=code(c);
  if(code.isEmpty()){
   io.execute(()->{try{Groups.refresh(c,read(c),force,end);}catch(Exception e){end.run();}});return;
  }
  if(force)io.execute(()->{try{Groups.refresh(c,read(c),true,()->{});}catch(Exception ignored){}});
  if(working||(!force&&System.currentTimeMillis()-last<15000)){end.run();return;}
  working=true;last=System.currentTimeMillis();
  io.execute(()->{
   try{
    JSONObject d=read(c);
    JSONArray batch=d.getJSONArray("pending");
    long rev=d.optLong("version");
    JSONObject req=new JSONObject().put("changes",batch);
    new Thread(()->{
     try{
      JSONObject result=exchange(c,code,req);
      io.execute(()->{
       try{
        JSONObject now=read(c);
        if(!code.equals(code(c))||rev!=now.optLong("version"))return;
        JSONArray rejected=result.getJSONArray("rejected");
        Set<String> ids=new HashSet<>();
        for(int i=0;i<rejected.length();i++)ids.add(rejected.getString(i));
        for(int i=0;i<batch.length();i++){
         JSONObject m=batch.getJSONObject(i);
         if(ids.contains(m.getString("uid")))now.getJSONArray("conflicts").put(m);
        }
        JSONObject next=result.getJSONObject("state");
        boolean joined=Groups.reconcile(now,next,result.optString("groupInvite",""));
        if(joined||now.optJSONObject("state")==null||batch.length()>0||now.getJSONObject("state").optLong("rev")!=next.getLong("rev")||!code.equals(settings(c).getString("lastCode",""))){
         now.put("state",next).put("pending",new JSONArray()).put("version",rev+1);
         write(c,now);
        }else Widget.refresh(c,now);
        settings(c).edit().putString("lastCode",code).putLong("success",System.currentTimeMillis()).apply();
       }catch(Exception ignored){}finally{finish(end);}
      });
     }catch(Exception ex){finish(end);}
    }).start();
   }catch(Exception ex){finish(end);}
  });
 }
 static synchronized void finish(Runnable end){working=false;end.run();}
 static boolean valid(String code){
  if(!code.matches("(10\\.|192\\.168\\.|172\\.(1[6-9]|2[0-9]|3[01])\\.)[0-9.]+/[0-9a-f]{32}"))return false;
  String[] parts=code.split("/")[0].split("\\.");
  if(parts.length!=4)return false;
  for(String s:parts)if(!s.matches("[0-9]{1,3}")||Integer.parseInt(s)>255)return false;
  return true;
 }
 static JSONObject exchange(Context c,String code,JSONObject req)throws Exception{
  if(!valid(code))throw new IOException();
  ConnectivityManager cm=c.getSystemService(ConnectivityManager.class);
  Network net=null;
  for(Network n:cm.getAllNetworks()){
   NetworkCapabilities cap=cm.getNetworkCapabilities(n);
   if(cap!=null&&cap.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)){net=n;break;}
  }
  if(net==null)throw new IOException();
  String[] pair=code.split("/");
  byte[] key=new byte[16];
  for(int i=0;i<16;i++)key[i]=(byte)Integer.parseInt(pair[1].substring(i*2,i*2+2),16);
  try(Socket socket=net.getSocketFactory().createSocket()){
   socket.connect(new InetSocketAddress(pair[0],39221),3500);
   socket.setSoTimeout(12000);
   DataInputStream in=new DataInputStream(socket.getInputStream());
   OutputStream out=socket.getOutputStream();
   byte[] challenge=new byte[24],iv=new byte[12];
   in.readFully(challenge);new SecureRandom().nextBytes(iv);
   SecretKeySpec sk=new SecretKeySpec(key,"AES");
   Cipher aes=Cipher.getInstance("AES/GCM/NoPadding");
   aes.init(Cipher.ENCRYPT_MODE,sk,new GCMParameterSpec(128,iv));
   aes.updateAAD(challenge);
   out.write(iv);out.write(aes.doFinal(req.toString().getBytes("UTF-8")));out.flush();socket.shutdownOutput();
   in.readFully(iv);
   ByteArrayOutputStream bytes=new ByteArrayOutputStream();
   byte[] buffer=new byte[16384];
   for(int n;(n=in.read(buffer))!=-1;){if(bytes.size()+n>16000000)throw new IOException();bytes.write(buffer,0,n);}
   aes.init(Cipher.DECRYPT_MODE,sk,new GCMParameterSpec(128,iv));
   aes.updateAAD(challenge);aes.updateAAD(new byte[]{1});
   return new JSONObject(new String(aes.doFinal(bytes.toByteArray()),"UTF-8"));
  }
 }
}

