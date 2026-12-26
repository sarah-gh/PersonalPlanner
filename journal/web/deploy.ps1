# Builds the online demo and publishes web/dist to the gh-pages branch of the GitHub repo.
# Each deploy is a normal commit on top of gh-pages (no force push); main is untouched.
$ErrorActionPreference='Stop'
$journal=(Resolve-Path "$PSScriptRoot\..").Path
$remote=(git -C $journal remote get-url origin)
$env:ELECTRON_RUN_AS_NODE='1'
& "$journal\node_modules\electron\dist\electron.exe" "$journal\web\build.cjs"
if($LASTEXITCODE){throw 'build failed'}
Remove-Item Env:\ELECTRON_RUN_AS_NODE
$version=(Get-Content "$journal\package.json" -Raw | ConvertFrom-Json).version
$work=Join-Path ([IO.Path]::GetTempPath()) "planner-journal-pages"
if(Test-Path $work){Remove-Item $work -Recurse -Force}
New-Item -ItemType Directory $work | Out-Null
Push-Location $work
try{
 git init -q
 git remote add origin $remote
 if(git ls-remote --heads origin gh-pages){git fetch -q origin gh-pages;git checkout -q -b gh-pages FETCH_HEAD}else{git checkout -q --orphan gh-pages}
 Get-ChildItem -Force | ? { $_.Name -ne '.git' } | Remove-Item -Recurse -Force
 Copy-Item "$journal\web\dist\*" . -Recurse -Force
 Copy-Item "$journal\web\dist\.nojekyll" . -Force
 git add -A
 git commit -q -m "Deploy online demo $version"
 if($LASTEXITCODE){throw 'nothing to deploy'}
 git push -q origin gh-pages
 if($LASTEXITCODE){throw 'push failed'}
 git log --format='%h %an %s' -1
}finally{Pop-Location;Remove-Item $work -Recurse -Force -ErrorAction SilentlyContinue}
