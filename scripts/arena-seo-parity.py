"""Compare actual preview build output against the last deployed UI baseline."""
import argparse, hashlib, json
from pathlib import Path
p=argparse.ArgumentParser()
p.add_argument("--baseline",type=Path,required=True)
p.add_argument("--candidate",type=Path,required=True)
p.add_argument("--output",type=Path,required=True)
a=p.parse_args()
def files(root): return {str(f.relative_to(root)):f for f in root.rglob("*") if f.is_file()}
def digest(f): return hashlib.sha256(f.read_bytes()).hexdigest()
old,new=files(a.baseline),files(a.candidate)
r1=json.loads(old["release.json"].read_text());r2=json.loads(new["release.json"].read_text())
allowed={"style.css","app.mjs","release.json"}
changed=sorted(k for k in old.keys() & new.keys() if digest(old[k])!=digest(new[k]))
missing=sorted(old.keys()-new.keys());added=sorted(new.keys()-old.keys())
html=[k for k in old if k.endswith(".html")]
unexpected=[k for k in changed if k not in allowed]
ok=not missing and not added and not unexpected and len(html)==54 and r1["commit"]=="358d7ead9ba83dfbecc4d97f7ba1e6cb84a112f4" and all(r["routes"]==48 and r["mode"]=="preview" and r["indexApproved"]==0 for r in (r1,r2))
report={"status":"PASS" if ok else "FAIL","baseline":r1,"candidate":r2,"htmlFiles":len(html),"identicalHtml":sum(k in new and digest(old[k])==digest(new[k]) for k in html),"missing":missing,"added":added,"changed":changed,"unexpected":unexpected,"meaning":"Exact preview static output parity; production build parity is checked separately. Not indexing or real crawler evidence."}
a.output.parent.mkdir(parents=True,exist_ok=True);a.output.write_text(json.dumps(report,indent=2)+"\n")
print(json.dumps(report));raise SystemExit(0 if ok else 1)
