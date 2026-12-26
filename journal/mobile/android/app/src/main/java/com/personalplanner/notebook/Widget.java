package com.personalplanner.notebook;
import android.app.*;
import android.appwidget.*;
import android.content.*;
import android.widget.RemoteViews;
import org.json.*;
import java.util.*;
import java.time.*;
import java.time.format.*;
public class Widget extends AppWidgetProvider {
 @Override public void onUpdate(Context c,AppWidgetManager manager,int[] ids){
  PendingResult p=goAsync();
  Local.io.execute(()->{try{refresh(c,Local.read(c));Local.sync(c,false,()->{});}catch(Exception ignored){}finally{p.finish();}});
 }
 @Override public void onAppWidgetOptionsChanged(Context c,AppWidgetManager m,int id,android.os.Bundle options){
  PendingResult p=goAsync();
  Local.io.execute(()->{try{refresh(c,Local.read(c));}catch(Exception ignored){}finally{p.finish();}});
 }
 static boolean english(JSONObject state){
  JSONObject prefs=state==null?null:state.optJSONObject("preferences");
  JSONObject style=prefs==null?null:prefs.optJSONObject("notebook");
  return style!=null&&"en".equals(style.optString("language"));
 }
 static Map<String,JSONObject> today(JSONObject state,String day)throws Exception{
  Map<String,JSONObject> map=new LinkedHashMap<>();
  int index=LocalDate.parse(day).getDayOfWeek().getValue()-1;
  JSONObject schedule=state.getJSONObject("schedule"),pauses=schedule.optJSONObject("pauses");
  if(day.compareTo(schedule.getString("start"))>=0&&day.compareTo(schedule.getString("end"))<=0){
   JSONArray a=schedule.getJSONArray("week").getJSONArray(index);
   for(int i=0;i<a.length();i++){
    JSONObject t=a.getJSONObject(i);
    String time=t.optString("time","");
    String key=time.isEmpty()?"flex"+i:time.substring(0,5).replace(":","");
    map.put(day+"_"+key,t);
   }
  }
  JSONArray rules=schedule.optJSONArray("rules");
  for(int i=0;rules!=null&&i<rules.length();i++){
   JSONObject t=rules.getJSONObject(i);String start=t.getString("start");
   if(day.compareTo(start)>=0&&day.compareTo(t.getString("end"))<=0&&LocalDate.parse(start).getDayOfWeek().getValue()==index+1)map.put(day+"_"+t.getString("key"),t);
  }
  for(String id:new ArrayList<>(map.keySet())){
   JSONArray a=pauses==null?null:pauses.optJSONArray(index+"-"+id.substring(11));
   for(int i=0;a!=null&&i<a.length();i++){
    JSONObject t=a.getJSONObject(i);
    if(day.compareTo(t.getString("from"))>=0&&day.compareTo(t.getString("to"))<=0)map.remove(id);
   }
  }
  JSONObject items=state.getJSONObject("items");
  for(Iterator<String> it=items.keys();it.hasNext();){
   String id=it.next();
   if(id.startsWith(day+"_")){
    JSONObject t=items.getJSONObject(id);
    if(t.optBoolean("deleted"))map.remove(id);else map.put(id,t);
   }
  }
  JSONObject prefs=state.optJSONObject("preferences");
  JSONObject lists=prefs==null?null:prefs.optJSONObject("lists");
  JSONObject shared=lists==null?null:lists.optJSONObject(prefs.optString("roomId",""));
  if(shared!=null)for(Iterator<String> it=shared.keys();it.hasNext();){
   String key=it.next();JSONObject t=shared.getJSONObject(key);
   if(day.equals(t.optString("day"))&&!t.optBoolean("archived"))map.put("shared-"+key,new JSONObject(t.toString()).put("title",(english(state)?"Shared · ":"مشترک · ")+t.optString("title")));
  }
  return map;
 }
 static final class Model {
  final List<JSONObject> rows=new ArrayList<>();
  JSONObject style;boolean en;int done,total;String label;
  Model(JSONObject doc,boolean water)throws Exception{
   JSONObject state=doc.optJSONObject("state");en=english(state);
   JSONObject prefs=state==null?null:state.optJSONObject("preferences");
   if(prefs==null)prefs=new JSONObject();
   style=prefs.optJSONObject("notebook");if(style==null)style=new JSONObject();
   LocalDate day=LocalDate.now(ZoneId.of("Asia/Tokyo"));
   if(!water){
    label=day.format(DateTimeFormatter.ofPattern(en?"EEEE, MMMM d":"EEEE، d MMMM",en?Locale.ENGLISH:new Locale("fa")));
    if(state!=null)for(JSONObject t:today(state,day.toString()).values()){
     String time=t.optString("time","");
     rows.add(new JSONObject().put("title",t.optString("title")).put("done",t.optBoolean("done")).put("time",time.length()>=5?time.substring(0,5):""));
     if(t.optBoolean("done"))done++;
    }
    rows.sort(Comparator.comparing(t->(t.optBoolean("done")?"1":"0")+(t.optString("time").isEmpty()?"z":t.optString("time"))));
   }else{
    label=en?"Watering · Due":"آبیاری · موعد رسیده";
    JSONObject lists=prefs.optJSONObject("lists");
    for(String scope:new String[]{"private",prefs.optString("roomId","")}){
     JSONObject list=lists==null||scope.isEmpty()?null:lists.optJSONObject(scope);
     if(list==null)continue;
     Map<String,String> dates=new HashMap<>();
     for(Iterator<String> it=list.keys();it.hasNext();){
      JSONObject v=list.optJSONObject(it.next());
      if(v!=null&&!v.optBoolean("archived")&&v.has("plantId"))dates.merge(v.optString("plantId"),v.optString("watered"),(a,b)->a.compareTo(b)>0?a:b);
     }
     for(Iterator<String> it=list.keys();it.hasNext();){
      String key=it.next();JSONObject v=list.optJSONObject(key);
      if(v==null||v.optBoolean("archived")||!v.has("pot"))continue;
      String next=v.optString("next","");
      if(next.compareTo(dates.getOrDefault(key,""))<=0)next="";
      boolean due=!next.isEmpty()&&next.compareTo(day.toString())<=0;
      if(due)done++;
      rows.add(new JSONObject().put("title",v.optString("title")).put("due",due).put("sort",next.isEmpty()?"z":next)
        .put("time",next.equals(day.toString())?(en?"Today":"امروز"):next.length()==10?next.substring(5):"—"));
     }
    }
    rows.sort(Comparator.comparing(t->t.optString("sort")));
   }
   total=rows.size();
   if(total==0)rows.add(new JSONObject().put("empty",true).put("title",water?(en?"Add a plant":"گلدان تازه اضافه کن"):(en?"No tasks today":"برای امروز کاری ثبت نشده")));
  }
 }
 static void refresh(Context c,JSONObject doc){
  AppWidgetManager m=AppWidgetManager.getInstance(c);
  for(Class<?> cls:new Class[]{Widget.class,Bloom.class,Month.class,Water.class}){
   int[] ids=m.getAppWidgetIds(new ComponentName(c,cls));
   if(ids.length==0)continue;
   boolean water=cls==Water.class,month=cls==Month.class,bloom=cls==Bloom.class;
   for(int id:ids)try{
    Model data=new Model(doc,water);
    android.os.Bundle opts=m.getAppWidgetOptions(id);
    boolean landscape=c.getResources().getConfiguration().orientation==2;
    int w=opts.getInt(landscape?AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH:AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH,300);
    int h=opts.getInt(landscape?AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT:AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT,156);
    Intent intent=new Intent(c,MainActivity.class).putExtra("today",true).putExtra("page",water?11:month?2:1).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
    RemoteViews v=new RemoteViews(c.getPackageName(),month||bloom?R.layout.widget_art:R.layout.scroll_widget);
    WidgetArt art=new WidgetArt(c,w,h,data.style,data.en);
    if(month)v.setImageViewBitmap(R.id.widget,art.month(data.style));
    else if(bloom)v.setImageViewBitmap(R.id.widget,art.bloom(data.done,data.total,data.style.optInt("pattern",data.style.optInt("palette",0))));
    else{
     art.background();
     if(data.rows.size()*36+129<h)art.art(water?7:6,data.en?w-43:43,h-37,50);
     v.setImageViewBitmap(R.id.paperBg,art.bitmap);
     v.setImageViewBitmap(R.id.widget,new WidgetArt(c,w,56,data.style,data.en).header(art.digits(data.label),data.done,data.total,water));
     Intent adapter=new Intent(c,Rows.class).putExtra("water",water).putExtra("width",w);
     adapter.setData(android.net.Uri.parse("planner://rows/"+id+"/"+w));
     v.setRemoteAdapter(R.id.entries,adapter);
     v.setPendingIntentTemplate(R.id.entries,PendingIntent.getActivity(c,id*2+1,intent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_MUTABLE));
    }
    v.setContentDescription(R.id.widget,data.label+" "+data.done+"/"+data.total);
    v.setOnClickPendingIntent(R.id.widget,PendingIntent.getActivity(c,id*2,intent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE));
    m.updateAppWidget(id,v);
    if(!month&&!bloom)m.notifyAppWidgetViewDataChanged(id,R.id.entries);
   }catch(Exception e){android.util.Log.w("PlannerWidgets",e.getClass().getSimpleName());}
  }
 }
}