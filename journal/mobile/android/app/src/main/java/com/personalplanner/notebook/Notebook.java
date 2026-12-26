package com.personalplanner.notebook;
import android.content.*;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import org.json.*;
@CapacitorPlugin(name="Notebook")
public class Notebook extends Plugin {
 @PluginMethod public void request(PluginCall call){
  Context c=getContext().getApplicationContext();
  Local.io.execute(()->{
   try{
    JSONObject doc=Local.read(c);
    String op=call.getString("op","get");
    long rev=doc.optLong("version");
    if(op.equals("snapshots")){call.resolve(Backups.entries(c));return;}
    if(op.equals("snapshot")){
     if(!doc.has("state"))doc.put("state",call.getObject("initial"));
     Backups.save(c,doc,"manual");call.resolve();return;
    }
    if(op.equals("restore")){
     if(rev!=call.getInt("version",-1))throw new Exception("Notebook changed");
     Backups.restore(c,doc,call.getString("snapshot",""),call.getObject("state"));
     call.resolve();return;
    }
    if(op.equals("host")||op.equals("join")||op.equals("leave")){
     Groups.configure(c,doc,op,call.getString("value","").trim(),call.getObject("initial"));
    }
    if(op.equals("pair")){
     String value=call.getString("value","").trim();
     if(!value.isEmpty()&&!Local.valid(value))throw new Exception("کد معتبر نیست");
     Local.settings(c).edit().putString("code",value).remove("success").apply();
     if(!value.isEmpty())Local.schedule(c);
    }
    if(op.equals("put")){
     if(call.getInt("version",-1)!=rev)throw new Exception("اطلاعات تغییر کرده است، دوباره تلاش کن");
     doc.put("state",call.getObject("state")).put("version",rev+1);
     JSONObject change=call.getObject("change");
     JSONArray args=change.optJSONArray("args");
     boolean shared=doc.has("group")&&(change.optString("op").equals("todo")||change.optString("op").equals("plant"))&&args!=null&&!args.optString(0).equals("private");
     if(!shared)doc.getJSONArray("pending").put(change);
     Local.write(c,doc);
    }
    JSONObject group=doc.optJSONObject("group");
    if(group!=null)Groups.refresh(c,doc,!op.equals("get"),()->{});
    JSObject out=new JSObject();
    out.put("groupMode",group==null?"":"peer");
    out.put("groupLast",Local.settings(c).getLong("groupLast",0));
    out.put("listening",!Groups.bound.isEmpty());
    if(op.equals("invite")&&group!=null){
     out.put("invite",Groups.bound);
     if(!Groups.bound.isEmpty()){
      com.google.zxing.common.BitMatrix matrix=new com.google.zxing.qrcode.QRCodeWriter().encode(
        "PPGROUP:"+Groups.bound,com.google.zxing.BarcodeFormat.QR_CODE,1,1);
      StringBuilder path=new StringBuilder();
      for(int y=0;y<matrix.getHeight();y++)for(int x=0;x<matrix.getWidth();x++)
       if(matrix.get(x,y))path.append("M").append(x).append(" ").append(y).append("h1v1h-1z");
      out.put("qr",path.toString());out.put("size",matrix.getWidth());
     }
    }
    out.put("version",doc.getLong("version"));
    out.put("state",doc.optJSONObject("state"));
    out.put("pending",doc.getJSONArray("pending").length());
    out.put("conflicts",doc.getJSONArray("conflicts"));
    out.put("paired",!Local.code(c).isEmpty());
    out.put("last",Local.settings(c).getLong("success",0));
    call.resolve(out);
    if(!Local.code(c).isEmpty())Local.sync(c,!op.equals("get"),()->{});
   }catch(Exception e){call.reject(e instanceof java.io.IOException?"اتصال وای‌فای را بررسی کن.":e.getMessage());}
  });
 }
 @PluginMethod public void exportFile(PluginCall call){
  Intent chooser=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
   .setType("application/json").putExtra(Intent.EXTRA_TITLE,"Personal-Planner-"+System.currentTimeMillis()+".json");
  startActivityForResult(call,chooser,"saveDocument");
 }
 @ActivityCallback private void saveDocument(PluginCall call,androidx.activity.result.ActivityResult result){
  if(call==null)return;
  Intent intent=result.getData();
  if(result.getResultCode()!=android.app.Activity.RESULT_OK||intent==null||intent.getData()==null){call.resolve(new JSObject());return;}
  android.content.ContentResolver resolver=getContext().getContentResolver();
  Local.io.execute(()->{
   try{
    try(java.io.OutputStream out=resolver.openOutputStream(intent.getData(),"wt")){
     out.write(call.getString("data").getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }
    JSObject response=new JSObject();response.put("saved",true);call.resolve(response);
   }catch(Exception e){call.reject("Export failed");}
  });
 }
 @PluginMethod public void scan(PluginCall call){
  Intent i=new com.journeyapps.barcodescanner.ScanOptions().setDesiredBarcodeFormats("QR_CODE").setOrientationLocked(false).setBeepEnabled(false).setPrompt("Personal Planner").createScanIntent(getContext());
  startActivityForResult(call,i,"scanned");
 }
 @ActivityCallback private void scanned(PluginCall call,androidx.activity.result.ActivityResult result){
  if(call==null)return;
  com.journeyapps.barcodescanner.ScanIntentResult r=com.journeyapps.barcodescanner.ScanIntentResult.parseActivityResult(result.getResultCode(),result.getData());
  JSObject o=new JSObject();o.put("value",r.getContents());call.resolve(o);
 }
}

