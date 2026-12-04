import json, os
from pathlib import Path
root=Path("release-evidence")
manifest=json.loads(Path("tests/ui-evidence.json").read_text())
manifest["commit"]=os.environ["GITHUB_SHA"]
def read(path):
    try: return json.loads((root/path).read_text())
    except (ValueError,OSError): return {}
def setcheck(key,ok,artifact,reason):
    exists=(root/artifact).is_file()
    manifest["checks"][key]={"status":"PASS" if ok and exists else "FAIL" if exists else "NOT RUN","artifact":artifact if exists else "","reason":reason}
matrix=read("quality/arena/browser-report.json")
complete=len(matrix.get("rows",[]))==90 and not matrix.get("failures") and all(r.get("passed") for r in matrix.get("rows",[]))
for c in matrix.get("captures",[]):
    if c.get("viewport") in ("desktop","mobile") and c.get("state")!="failure":
        manifest["captures"].append({"route":c["route"],"viewport":c["viewport"],"state":c["state"],"artifact":"quality/arena/"+c["artifact"]})
for key in ("browser","mobile","interaction"):
    setcheck(key,complete,"quality/arena/browser-report.json","90 actual browser/viewport/route checks; physical devices separate" if complete else "Matrix incomplete or unavailable")
polish=read("quality/ui-polish.json")
if isinstance(polish,list) and len(polish)==3:
    for key,field in (("normal_motion","panelMotion"),("reduced_motion","reducedMotion")):
        setcheck(key,all(x.get("passed") and x.get(field) for x in polish),"quality/ui-polish.json","Actual interaction and reduced-motion checks")
summary=read("quality/summary.json")
home=summary.get("homePerformance",{})
performance=bool(home.get("meetsTarget")) and (home.get("coldScore") or 0)>=90 and bool(home.get("allLcpWithinTarget")) and bool(summary.get("lighthouse")) and all((x.get("lcp") or float("inf"))<=2500 and x.get("cls",1)<=0.1 for x in summary["lighthouse"]) and not summary.get("failures") and os.environ.get("QUALITY_RESULT")=="success"
setcheck("performance",performance,"quality/summary.json","Lab: median and cold score >=90, sampled LCP <=2500ms, CLS <=0.1; field CWV/INP not established. Missing or failing metrics cannot be PASS.")
seo=read("seo-parity.json")
setcheck("seo",seo.get("status")=="PASS" and os.environ.get("CHECK_RESULT")=="success","seo-parity.json","Exact protected preview output and route parity; existing production build gate passed separately.")
privacy=read("quality/arena/privacy-report.json")
setcheck("ads_privacy",privacy.get("status")=="PASS","quality/arena/privacy-report.json","Current no-ad candidate: observed local editing, save, PNG and reload network behavior only; no future vendor certification.")
axe=list((root/"check").rglob("*axe*.json"))
if axe and os.environ.get("CHECK_RESULT")=="success":
    setcheck("accessibility",True,str(axe[0].relative_to(root)),"Existing axe audit and functional check passed")
# Approved visual comparison and reference images; documented SAME_AGENT review is permitted by owner
# deliberately remain unset until reviewed evidence exists. Never convert absence to PASS.
(root/"candidate-manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
