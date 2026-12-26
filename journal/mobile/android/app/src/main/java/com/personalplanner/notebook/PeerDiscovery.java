package com.personalplanner.notebook;

import android.content.Context;
import android.net.wifi.WifiManager;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.*;
import java.security.MessageDigest;
import java.util.*;

final class PeerDiscovery {
 private static final int PORT=39223;
 private static final Map<String,Long> seen=new ConcurrentHashMap<>();
 private static volatile MulticastSocket socket;
 private static WifiManager.MulticastLock lock;
 private static InetAddress channel,broadcast;
 private static boolean multicast;
 private static String current="";
 private static long sent;
 static void stop(){
  MulticastSocket old=socket;socket=null;
  if(old!=null)old.close();
  if(lock!=null&&lock.isHeld())lock.release();
  lock=null;current="";sent=0;seen.clear();
 }
 static void start(Context c,String ip,String key){
  try{
   if(!current.equals(ip+"/"+key)||socket==null||socket.isClosed()){
    stop();
    channel=InetAddress.getByName("239.255.39.223");
    NetworkInterface nic=NetworkInterface.getByInetAddress(InetAddress.getByName(ip));
    if(nic==null)return;
    lock=c.getSystemService(WifiManager.class).createMulticastLock("planner-peers");
    lock.acquire();
    MulticastSocket s=new MulticastSocket(null);
    socket=s;
    s.setReuseAddress(true);
    s.bind(new InetSocketAddress(PORT));
    s.setNetworkInterface(nic);s.setTimeToLive(1);
    s.setBroadcast(true);
    broadcast=null;
    for(InterfaceAddress addr:nic.getInterfaceAddresses())
     if(ip.equals(addr.getAddress().getHostAddress()))broadcast=addr.getBroadcast();
    multicast=false;
    try{s.joinGroup(new InetSocketAddress(channel,PORT),nic);multicast=true;}catch(java.io.IOException ignored){}
    current=ip+"/"+key;
    new Thread(()->{
     try{
      byte[] buf=new byte[100];
      while(socket==s){
       DatagramPacket p=new DatagramPacket(buf,buf.length);
       s.receive(p);
       String addr=p.getAddress().getHostAddress();
       if(p.getLength()!=85||ip.equals(addr)||!Local.valid(addr+"/"+key))continue;
       String msg=new String(buf,0,p.getLength(),StandardCharsets.US_ASCII);
       if(!msg.matches("PP2/[0-9a-f]{16}/[0-9a-f]{64}"))continue;
       String expected=GroupWire.tag(key,addr,msg.substring(4,20));
       if(socket==s&&MessageDigest.isEqual(expected.getBytes(StandardCharsets.US_ASCII),msg.substring(21).getBytes(StandardCharsets.US_ASCII)))
        seen.put(addr,System.currentTimeMillis());
      }
     }catch(Exception ignored){s.close();}
    },"planner-peers").start();
   }
   long now=android.os.SystemClock.elapsedRealtime();
   if(sent==0||now-sent>=4500){
    String nonce=GroupWire.hex(GroupWire.bytes(8));
    byte[] b=("PP2/"+nonce+"/"+GroupWire.tag(key,ip,nonce)).getBytes(StandardCharsets.US_ASCII);
    if(multicast)socket.send(new DatagramPacket(b,b.length,channel,PORT));
    if(broadcast!=null)socket.send(new DatagramPacket(b,b.length,broadcast,PORT));
    sent=now;
   }
  }catch(Exception e){stop();}
 }
 static Set<String> addresses(){
  long now=System.currentTimeMillis();
  seen.entrySet().removeIf(e->now-e.getValue()>20000);
  return new HashSet<>(seen.keySet());
 }
}
