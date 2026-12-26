package com.personalplanner.notebook;
import android.app.job.*;
public class SyncJob extends JobService {
 @Override public boolean onStartJob(JobParameters params){
  Local.sync(this,true,()->jobFinished(params,false));return true;
 }
 @Override public boolean onStopJob(JobParameters params){return true;}
}

