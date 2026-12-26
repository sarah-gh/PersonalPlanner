package com.personalplanner.notebook;

import android.content.Context;
import android.graphics.*;
import android.text.*;
import java.io.InputStream;
import java.util.*;
import org.json.JSONObject;

final class WidgetArt {
 static final String[] themes={
  "fffdfa f5d7d6 cc8498 73a99b 51465d 9986b4 vase butterfly",
  "fbf8fd e9dff3 b394d5 d9b6c5 59466e c4aedc wisteria lilac",
  "fcfaf5 e5ebdd 88a17c d8b5a7 495548 a5b69b peony fern",
  "fff8fa fadde7 de8dac eeb7af 643c51 eca6ba sakura tea",
  "fcf9f1 dcece8 74aba4 c8ad76 385d60 91bdb7 bird tazhib",
  "202337 373c59 9993c9 c9ad79 f1e7d7 77739c moon moth"
 };
 static final String[] fonts={"ganj.woff2","arefruqaa.ttf","vazirmatn.ttf","notonastaliqurdu.ttf","caveat.ttf","patrickhand.ttf","kleeone.ttf","yomogi.ttf","digipaeez.ttf","diginegare.ttf","digiravi.ttf"};
 final Context ctx;
 final Canvas g;
 final Bitmap bitmap;
 final TextPaint p=new TextPaint(Paint.ANTI_ALIAS_FLAG|Paint.FILTER_BITMAP_FLAG);
 final int w,h;
 final String[] theme;
 final boolean en,decor,faDigits;
 final int heading,body,persian,latin;
 WidgetArt(Context c,int width,int height,JSONObject style,boolean english){
  ctx=c;w=Math.max(96,width);h=Math.max(36,height);en=english;
  int index=style.optInt("palette",0);
  theme=themes[index>=0&&index<6?index:0].split(" ");
  decor=!"minimal".equals(style.optString("mode"));
  faDigits="fa".equals(style.optString("digits",en?"latin":"fa"));
  heading=en?style.optInt("script",4):style.optInt("heading",9);
  persian=style.optInt("font",10);latin=style.optInt("latin",5);body=en?style.optInt("latin",5):style.optInt("font",10);
  float scale=Math.min(c.getResources().getDisplayMetrics().density,(float)Math.sqrt(420000.0/(w*h)));
  bitmap=Bitmap.createBitmap(Math.round(w*scale),Math.round(h*scale),Bitmap.Config.ARGB_8888);
  g=new Canvas(bitmap);g.scale(scale,scale);
 }
 int color(int i){return Color.parseColor("#"+theme[i]);}
 void box(float x,float y,float r,float b,float radius,int col){
  p.setColor(color(col));g.drawRoundRect(x,y,r,b,radius,radius,p);
 }
 void art(int i,float x,float y,float size){
  if(!decor)return;
  try(InputStream in=ctx.getAssets().open("public/assets/"+theme[i]+".png")){
   Bitmap a=BitmapFactory.decodeStream(in);
   float k=size/Math.max(a.getWidth(),a.getHeight()),dx=a.getWidth()*k/2,dy=a.getHeight()*k/2;
   g.drawBitmap(a,null,new RectF(x-dx,y-dy,x+dx,y+dy),p);
  }catch(Exception ignored){}
 }
 String digits(String s){
  if(faDigits)for(int i=0;i<10;i++)s=s.replace((char)('0'+i),(char)('۰'+i));
  return s;
 }
 void text(String s,int font,float size,float left,float right,float y,Paint.Align align){
  if(right<=left)return;
  if(font<0||font>=fonts.length)font=2;
  try{p.setTypeface(Typeface.createFromAsset(ctx.getAssets(),"public/assets/fonts/"+fonts[font]));}
  catch(Exception e){p.setTypeface(Typeface.DEFAULT);}
  p.setTextSize(size*(font==10||font==8?1.36f:font==4?1.18f:1));
  p.setColor(color(4));p.setTextAlign(align);
  String line=TextUtils.ellipsize(s.replace('\n',' '),p,right-left,TextUtils.TruncateAt.END).toString();
  Rect bounds=new Rect();p.getTextBounds(line,0,line.length(),bounds);
  g.drawText(line,align==Paint.Align.CENTER?(left+right)/2:align==Paint.Align.LEFT?left:right,y-bounds.exactCenterY(),p);
 }
 void background(){
  p.setShader(new LinearGradient(0,0,w,h,new int[]{color(1),color(0),color(0),color(1)},new float[]{0,.34f,.7f,1},Shader.TileMode.CLAMP));
  g.drawRoundRect(0,0,w,h,32,32,p);p.setShader(null);
 }
 void sparkle(float x,float y,float r){
  Path star=new Path();star.moveTo(x,y-r);
  star.quadTo(x,y,x+r*.8f,y);star.quadTo(x,y,x,y+r);
  star.quadTo(x,y,x-r*.8f,y);star.quadTo(x,y,x,y-r);
  p.setColor(color(3));g.drawPath(star,p);
 }
 Bitmap header(String label,int done,int total,boolean water){
  float edge=en?w-46:46;
  art(water?6:7,edge,29,44);
  if(decor){sparkle(edge-21,21,5);sparkle(edge+24,35,6);}
  float l=en?22:80,r=en?w-80:w-22;
  text(label,heading,w<255?16:20,l,r,19,en?Paint.Align.LEFT:Paint.Align.RIGHT);
  float y=43;
  text(digits(done+" / "+total),2,11,en?r-46:l,en?r:l+46,y,Paint.Align.CENTER);
  float a=en?l:l+48,b=en?r-48:r;
  box(a,y-2,b,y+2,2,1);
  float progress=(b-a)*done/Math.max(1,total);
  if(done>0)box(en?a:b-progress,y-2,en?a+progress:b,y+2,2,2);
  return bitmap;
 }
 Bitmap row(JSONObject t,boolean water){
  float x=en?26:w-26;
  boolean done=t.optBoolean("done");
  String time=t.optString("time");
  if(water){
   Path drop=new Path();drop.moveTo(x,10);drop.cubicTo(x-17,29,x+17,29,x,10);
   p.setColor(color(t.optBoolean("due")?2:3));g.drawPath(drop,p);
  }else if(!t.optBoolean("empty")){
   box(x-5,13,x+5,23,3,2);box(x-3.7f,14.3f,x+3.7f,21.7f,2,0);
   if(done)text("✓",2,16,x-10,x+10,16,Paint.Align.CENTER);
  }
  if(!time.isEmpty())text(digits(time),2,12,en?w-70:16,en?w-16:70,18,Paint.Align.CENTER);
  float pad=time.isEmpty()?0:53;
  String title=t.optString("title");
  int face=title.matches(".*[آ-ی].*")?persian:title.matches(".*[a-zA-Z].*")?latin:body;
  text(title,face,16,en?41:20+pad,en?w-20-pad:w-41,18,en?Paint.Align.LEFT:Paint.Align.RIGHT);
  box(22,35,w-22,35.7f,1,1);
  return bitmap;
 }
 Bitmap bloom(int done,int total,int index){
  background();
  int[][] centers={{768,218},{274,216},{769,708},{1263,219},{1262,708},{274,707}};
  int[] center=centers[index>=0&&index<6?index:0];
  float x=w/2f,y=h/2f,r=Math.min(w,h)/2f-10;
  try(InputStream in=ctx.getAssets().open("public/assets/mandalas.png")){
   Bitmap sheet=BitmapFactory.decodeStream(in);
   int a=center[0],b=center[1];
   g.save();Path mask=new Path();mask.addOval(x-r,y-r*.94f,x+r,y+r*.94f,Path.Direction.CW);g.clipPath(mask);
   g.drawBitmap(sheet,new Rect(a-212,b-198,a+212,b+198),new RectF(x-r,y-r*.94f,x+r,y+r*.94f),p);g.restore();
  }catch(Exception ignored){}
  p.setColor(color(0));g.drawCircle(x,y,r*.34f,p);
  p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(2);p.setColor(color(2));
  g.drawArc(x-r-3,y-r-3,x+r+3,y+r+3,-90,360f*done/Math.max(1,total),false,p);
  p.setStyle(Paint.Style.FILL);
  text(digits(Math.round(100f*done/Math.max(1,total))+"%"),2,r*.22f,x-r*.34f,x+r*.34f,y,Paint.Align.CENTER);
  return bitmap;
 }
 Bitmap month(JSONObject style){
  background();
  String locale=(en?"en":"fa")+(style.optString("calendar").equals("persian")?"@calendar=persian":"@calendar=gregorian");
  android.icu.util.ULocale loc=new android.icu.util.ULocale(locale);
  android.icu.util.Calendar cal=android.icu.util.Calendar.getInstance(android.icu.util.TimeZone.getTimeZone("Asia/Tokyo"),loc);
  int now=cal.get(5),count=cal.getActualMaximum(5),first=style.optInt("first",0);
  android.icu.text.SimpleDateFormat fmt=new android.icu.text.SimpleDateFormat("MMMM yyyy",loc);
  fmt.setTimeZone(cal.getTimeZone());
  text(digits(fmt.format(cal.getTime())),heading,18,36,w-36,21,Paint.Align.CENTER);
  art(6,27,25,30);sparkle(w-26,24,7);
  cal.set(5,1);
  int offset=(cal.get(7)+12-first)%7;
  float dx=(w-26)/7f,dy=(h-64)/((offset+count+6)/7f);
  String[] labels=(en?"M T W T F S S":"د س چ پ ج ش ی").split(" ");
  for(int i=0;i<7;i++){
   float x=13+dx*((en?i:6-i)+.5f);
   text(labels[(i+first)%7],2,11,x-11,x+11,44,Paint.Align.CENTER);
  }
  for(int d=1;d<=count;d++){
   int n=d-1+offset;
   float x=13+dx*((en?n%7:6-n%7)+.5f),y=52+dy*(n/7+.5f);
   if(d==now){p.setColor(color(2));p.setAlpha(135);g.drawCircle(x,y,Math.min(dx,dy)*.49f,p);}
   text(digits(""+d),2,Math.min(15,dy*.64f),x-13,x+13,y,Paint.Align.CENTER);
  }
  return bitmap;
 }
}