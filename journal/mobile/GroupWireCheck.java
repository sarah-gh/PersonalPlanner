package com.personalplanner.notebook;
import java.net.*;
import java.io.*;
import java.util.concurrent.*;

public class GroupWireCheck {
 public static void main(String[] args)throws Exception{
  String key=new BufferedReader(new InputStreamReader(System.in)).readLine();
  if(!GroupWire.tag(key,"192.168.1.5","1234567890123456").equals(args[1]))throw new IOException("beacon mismatch");
  InetAddress loop=InetAddress.getByName("127.0.0.1");
  try(ServerSocket srv=new ServerSocket(0,3,loop)){
   srv.setSoTimeout(9000);
   System.out.println(srv.getLocalPort());
   try(Socket s=srv.accept()){
    GroupWire.serve(s,key,input->{if(!input.equals("[[1,\"تست\"]]"))throw new IOException();return "[[2,\"خرید\"]]";});
   }
   try(Socket s=new Socket(loop,Integer.parseInt(args[0]))){
    if(!GroupWire.client(s,key,"[[3]]").equals("[[4]]"))throw new IOException();
   }
   CompletableFuture<Void> answer=CompletableFuture.runAsync(()->{
    try(Socket peer=srv.accept()){GroupWire.serve(peer,key,input->input);}
    catch(Exception e){throw new RuntimeException(e);}
   });
   try(Socket s=new Socket(loop,srv.getLocalPort())){
    if(!GroupWire.client(s,key,"[[5]]").equals("[[5]]"))throw new IOException();
   }
   answer.get(10,TimeUnit.SECONDS);
   try(Socket s=new Socket(loop,srv.getLocalPort());Socket peer=srv.accept()){
    peer.getOutputStream().write(GroupWire.bytes(24));
    GroupWire.send(s,GroupWire.hex(GroupWire.bytes(16)),GroupWire.bytes(24),false,"[]");
    try{GroupWire.read(peer,key,GroupWire.bytes(24),false);throw new IOException();}
    catch(javax.crypto.AEADBadTagException expected){}
   }
  }
 }
}
