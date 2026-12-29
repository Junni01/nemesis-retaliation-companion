"""Run after editing dist files and before packaging a release."""
from pathlib import Path
import hashlib,re
root=Path(__file__).resolve().parents[1]/'dist'
h=hashlib.sha256()
for p in sorted(root.rglob('*')):
    if p.is_file() and p.name!='sw.js':
        h.update(p.relative_to(root).as_posix().encode())
        h.update(p.read_bytes())
p=root/'sw.js'
p.write_text(re.sub(r"const CACHE = '[^']+';", "const CACHE = 'retaliation-shell-"+h.hexdigest()[:16]+"';",p.read_text()))
