# Builds a shareable Windows zip of Planner Journal.
# The zip holds only code and a blank notebook: no planning files, no AGENTS.md text,
# no database. Set PLANNER_INCLUDE_DIGI=1 to include the locally supplied Digi fonts.
$ErrorActionPreference='Stop'
$journal=(Resolve-Path "$PSScriptRoot\..").Path
$version=(Get-Content "$journal\package.json" -Raw | ConvertFrom-Json).version
$out="$journal\..\releases\journal"
$stage=Join-Path ([IO.Path]::GetTempPath()) "planner-journal-$version"
if(Test-Path $stage){Remove-Item $stage -Recurse -Force}
New-Item -ItemType Directory -Force $stage,$out | Out-Null

Copy-Item "$journal\node_modules\electron\dist\*" $stage -Recurse
Rename-Item "$stage\electron.exe" 'Planner Journal.exe'
Remove-Item "$stage\resources\default_app.asar" -ErrorAction SilentlyContinue
$app="$stage\resources\app"
New-Item -ItemType Directory -Force $app | Out-Null
foreach($f in 'package.json','storage.cjs','house.cjs','wifi.cjs','replica.js','schedule.js','actions.cjs','planner.cjs','desktop.cjs','planner.html'){Copy-Item "$journal\$f" $app}
Copy-Item "$journal\assets" $app -Recurse
if($env:PLANNER_INCLUDE_DIGI -eq '1'){
 foreach($font in 'digipaeez.ttf','diginegare.ttf','digiravi.ttf'){
  if(!(Test-Path -LiteralPath "$app\assets\fonts\$font" -PathType Leaf)){throw "Missing font: $font"}
 }
}else{
Get-ChildItem "$app\assets\fonts" -Filter 'digi*' | Remove-Item
$utf8=New-Object Text.UTF8Encoding $false
$book=[IO.File]::ReadAllText("$app\assets\book.js").Replace(",'digipaeez','diginegare','digiravi'",",'ganj','arefruqaa','ganj'")
$book=[regex]::Replace($book,",8:tr\('\u062F\u06CC\u062C\u06CC[^}]+",'')
[IO.File]::WriteAllText("$app\assets\book.js",$book,$utf8)
$css=[regex]::Replace([IO.File]::ReadAllText("$app\assets\book.css"),'(?m)^@font-face\{font-family:digi.*$','')
[IO.File]::WriteAllText("$app\assets\book.css",$css,$utf8)
}
New-Item -ItemType Directory -Force "$app\node_modules" | Out-Null
Copy-Item "$journal\node_modules\qrcode-terminal" "$app\node_modules" -Recurse

# Blank notebook: the 'blank' marker tells storage seed() to start with an empty week.
New-Item -ItemType Directory -Force "$app\planning\weekly-reviews" | Out-Null
foreach($f in 'AGENTS.md','planning\blank','planning\weekly-plan.md','planning\language-learning.md','planning\progress.md','planning\career-roadmap.md','planning\weekly-reviews\.keep'){[IO.File]::WriteAllBytes("$app\$f",[byte[]]@())}

$zip="$out\Planner-Journal-Windows-$version.zip"
if(Test-Path $zip){Remove-Item $zip}
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::CreateFromDirectory($stage,$zip,'Optimal',$false)
Remove-Item $stage -Recurse -Force
Get-FileHash $zip
