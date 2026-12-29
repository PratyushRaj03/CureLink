"""Run at the repository root with Python 3 and Git. Only committed blobs are packaged."""
import hashlib
import pathlib
import subprocess
import sys
import zipfile

def git(*args):
    return subprocess.check_output(["git", *args])

revision = git("rev-parse", "--verify", (sys.argv[1] if len(sys.argv)>1 else "HEAD")+"^{commit}").decode().strip()
dest = pathlib.Path("release-artifacts")
dest.mkdir(exist_ok=True)
name = "CureLink-v2.0.0-rc.1-"+revision[:12]
archive = dest / (name+".zip")
paths = git("ls-tree", "-r", "--name-only", revision, "--", "backend", "frontend", "docs", "demo-api", "LICENSE",
            "README.md", "CHANGELOG.md", "scripts/package-demo.py", "scripts/check-demo.mjs", ".github/workflows/ci.yml",
            "package.json", "package-lock.json", ".gitignore").decode().splitlines()
allowed = {".ts",".tsx",".mjs",".cjs",".js",".css",".json",".html",".svg",".png",".md",".py",".yml",".txt"}
with zipfile.ZipFile(archive,"x",compression=zipfile.ZIP_STORED) as out:
    for path in sorted(paths):
        if path.startswith("docs/") and path.split("/")[1] not in {
            "CURELINK_V2_WORKFLOW.md","demo","ARCHITECTURE.md","API.md","DEPLOYMENT.md","SECURITY_AND_PRIVACY.md",
            "TESTING.md","PHASE2.md","RELEASE.md","PORTFOLIO.md","DATA_PROVENANCE.md"}:
            continue
        p=pathlib.PurePosixPath(path)
        if p.name not in {"LICENSE",".gitignore",".env.example"} and (p.suffix not in allowed or p.name.startswith(".")):
            raise ValueError(path)
        content=git("cat-file","blob",revision+":"+path)
        if any(x in content for x in [b"-----BEGIN "+b"PRIVATE KEY-----",b"gh"+b"p_",b"github_"+b"pat_"]) and p.suffix not in {".png",".traineddata"}:
            raise ValueError("Review suspected credential in "+path)
        item=zipfile.ZipInfo(name+"/"+path,(2026,1,1,0,0,0))
        item.create_system=3
        item.external_attr=0o100644 << 16
        out.writestr(item,content)
with zipfile.ZipFile(archive) as check:
    assert check.testzip() is None
    print(len(check.namelist()),"files")
digest=hashlib.sha256(archive.read_bytes()).hexdigest()
with archive.with_suffix(".zip.sha256").open("x", encoding="ascii",newline="\n") as checksum:
    checksum.write(digest+"  "+archive.name+"\n")
print(digest,archive)
