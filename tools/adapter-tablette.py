"""Injecter uniquement la feuille tablette sur une Alpha 1.5.1 authentifiée."""
import hashlib
from pathlib import Path
import sys
HERE = Path(__file__).resolve().parent
REFERENCE_SHA = "608c7c250933e194f1fe24330454b0d3252a97e67f9df10cae7f5c279fb36106"
base = Path(sys.argv[1]).read_bytes()
assert hashlib.sha256(base).hexdigest() == REFERENCE_SHA, "Mauvaise version de départ"
marker = b"</style></head>"
assert base.count(marker) == 1
css = (HERE / 'tablette.css').read_bytes()
modified = base.replace(marker, b"\n" + css + marker, 1)
for name in sys.argv[2:]:
    Path(name).write_bytes(modified)
print(hashlib.sha256(modified).hexdigest())
