$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
$base=Join-Path $env:LOCALAPPDATA 'Programs\PersonalPlannerJournal'
$target=Join-Path $base 'Desktop'
$exe=Join-Path $target 'Personal Planner Journal.exe'
if(Get-Process -Name 'Personal Planner Journal' -ErrorAction SilentlyContinue){throw 'Close Personal Planner Journal before updating.'}
$stage=Join-Path $base ([guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $stage -Force | Out-Null
Copy-Item -Path 'node_modules\electron\dist\*' -Destination $stage -Recurse
Rename-Item -LiteralPath (Join-Path $stage 'electron.exe') -NewName 'Personal Planner Journal.exe'
$app=Join-Path $stage 'resources\app'
New-Item -ItemType Directory -Path "$app\node_modules" -Force | Out-Null
Copy-Item -Path 'node_modules\qrcode-terminal' -Destination "$app\node_modules" -Recurse
Copy-Item -Path 'package.json','storage.cjs','house.cjs','wifi.cjs','replica.js','schedule.js','actions.cjs','planner.cjs','desktop.cjs','planner.html','..\AGENTS.md','..\planning','assets' -Destination $app -Recurse
[IO.File]::WriteAllText("$app\source.txt",(Split-Path -Parent $PSScriptRoot))
if(Test-Path $target){
 if(!(Test-Path "$target\resources\app\storage.cjs")){throw 'Unknown installation directory'}
 Rename-Item -LiteralPath $target -NewName ('previous-'+[guid]::NewGuid().ToString())
}
Rename-Item -LiteralPath $stage -NewName 'Desktop'
$w=New-Object -ComObject WScript.Shell
foreach($folder in @('Desktop','Programs')){
 $link=$w.CreateShortcut((Join-Path ([Environment]::GetFolderPath($folder)) 'Personal Planner Journal.lnk'))
 $link.TargetPath=$exe
 $link.WorkingDirectory=$target
 $link.Save()
}
Get-Item $exe | Select-Object FullName,Length

