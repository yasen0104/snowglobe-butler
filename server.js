// Snowglobe Butler — a personal agent that lives on a Fly.io Sprite.
// Zero dependencies: Node 18+ standard library only.
// Connector: GitHub via the Sprites gateway (the token never enters the Sprite).
// Locally (no Sprite), it falls back to clearly-labeled demo data.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = process.env.PORT || 8080;
const DATA = path.join(__dirname, 'data', 'state.json');
const GATEWAYS = [
  process.env.SPRITES_GATEWAY,                    // explicit override
  'http://sprite.internal/v1/gateway',            // Sprites 2
  'https://api.sprites.dev/v1/gateway',           // Sprites 1
].filter(Boolean);

function load() {
  try { return JSON.parse(fs.readFileSync(DATA, 'utf8')); }
  catch { return { tasks: [], notes: [], log: [] }; }
}
function save(s) { fs.mkdirSync(path.dirname(DATA), { recursive: true }); fs.writeFileSync(DATA, JSON.stringify(s, null, 2)); }
let state = load();
if (!state.tasks.length) {
  state.tasks = [
    { id: 1, text: 'Water the snow globe', done: false, created: Date.now() },
    { id: 2, text: 'Review the oldest open PR', done: false, created: Date.now() },
  ];
  save(state);
}

// ---- Sprites connector discovery (GitHub) ----
let connectorCache = null;
async function discoverGitHub() {
  if (connectorCache) return connectorCache;
  for (const gw of GATEWAYS) {
    try {
      const r = await fetch(`${gw}/list`, { signal: AbortSignal.timeout(2500) });
      if (!r.ok) continue;
      const j = await r.json();
      const conns = j.connections || j || [];
      const gh = (Array.isArray(conns) ? conns : []).find(c =>
        (c.provider || '').toLowerCase() === 'github' && (c.gateway_base_url || c.id));
      if (gh) {
        connectorCache = { base: gh.gateway_base_url || `${gw}/github/${gh.id}`, gateway: gw };
        return connectorCache;
      }
    } catch { /* not on a Sprite, or gateway unreachable -> demo mode */ }
  }
  return null;
}

const DEMO = {
  user: 'demo-user',
  repos: [
    { full_name: 'demo-user/snowglobe', open_issues_count: 3, pushed_at: new Date(Date.now() - 864e5).toISOString() },
    { full_name: 'demo-user/embervale', open_issues_count: 1, pushed_at: new Date(Date.now() - 6 * 864e5).toISOString() },
    { full_name: 'demo-user/butler-notes', open_issues_count: 0, pushed_at: new Date(Date.now() - 21 * 864e5).toISOString() },
  ],
  issues: [
    { title: 'Demo: stale PR needs a review', repo: 'demo-user/snowglobe', ageDays: 9, kind: 'PR' },
    { title: 'Demo: bug report with no reply', repo: 'demo-user/embervale', ageDays: 4, kind: 'issue' },
  ],
};

async function githubBrief() {
  const conn = await discoverGitHub();
  if (!conn) return { mode: 'demo', ...DEMO };
  try {
    const get = async p => {
      const r = await fetch(conn.base + p, { headers: { accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(6000) });
      if (!r.ok) throw new Error(`gateway ${r.status}`);
      return r.json();
    };
    const me = await get('/user');
    const repos = await get('/user/repos?sort=pushed&per_page=10');
    const issues = [];
    for (const repo of repos.slice(0, 5)) {
      const list = await get(`/repos/${repo.full_name}/issues?state=open&per_page=10`).catch(() => []);
      for (const it of list) issues.push({
        title: it.title, repo: repo.full_name,
        ageDays: Math.floor((Date.now() - new Date(it.created_at)) / 864e5),
        kind: it.pull_request ? 'PR' : 'issue',
      });
    }
    issues.sort((a, b) => b.ageDays - a.ageDays);
    return { mode: 'live', user: me.login, repos, issues: issues.slice(0, 8) };
  } catch (e) {
    return { mode: 'demo', error: String(e.message || e), ...DEMO };
  }
}

function briefText(gh) {
  const open = state.tasks.filter(t => !t.done);
  const stale = gh.issues.filter(i => i.ageDays >= 3);
  const lines = [
    `Good day. ${open.length} task(s) open${open.length ? ': ' + open.map(t => t.text).join('; ') : ''}.`,
    gh.mode === 'live'
      ? `GitHub (@${gh.user}, via Sprites connector — no token on this Sprite): ${gh.repos.length} recent repos, ${gh.issues.length} open item(s)${stale.length ? `, ${stale.length} stale (3+ days): ` + stale.map(i => `${i.kind} "${i.title}" in ${i.repo} (${i.ageDays}d)`).join('; ') : ''}.`
      : `GitHub connector not reachable here, so this is demo data. On a Sprite with the GitHub connector granted, I read your real repos through the gateway.`,
  ];
  return lines.join('\n');
}

async function handleCommand(cmd) {
  const c = cmd.trim();
  const lower = c.toLowerCase();
  let m;
  if ((m = c.match(/^(?:add task|task|todo)[:\s]+(.+)/i))) {
    const t = { id: Date.now(), text: m[1], done: false, created: Date.now() };
    state.tasks.push(t); save(state);
    return `Added task: ${t.text}`;
  }
  if ((m = c.match(/^(?:done|finish|complete)[:\s]+(.+)/i))) {
    const t = state.tasks.find(t => !t.done && t.text.toLowerCase().includes(m[1].toLowerCase()));
    if (!t) return `No open task matching "${m[1]}".`;
    t.done = true; save(state);
    return `Done: ${t.text} 🎄`;
  }
  if ((m = c.match(/^(?:note|remember)[:\s]+(.+)/i))) {
    state.notes.push({ text: m[1], created: Date.now() }); save(state);
    return `Noted. I live on your Sprite, so I'll still remember this after I sleep.`;
  }
  if (/^(tasks|list|todo list)$/i.test(lower))
    return state.tasks.filter(t => !t.done).map(t => `• ${t.text}`).join('\n') || 'No open tasks. Suspiciously tidy.';
  if (/^(notes|remember what)$/i.test(lower))
    return state.notes.map(n => `• ${n.text}`).join('\n') || 'No notes yet.';
  if (/brief|morning|status|repos|github|issues|prs?/.test(lower)) return briefText(await githubBrief());
  if (/help/.test(lower))
    return 'Try: "brief" · "add task: …" · "done: …" · "tasks" · "note: …" · "notes"';
  return `I heard "${c}". I am a small butler in a snow globe; try "help".`;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const json = (code, obj) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(obj)); };
  try {
    if (url.pathname === '/api/state') return json(200, { tasks: state.tasks, notes: state.notes });
    if (url.pathname === '/api/brief') { const gh = await githubBrief(); return json(200, { mode: gh.mode, text: briefText(gh), github: gh }); }
    if (url.pathname === '/api/command' && req.method === 'POST') {
      let body = ''; for await (const ch of req) body += ch;
      const { command } = JSON.parse(body || '{}');
      const reply = await handleCommand(String(command || ''));
      state.log.push({ command, reply, at: Date.now() }); save(state);
      return json(200, { reply });
    }
    if (url.pathname === '/healthz') return json(200, { ok: true });
    const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    const fp = path.join(__dirname, 'public', path.basename(file));
    if (fs.existsSync(fp)) {
      res.writeHead(200, { 'content-type': fp.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/plain' });
      return res.end(fs.readFileSync(fp));
    }
    res.writeHead(404); res.end('not found');
  } catch (e) { json(500, { error: String(e.message || e) }); }
});
server.listen(PORT, () => console.log(`Snowglobe Butler listening on :${PORT}`));
