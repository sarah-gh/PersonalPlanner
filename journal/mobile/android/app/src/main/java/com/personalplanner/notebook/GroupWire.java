package com.personalplanner.notebook;

import java.io.*;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.*;
import javax.crypto.*;
import javax.crypto.spec.*;

// Same challenge, direction marker and authenticated frames as desktop/wifi.cjs.
final class GroupWire {
 static String tag(String key,String ip,String nonce)throws Exception{
  byte[] secret=new byte[16];
  for(int i=0;i<16;i++)secret[i]=(byte)Integer.parseInt(key.substring(i*2,i*2+2),16);
  Mac mac=Mac.getInstance("HmacSHA256");
  mac.init(new SecretKeySpec(secret,"HmacSHA256"));
  return GroupWire.hex(mac.doFinal(("PP2/"+ip+"/"+nonce).getBytes(StandardCharsets.US_ASCII)));
 }
 static final int PORT=39222;
 static final SecureRandom random=new SecureRandom();
 static byte[] bytes(int size){
  byte[] b=new byte[size];random.nextBytes(b);return b;
 }
 static String hex(byte[] b){
  StringBuilder s=new StringBuilder();
  for(byte v:b)s.append(Integer.toHexString((v&255)+256).substring(1));
  return s.toString();
 }
 static String room(String key)throws Exception{
  return hex(MessageDigest.getInstance("SHA-256").digest(key.getBytes(StandardCharsets.US_ASCII)));
 }
 static Cipher cipher(String key,int mode,byte[] iv,byte[] challenge,boolean reply)throws Exception{
  byte[] secret=new byte[16];
  for(int i=0;i<16;i++)secret[i]=(byte)Integer.parseInt(key.substring(2*i,2*i+2),16);
  Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
  c.init(mode,new SecretKeySpec(secret,"AES"),new GCMParameterSpec(128,iv));
  c.updateAAD(challenge);
  if(reply)c.updateAAD(new byte[]{1});
  return c;
 }
 static void send(Socket s,String key,byte[] challenge,boolean reply,String json)throws Exception{
  byte[] iv=bytes(12),body=json.getBytes(StandardCharsets.UTF_8);
  if(body.length>7999972)throw new IOException();
  byte[] sealed=cipher(key,Cipher.ENCRYPT_MODE,iv,challenge,reply).doFinal(body);
  OutputStream out=s.getOutputStream();
  out.write(iv);out.write(sealed);out.flush();s.shutdownOutput();
 }
 static String read(Socket s,String key,byte[] challenge,boolean reply)throws Exception{
  DataInputStream in=new DataInputStream(s.getInputStream());
  byte[] iv=new byte[12],buf=new byte[16384];
  in.readFully(iv);
  ByteArrayOutputStream body=new ByteArrayOutputStream();
  for(int n;(n=in.read(buf))!=-1;){
   if(body.size()+n>8000000)throw new IOException();
   body.write(buf,0,n);
  }
  return new String(cipher(key,Cipher.DECRYPT_MODE,iv,challenge,reply).doFinal(body.toByteArray()),StandardCharsets.UTF_8);
 }
 static String client(Socket s,String key,String json)throws Exception{
  s.setSoTimeout(12000);
  byte[] challenge=new byte[24];
  new DataInputStream(s.getInputStream()).readFully(challenge);
  send(s,key,challenge,false,json);
  return read(s,key,challenge,true);
 }
 interface Handler {String handle(String input)throws Exception;}
 static void serve(Socket s,String key,Handler handler)throws Exception{
  s.setSoTimeout(12000);
  byte[] challenge=bytes(24);
  s.getOutputStream().write(challenge);
  String json=read(s,key,challenge,false);
  send(s,key,challenge,true,handler.handle(json));
 }
}
