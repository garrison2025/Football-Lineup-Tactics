"""Check exact static preview output against the reviewed deployed-release digest.
Baseline: run 47284191291, preview-dist artifact 15817645510, commit 358d7ea.
Captured and compared against candidate artifact 15819644225 on 2026-12-04.
Digest persists after ephemeral Actions artifacts expire. No external requests.
"""
import argparse, hashlib, json
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument("--candidate",type=Path,required=True)
p.add_argument("--output",type=Path,required=True)
a=p.parse_args()
allowed={"style.css","app.mjs","release.json"}
files={f.relative_to(a.candidate).as_posix():f for f in a.candidate.rglob("*") if f.is_file()}
def sha(data): return hashlib.sha256(data).hexdigest()
def aggregate(paths): return sha("".join(k+"\0"+sha(files[k].read_bytes())+"\n" for k in sorted(paths)).encode())
expected={"pathDigest":"dc92bda18d29ebf075dd97e60ed9ec899365dbb14491ae20e4058155ec95017a","protectedDigest":"756875d4c5f8af15dadcfe66a41ef1ce548f65ca0b573f164025faa1f6f53ba3","htmlDigest":"153a1729f349761f9bb2f1bdbe19c84a0f8215602a812cf9d21204b2ee54382b","protectedCount":219,"htmlCount":54}
protected=sorted(set(files)-allowed)
html=[k for k in protected if k.endswith(".html")]
observed={"pathDigest":sha("\n".join(sorted(files)).encode()),"protectedDigest":aggregate(protected),"htmlDigest":aggregate(html),"protectedCount":len(protected),"htmlCount":len(html)}
try:r=json.loads(files["release.json"].read_text())
except (KeyError,ValueError,OSError):r={}
ok=expected==observed and r.get("routes")==48 and r.get("mode")=="preview" and r.get("indexApproved")==0
report={"status":"PASS" if ok else "FAIL","baselineCommit":"358d7ead9ba83dfbecc4d97f7ba1e6cb84a112f4","baselineRun":47284191291,"baselineArtifact":15817645510,"candidate":r,"expected":expected,"observed":observed,"identicalHtml":54 if expected["htmlDigest"]==observed["htmlDigest"] and len(html)==54 else None,"permittedChanges":sorted(allowed),"meaning":"Exact static preview route/content parity; production indexing and live crawlers are separate."}
a.output.parent.mkdir(parents=True,exist_ok=True)
a.output.write_text(json.dumps(report,indent=2)+"\n")
print(json.dumps(report))
raise SystemExit(0 if ok else 1)
