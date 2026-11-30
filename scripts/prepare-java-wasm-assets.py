"""Reproduce same-origin Java toolchain from pinned npm tarball + source-based Formatter patch."""
from pathlib import Path
import hashlib, json, gzip, struct, base64, tarfile, tempfile, subprocess, sys
root=Path(__file__).resolve().parents[1]
dest=root/'assets/java-wasm/v0.2.0-p1'
base={'compiler.wasm':'8c37bce1c6fceeaffeffe93e10834309b67c8b6fb58c6f8a24547afe8be67f5d',
      'sdk.bin':'738a82b7d7e7ff8d98b07bb076785da7035847a166afb8446fd150c4efce6103',
      'runtime.bin':'0ed234b66cdde19cb29e6c2865a3636d792d3cf72f102e73a7b3fdede80b79e6'}
files={'compiler.wasm':'compiler.wasm','sdk.bin':'compile-classlib.bin','runtime.bin':'runtime-classlib.bin'}
sha=lambda b:hashlib.sha256(b).hexdigest()
patch=json.loads((root/'scripts/java-wasm/formatter-classes.json').read_text())
dest.mkdir(parents=True,exist_ok=True)
manifest=json.loads((dest/'manifest.json').read_text())
def valid():
    for k,v in manifest.items():
        p=dest/(k+'.gz')
        if not p.exists():return False
        try: raw=gzip.decompress(p.read_bytes())
        except: return False
        if len(raw)!=v['bytes'] or sha(raw)!=v['sha256']:return False
    return True
if valid():
    print('Verified pinned Java assets');sys.exit(0)
with tempfile.TemporaryDirectory() as temp:
    subprocess.run(['npm','pack','@wasm-oj/toolchain-java@0.2.0','--pack-destination',temp],check=True)
    with tarfile.open(next(Path(temp).glob('*.tgz'))) as tar:
        for k,suffix in files.items():
            raw=tar.extractfile('package/assets/java-teavm-0.13.1.'+suffix).read()
            assert sha(raw)==base[k],k+' upstream digest'
            if k=='runtime.bin':
                i=0;out=bytearray();used=set()
                while i<len(raw):
                    start=i;n=struct.unpack_from('>H',raw,i)[0];i+=2
                    key=raw[i:i+n].decode();i+=n
                    length=struct.unpack_from('>I',raw,i)[0];i+=4
                    data=raw[i:i+length];i+=length
                    if key in patch:
                        data=base64.b64decode(patch[key]);used.add(key)
                    out.extend(raw[start:start+2+n]+struct.pack('>I',len(data))+data)
                for key in sorted(set(patch)-used):
                    data=base64.b64decode(patch[key]);name=key.encode()
                    out.extend(struct.pack('>H',len(name))+name+struct.pack('>I',len(data))+data)
                raw=bytes(out)
            assert len(raw)==manifest[k]['bytes'] and sha(raw)==manifest[k]['sha256'],k+' patched digest'
            g=gzip.compress(raw,compresslevel=9,mtime=0)
            (dest/(k+'.gz')).write_bytes(g)
            manifest[k].update(gzipBytes=len(g),gzipSha256=sha(g))
    (dest/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
assert valid()
print('Rebuilt verified Java assets from pinned upstream and compatibility classes')
