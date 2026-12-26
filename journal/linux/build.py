"""Build a Debian package from the pinned Electron Linux x64 release (no Linux build host needed)."""
from pathlib import Path
from io import BytesIO
import os, hashlib, json, tarfile, time, zipfile, shutil, tempfile, re

here = Path(__file__).resolve().parent
desktop = here.parent
version = json.loads((desktop/'package.json').read_text())['version']
include_digi = os.environ.get('PLANNER_INCLUDE_DIGI') == '1'
if include_digi:
    for font in ('digipaeez.ttf', 'diginegare.ttf', 'digiravi.ttf'):
        if not (desktop/'assets'/'fonts'/font).is_file():
            raise FileNotFoundError(font)
runtime = desktop/'node_modules/electron'
electron = json.loads((runtime/'package.json').read_text())['version']
# The pinned Electron archive is shared with the main app (checked by hash below).
archive = here/'electron-x64.zip' if (here/'electron-x64.zip').exists() else desktop.parent/'desktop'/'linux'/'electron-x64.zip'
expected = json.loads((runtime/'checksums.json').read_text())[f'electron-v{electron}-linux-x64.zip']
def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()
if digest(archive) != expected:
    raise RuntimeError('Unexpected Electron archive')
out = desktop.parent/'releases'/'journal'/f'planner-journal_{version}_amd64.deb'
out.parent.mkdir(parents=True,exist_ok=True)
base = './opt/planner-journal/'
app = base+'resources/app/'
stamp = int(time.time())
size = 0
directories = set()

def add(tar, name, data=b'', mode=0o644):
    global size
    parent = name.rstrip('/').rsplit('/',1)[0]
    if parent!='.' and parent not in directories:
        add(tar,parent+'/')
    if name.endswith('/'):
        if name.rstrip('/') in directories:
            return
        directories.add(name.rstrip('/'))
    info = tarfile.TarInfo(name)
    info.mode, info.mtime = mode, stamp
    info.uname = info.gname = 'root'
    if name.endswith('/'):
        info.type = tarfile.DIRTYPE
        info.mode = 0o755
    info.size = len(data)
    size += (len(data)+1023)//1024
    tar.addfile(info,BytesIO(data))

def build_data(t):
    with zipfile.ZipFile(archive) as z:
        for entry in z.infolist():
            name = entry.filename
            if name.startswith('/') or '..' in Path(name).parts or name=='resources/default_app.asar':
                continue
            mode = 0o755 if (entry.external_attr>>16)&0o111 else 0o644
            if name=='chrome-sandbox':
                mode=0o4755
            add(t,base+name,z.read(entry),mode)
    for f in ['package.json','storage.cjs','house.cjs','wifi.cjs','replica.js','schedule.js','actions.cjs','planner.cjs','desktop.cjs','planner.html']:
        add(t,app+f,(desktop/f).read_bytes())
    for root in ('assets','node_modules/qrcode-terminal'):
        for f in sorted((desktop/root).rglob('*')):
            if not f.is_file() or (not include_digi and f.name.startswith('digi')) or f.name.startswith('.'):
                continue
            rel=f.relative_to(desktop).as_posix()
            data=f.read_bytes()
            if not include_digi and rel=='assets/book.js':
                text=data.decode().replace(",'digipaeez','diginegare','digiravi'",",'ganj','arefruqaa','ganj'")
                data=re.sub(r",8:tr\('دیجی[^}]+","",text).encode()
            if not include_digi and rel=='assets/book.css':
                data=re.sub(rb'^@font-face\{font-family:digi.*$',b'',data,flags=re.M)
            add(t,app+rel,data)
    for f in ('AGENTS.md','planning/blank','planning/weekly-plan.md','planning/language-learning.md','planning/progress.md','planning/career-roadmap.md','planning/weekly-reviews/.keep'):
        add(t,app+f)
    add(t,'./usr/share/applications/planner-journal.desktop',b"""[Desktop Entry]
Type=Application
Name=Planner Journal
Comment=Offline weekly planner and shared tasks
Exec=/opt/planner-journal/electron
Icon=planner-journal
Terminal=false
Categories=Office;Calendar;
""")
    add(t,'./usr/share/pixmaps/planner-journal.png',(desktop/'assets/diary.png').read_bytes())

def member(deb,name,p):
    length=p.stat().st_size
    deb.write(f'{name+"/":16}{stamp:<12}{0:<6}{0:<6}{"100644":8}{length:<10}\x60\n'.encode())
    with p.open('rb') as f:
        shutil.copyfileobj(f,deb)
    if length%2: deb.write(b'\n')

with tempfile.TemporaryDirectory(dir=here) as work:
    tmp=Path(work)
    (tmp/'debian-binary').write_bytes(b'2.0\n')
    with tarfile.open(tmp/'data.tar.gz','w:gz',format=tarfile.GNU_FORMAT,compresslevel=3) as t:
        build_data(t)
    with tarfile.open(tmp/'control.tar.gz','w:gz',format=tarfile.GNU_FORMAT) as t:
        add(t,'./control',f"""Package: planner-journal
Version: {version}
Section: utils
Priority: optional
Architecture: amd64
Maintainer: Personal Planner <planner@localhost>
Installed-Size: {size}
Depends: libc6 (>= 2.31), libgtk-3-0t64 | libgtk-3-0, libnss3, libnspr4, libasound2t64 | libasound2, libx11-6, libxext6, libxfixes3, libxrandr2, libxcomposite1, libxdamage1, libxkbcommon0, libxcb1, libgbm1, libdrm2, libdbus-1-3, libcups2t64 | libcups2, libatk-bridge2.0-0t64 | libatk-bridge2.0-0, libsecret-1-0, libxss1, libstdc++6
Recommends: gnome-keyring | kwalletmanager, fonts-noto-color-emoji
Description: Planner Journal, a collage-style desktop notebook
 Offline bilingual notebook with SQLite storage and local network sync.
""".encode())
    with (tmp/'output.deb').open('wb') as deb:
        deb.write(b'!<arch>\n')
        for name in ['debian-binary','control.tar.gz','data.tar.gz']:
            member(deb,name,tmp/name)
    (tmp/'output.deb').replace(out)
print(out,digest(out))
