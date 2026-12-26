import tarfile, subprocess, tempfile, pathlib, os, json, struct, zipfile, hashlib
here=pathlib.Path(__file__).resolve().parent
desktop=here.parent
version=json.loads((desktop/'package.json').read_text())['version']
deb=desktop.parent/'releases'/f'personal-planner_{version}_amd64.deb'
with tempfile.TemporaryDirectory(dir=here) as tmp:
    subprocess.run(['tar','-xf',os.path.relpath(deb,tmp)],cwd=tmp,check=True)
    p=pathlib.Path(tmp)
    assert (p/'debian-binary').read_bytes()==b'2.0\n'
    with tarfile.open(p/'control.tar.gz') as c:
        assert 'Architecture: amd64' in c.extractfile('./control').read().decode()
    with tarfile.open(p/'data.tar.gz') as t:
        root='./opt/personal-planner/'
        exe=t.getmember(root+'electron')
        assert exe.mode==0o755 and t.getmember(root+'chrome-sandbox').mode==0o4755
        h=t.extractfile(exe).read(20)
        assert h[:5]==b'\x7fELF\x02' and h[18:]==b'\x3e\x00'
        assert t.getmember('./usr/share/applications/personal-planner.desktop')
        for item in t:
            if item.name.startswith(root+'resources/app/') and item.isfile():
                t.extract(item,tmp,filter='data')
    app=p/'opt/personal-planner/resources/app'
    assert not list(app.rglob('*.sqlite'))
    (app/'test.cjs').write_text("""
const fs=require('node:fs'), assert=require('node:assert/strict')
const {open}=require('./storage.cjs')
require('qrcode-terminal')
for(const f of fs.readdirSync('assets').filter(f=>f.endsWith('.js')))new Function(fs.readFileSync('assets/'+f,'utf8'))
let db=open('temp-db',process.cwd())
assert.equal(db.data.schedule.week.flat().length,0)
db.action('plant',['private','','save','Rose','3',''],db.data.rev)
db.backup()
db.close()
db=open('temp-db',process.cwd())
assert.equal(Object.values(db.data.preferences.lists.private)[0].title,'Rose')
db.close()
console.log('PASS: amd64 package, app sources, clean seed, SQLite, backup, reopen')
""")
    subprocess.run([desktop/'node_modules/electron/dist/electron.exe','test.cjs'],cwd=app,env={**os.environ,'ELECTRON_RUN_AS_NODE':'1'},check=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT).stdout.decode()
    print('PASS: amd64 package, app sources, clean seed, SQLite, backup, reopen')

