#!/usr/bin/env python3
"""Emit push_files payload JSON for yasen0104/snowglobe-butler."""
import json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
paths = ["README.md", "LICENSE", "server.js", "public/index.html",
         ".gitignore", "docs/SUBMISSION.md", "docs/DEMO_SCRIPT.md",
         "docs/DEPLOY_CHECKLIST.md", "docs/READY_TO_SUBMIT.md",
         "docs/make_push_payload.py"]
files = [{"path": p, "content": (root / p).read_text()} for p in paths]
print(json.dumps({"owner": "yasen0104", "repo": "snowglobe-butler",
                  "branch": "main", "message": "Snowglobe Butler: Hack-mas 2026 entry",
                  "files": files}))
