"""Package a verified Electron 40.10.3 archive on macOS."""
from pathlib import Path
import hashlib, plistlib, shutil, subprocess, sys, tempfile, zipfile

digests = {
    'macOS-arm64': 'dfb6a853acdc547b6eedc97fa4a30693dba0bd310ab673e436b08b890772b529',
    'Windows-x64': '50bbb5a88f8553ec2d0219e7019ff391f5cc6e2af7795007ac27ae4a2ee73b0b',
}
platform, archive = sys.argv[1:]
if hashlib.sha256(Path(archive).read_bytes()).hexdigest() != digests[platform]:
    sys.exit('Electron checksum mismatch')
mac = platform == 'macOS-arm64'
dest = Path('dist') / f'Flux-{platform}.zip'
dest.parent.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    if mac:
        subprocess.run(['ditto','-x','-k',archive,tmp], check=True)
        package = (root/'Electron.app').rename(root/'Flux.app')
        resources = package/'Contents/Resources'
        info = package/'Contents/Info.plist'
        props = plistlib.loads(info.read_bytes())
        props.update(CFBundleIdentifier='local.flux.traffic',CFBundleName='Flux',CFBundleDisplayName='Flux',CFBundleIconFile='Flux.icns',CFBundleVersion='0.2.2',CFBundleShortVersionString='0.2.2')
        info.write_bytes(plistlib.dumps(props))
        shutil.copy('Flux.icns',resources)
        for name in ['LICENSE','LICENSES.chromium.html']:
            shutil.copy(root/name,resources)
    else:
        package = root/'Flux'
        with zipfile.ZipFile(archive) as z:
            z.extractall(package)
        (package/'electron.exe').rename(package/'Flux.exe')
        resources = package/'resources'
    (resources/'default_app.asar').unlink()
    app = resources/'app'
    app.mkdir()
    shutil.copytree('icons',app/'icons',ignore=shutil.ignore_patterns('.*'))
    for name in 'app.js flux_meter.wasm index.html main.cjs attribution.cjs preload.cjs package.json Flux.png style.css fusion.css themes.css LICENSE'.split():
        shutil.copy(name,app)
    if mac:
        subprocess.run(['codesign','--force','--deep','--sign','-',package],check=True)
        subprocess.run(['codesign','--verify','--deep',package],check=True)
        subprocess.run(['ditto','-c','-k','--keepParent',package,dest],check=True)
    else:
        shutil.make_archive(str(dest.with_suffix('')),'zip',root,'Flux')
with zipfile.ZipFile(dest) as z:
    assert z.testzip() is None
print(hashlib.sha256(dest.read_bytes()).hexdigest(),dest.name)
