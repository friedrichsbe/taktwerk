// Kleiner Testserver ohne Abhängigkeiten.
//   node serve.mjs         nur dieser PC:        http://localhost:8123
//   node serve.mjs --lan   auch das Handy im WLAN: https://<PC-Adresse>:8443 (selbst signiertes Zertifikat)
import { createServer as http } from 'node:http';
import { createServer as https } from 'node:https';
import { readFile } from 'node:fs/promises';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { networkInterfaces } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const files = { '/': 'index.html', '/index.html': 'index.html', '/app.js': 'app.js', '/analyse.js': 'analyse.js', '/engine.worklet.js': 'engine.worklet.js' };

// Nur die Dateien aus der Liste werden ausgeliefert, nichts sonst vom PC.
async function handle(request, response) {
  const name = files[new URL(request.url, 'http://x').pathname];
  if (!name) return response.writeHead(404).end('Nicht gefunden');
  const type = name.endsWith('.html') ? 'text/html' : 'text/javascript';
  response.writeHead(200, { 'content-type': `${type}; charset=utf-8`, 'cache-control': 'no-store' });
  response.end(await readFile(join(root, 'public', name)));
}

if (!process.argv.includes('--lan')) {
  http(handle).listen(8123, '127.0.0.1', () => console.log('Testseite: http://localhost:8123'));
} else {
  const addresses = Object.entries(networkInterfaces())
    .flatMap(([name, list]) => list.map((a) => ({ ...a, name })))
    .filter((a) => a.family === 'IPv4' && !a.internal);
  const dir = join(root, 'cert');
  const key = join(dir, 'key.pem');
  const cert = join(dir, 'cert.pem');
  if (!existsSync(cert)) {
    mkdirSync(dir, { recursive: true });
    const gitOpenssl = 'C:\\Program Files\\Git\\usr\\bin\\openssl.exe';
    const san = ['DNS:localhost', 'IP:127.0.0.1', ...addresses.map((a) => `IP:${a.address}`)].join(',');
    execFileSync(existsSync(gitOpenssl) ? gitOpenssl : 'openssl', [
      'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '30',
      '-keyout', key, '-out', cert, '-subj', '/CN=audio-test', '-addext', `subjectAltName=${san}`,
    ], { stdio: 'ignore' });
  }
  const host = process.env.HOST || '0.0.0.0';
  https({ key: readFileSync(key), cert: readFileSync(cert) }, handle).listen(8443, host, () => {
    console.log('Am Handy (gleiches WLAN) eine dieser Adressen öffnen:');
    for (const a of addresses) console.log(`  https://${a.address}:8443    (${a.name})`);
    console.log('Beenden mit Strg+C.');
  });
}
