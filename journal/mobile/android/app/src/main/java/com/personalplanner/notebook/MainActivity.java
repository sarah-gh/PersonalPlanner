package com.personalplanner.notebook;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
 @Override public void onCreate(android.os.Bundle b){
  registerPlugin(Notebook.class);
  super.onCreate(b);
  Local.schedule(this);
  if(getIntent().getBooleanExtra("today",false))showPage(getIntent());
 }
 private void showPage(android.content.Intent intent){
  int page=intent.getIntExtra("page",1);
  if(page!=0&&page!=1&&page!=2&&page!=11)return;
  getBridge().getWebView().postDelayed(()->getBridge().getWebView().evaluateJavascript("if(typeof go==='function'&&db)go(today(),"+page+")",null),1100);
 }
 @Override protected void onNewIntent(android.content.Intent i){
  super.onNewIntent(i);
  if(i.getBooleanExtra("today",false))showPage(i);
 }
 @Override public void onStop(){Groups.foreground=false;Local.io.execute(Groups::stop);super.onStop();}
 @Override public void onResume(){super.onResume();Groups.foreground=true;Local.sync(this,true,()->{});}
}
