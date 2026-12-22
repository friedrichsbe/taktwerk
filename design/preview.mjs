// Lokale Vorschau der Entwürfe ohne die Canvas-Laufzeit: http://localhost:8124/
// "?still" zeigt ein Standbild, sonst läuft die Animation.
import { createServer } from 'node:http';
import { readdirSync, readFileSync } from 'node:fs';

// Vorgabe sind die drei Richtungen, `node design/preview.mjs ankommen` zeigt die Entwürfe für 0.3.
const folder = process.argv[2] ?? 'canvas';
const files = readdirSync(new URL(`./${folder}/project/`, import.meta.url)).filter((f) => f.endsWith('.dc.html'));
const boards = Object.fromEntries(files.map((f) => [f, f.replace('.dc.html', '')]));

function page(name, still) {
  const src = readFileSync(new URL(`./${folder}/project/${name}.dc.html`, import.meta.url), 'utf8');
  const body = src.split('<x-dc>')[1].split('</x-dc>')[0];
  const helmet = body.split('<helmet>')[1].split('</helmet>')[0];
  const template = body.split('</helmet>')[1].replace(/onClick="\{\{\s*(\w+)\s*\}\}"/g, 'data-click="$1"');
  const code = src.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];
  return `<!doctype html><meta charset="utf-8"><title>${name}</title>${helmet}<div id="root"></div><script>
class DCLogic { constructor() { this.props = {}; } setState(s) { Object.assign(this.state, typeof s === 'function' ? s(this.state) : s); draw(); } }
${code}
const template = ${JSON.stringify(template).replace(/</g, '\\u003c')};
const c = new Component();
function draw() { const v = c.renderVals(); document.getElementById('root').innerHTML = template.replace(/\\{\\{\\s*(\\w+)\\s*\\}\\}/g, (_, k) => v[k] ?? ''); }
document.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-click]'); if (b) c.renderVals()[b.dataset.click](); });
draw(); ${still ? '' : 'c.componentDidMount?.();'}
</script>`;
}

createServer((request, response) => {
  const url = new URL(request.url, 'http://x');
  const name = boards[url.pathname.slice(1)];
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
  if (name) return response.end(page(name, url.searchParams.has('still')));
  const q = url.search;
  response.end(`<!doctype html><title>Entwürfe</title><body style="margin:0;display:flex;gap:20px;padding:20px;background:#777">${Object.keys(boards)
    .map((k) => `<iframe src="/${k}${q}" title="${k}" width="390" height="844" style="border:0;flex:none"></iframe>`)
    .join('')}`);
}).listen(8124, '127.0.0.1', () => console.log('Vorschau: http://localhost:8124'));
