import zipfile, json, struct, pathlib, subprocess, shutil
p=pathlib.Path("artifacts/exports")
with zipfile.ZipFile(p/"football-exports.zip") as z:
    assert z.testzip() is None
    assert set(z.namelist())=={"lineup-1080x1080.png","lineup-1080x1350.png","lineup-1920x1080.png","manifest.json"}
    for name in z.namelist():
        if name.endswith(".png"):
            data=z.read(name)
            assert data[:8]==b"\x89PNG\r\n\x1a\n"
            assert struct.unpack(">II",data[16:24])==tuple(map(int,name[7:-4].split("x")))
    assert not json.loads(z.read("manifest.json"))["failures"]
for name in ["lineup.pdf","team-sheet.pdf","match-report.pdf"]:
    assert (p/name).read_bytes().startswith(b"%PDF-1.4")
    if shutil.which("pdfinfo"):
        subprocess.run(["pdfinfo",str(p/name)],check=True)
    if shutil.which("pdftoppm"):
        subprocess.run(["pdftoppm","-f","1","-l","1","-scale-to","800","-png",str(p/name),str(p/name.with_suffix(".preview") if isinstance(name,pathlib.Path) else p/(name+".preview"))],check=True)
print("Independent ZIP extraction, PNG dimensions, PDF header and available PDF decoder verified.")

with zipfile.ZipFile(p/"football-exports-partial.zip") as z:
    assert z.testzip() is None
    manifest=json.loads(z.read("manifest.json"))
    assert manifest["cancelled"] is True
    assert set(z.namelist())==set(manifest["completed"])|{"manifest.json"}
print("Cancelled archive opens, manifest matches completed entries.")
