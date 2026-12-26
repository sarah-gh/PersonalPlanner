package com.personalplanner.notebook;
import android.content.*;
import android.widget.*;
import java.util.*;
import org.json.*;

public class Rows extends RemoteViewsService {
 public RemoteViewsFactory onGetViewFactory(Intent intent){
  return new Factory(this,intent.getBooleanExtra("water",false),intent.getIntExtra("width",300));
 }
 static class Factory implements RemoteViewsFactory {
  final Context ctx;final boolean water;final int width;
  Widget.Model data;
  Factory(Context c,boolean plants,int w){ctx=c;water=plants;width=w;}
  public void onCreate(){}
  public void onDestroy(){data=null;}
  public void onDataSetChanged(){
   try{data=Local.io.submit(()->new Widget.Model(Local.read(ctx),water)).get(5,java.util.concurrent.TimeUnit.SECONDS);}
   catch(Exception ignored){}
  }
  public int getCount(){return data==null?0:data.rows.size();}
  public RemoteViews getViewAt(int i){
   if(i<0||i>=getCount())return null;
   JSONObject row=data.rows.get(i);
   RemoteViews view=new RemoteViews(ctx.getPackageName(),R.layout.widget_row);
   view.setImageViewBitmap(R.id.lineArt,new WidgetArt(ctx,width,36,data.style,data.en).row(row,water));
   view.setContentDescription(R.id.lineArt,row.optString("title")+" "+row.optString("time"));
   view.setOnClickFillInIntent(R.id.lineArt,new Intent().putExtra("row",i));
   return view;
  }
  public RemoteViews getLoadingView(){return null;}
  public int getViewTypeCount(){return 1;}
  public long getItemId(int pos){return pos;}
  public boolean hasStableIds(){return false;}
 }
}
