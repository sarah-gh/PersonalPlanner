$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
# Build tools live with the main app in ..\..\mobile\tooling; nothing is copied.
$tooling=(Resolve-Path ..\..\mobile\tooling).Path
New-Item -ItemType Directory -Force out | Out-Null
$env:JAVA_HOME="$tooling\jdk-21.0.13.1+2"
$env:ANDROID_HOME="$tooling\sdk"
$env:GRADLE_USER_HOME="$tooling\gradle"
$env:ANDROID_USER_HOME="$tooling\android"
$env:GRADLE_OPTS='-Djavax.net.ssl.trustStoreType=Windows-ROOT -Djavax.net.ssl.trustStore=NONE'
$version=(Select-String -Path android\app\build.gradle -Pattern 'versionName "([^"]+)"').Matches[0].Groups[1].Value
$apk="..\..\releases\journal\Planner-Journal-$version.apk"
node pack.cjs
if($LASTEXITCODE){throw 'pack failed'}
Push-Location android
try{ & "$tooling\gradle-8.11.1\bin\gradle.bat" :app:assembleRelease --max-workers=4 -x lintVitalRelease *> ../out/release.log
if($LASTEXITCODE){Get-Content ../out/release.log -Tail 35;throw 'build failed'}}finally{Pop-Location}
$dir="$env:LOCALAPPDATA\PersonalPlanner\Signing"
New-Item -ItemType Directory -Path $dir -Force | Out-Null
$key="$dir\android.p12"
if(!(Test-Path "$dir\password.dpapi")){
 if(Test-Path $key){throw 'Missing password'}
 $buf=New-Object byte[] 32
 [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($buf)
 ConvertTo-SecureString ([Convert]::ToBase64String($buf)) -AsPlainText -Force | ConvertFrom-SecureString | Set-Content "$dir\password.dpapi"
}
$secure=Get-Content "$dir\password.dpapi" | ConvertTo-SecureString
$env:PLANNER_SIGNING=([System.Net.NetworkCredential]::new('',$secure)).Password
try{
 if(!(Test-Path $key)){
 & "$env:JAVA_HOME\bin\keytool.exe" -genkeypair -keystore $key -storetype PKCS12 -storepass:env PLANNER_SIGNING -alias planner -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Personal Planner'
 if($LASTEXITCODE){throw 'key generation failed'}
 }
 $tools="$env:ANDROID_HOME\build-tools\35.0.0"
 & "$tools\zipalign.exe" -f -p 4 android\app\build\outputs\apk\release\app-release-unsigned.apk out\aligned.apk
 if($LASTEXITCODE){throw 'alignment failed'}
 & "$tools\apksigner.bat" sign --ks $key --ks-pass env:PLANNER_SIGNING --out out\signed.apk out\aligned.apk
 if($LASTEXITCODE){throw 'signing failed'}
 & "$tools\apksigner.bat" verify --verbose out\signed.apk
 if($LASTEXITCODE){throw 'verification failed'}
 New-Item -ItemType Directory -Force ..\..\releases\journal | Out-Null
 Copy-Item out\signed.apk $apk -Force
 Get-FileHash $apk
}finally{$env:PLANNER_SIGNING=$null}

