# Hack-mas ready-to-submit package (prepared 2026-12-28)

Status: Sprite deployed & live-verified (https://snowglobe-butler-capii.sprites.app, private, Fly login required).
Remaining: (1) create public GitHub repo `snowglobe-butler` (browser, GitHub login saved in Secure Vault — connector create_repository returns 403), (2) push files (script below / connector push_files), (3) record 60s demo per DEMO_SCRIPT.md, post tagging @flydotio — CONFIRM WITH USER BEFORE POSTING, (4) submit form — CONFIRM BEFORE SUBMITTING. Deadline 2027-01-02 17:00 JST.

## Form fields (fill verbatim)
- Code link: https://github.com/yasen0104/snowglobe-butler  (after creation+push)
- Demo link: [demo post URL after posting]
- Description: Snowglobe Butler is a personal agent that lives on a Sprite in the ugliest sweater imaginable: it remembers your tasks and notes across sleeps, and briefs you on stale GitHub PRs/issues through a Sprites connector — so the GitHub token never enters the snow globe.

## Demo post draft (confirm before posting)
🎄 Meet Snowglobe Butler: my personal agent lives on a @flydotio Sprite, wears a gloriously ugly sweater, remembers my tasks while it sleeps, and checks GitHub through a Sprites connector — no token inside the globe to steal. Built for Hack-mas. [demo link/video]

## Files to push (7, all text, no personal data — verified by grep 2026-12-28)
README.md, LICENSE, server.js, public/index.html, .gitignore, docs/SUBMISSION.md, docs/DEMO_SCRIPT.md, docs/DEPLOY_CHECKLIST.md
Exclude: data/state.json (runtime state, gitignored).

## Push once repo exists (connector, from this machine)
python3 docs/make_push_payload.py > /tmp/push.json
/opt/hatch/bin/github call-tool --name push_files --arguments-json "$(cat /tmp/push.json)"
Then verify: search_repositories user:yasen0104 snowglobe-butler; get_file_contents README.md.
Note: new empty repo may need an initial commit/branch main — if push_files fails on empty repo, create repo with "Add a README" unchecked is preferred; if branch missing, create_branch main first or init via web UI.
