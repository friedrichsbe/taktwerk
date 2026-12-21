// Baut die signierte APK:            node scripts/release.mjs
// … und stellt sie auf GitHub bereit: node scripts/release.mjs --publish
//
// Der Schlüssel liegt außerhalb des Projekts. Sein Passwort wird nur im Terminal
// abgefragt und nirgends gespeichert.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const publish = process.argv.includes('--publish');
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

const javaHome = process.env.JAVA_HOME ?? 'C:\\Program Files\\Android\\Android Studio\\jbr';
const sdk = process.env.ANDROID_HOME ?? join(process.env.LOCALAPPDATA ?? '', 'Android', 'Sdk');
const buildTools = join(sdk, 'build-tools', '36.1.0');
const java = join(javaHome, 'bin', 'java.exe');
const env = { ...process.env, JAVA_HOME: javaHome, ANDROID_HOME: sdk };

const keystore = process.env.TAKTWERK_KEYSTORE ?? join(homedir(), 'taktwerk-schluessel', 'taktwerk.jks');
const alias = process.env.TAKTWERK_KEY_ALIAS ?? 'taktwerk';

function run(command, args, cwd = root) {
  const { status, error } = spawnSync(command, args, { cwd, env, stdio: 'inherit' });
  if (error) throw error;
  if (status !== 0) {
    console.error(`\nAbgebrochen: ${command} ${args.join(' ')}`);
    process.exit(status ?? 1);
  }
}
const read = (command, args) => execFileSync(command, args, { cwd: root, env, encoding: 'utf8' }).trim();
const node = (script, ...args) => run(process.execPath, [join(root, 'node_modules', script), ...args]);

// Vor dem Bauen prüfen, damit niemand erst das Passwort tippt und dann scheitert.
if (publish) {
  if (read('git', ['status', '--porcelain'])) throw new Error('Es gibt nicht committete Änderungen.');
  run('git', ['fetch', '--quiet', 'origin']);
  if (read('git', ['rev-parse', 'HEAD']) !== read('git', ['rev-parse', 'origin/main'])) {
    throw new Error('Der Stand hier und auf GitHub unterscheidet sich. Erst hochladen.');
  }
  if (spawnSync('gh', ['release', 'view', `v${version}`], { cwd: root, stdio: 'ignore' }).status === 0) {
    throw new Error(`v${version} gibt es schon. Erst die Version in package.json erhöhen.`);
  }
}

if (!existsSync(keystore)) {
  console.log(`\nEs gibt noch keinen Signierschlüssel. Er entsteht jetzt hier:\n  ${keystore}`);
  console.log('Wähle ein Passwort (mindestens 6 Zeichen) und bewahre es gut auf.\n');
  mkdirSync(dirname(keystore), { recursive: true });
  run(join(javaHome, 'bin', 'keytool.exe'), [
    '-genkeypair', '-keystore', keystore, '-alias', alias,
    '-keyalg', 'RSA', '-keysize', '4096', '-validity', '10000', '-dname', 'CN=Taktwerk',
  ]);
}

node('vitest/vitest.mjs', 'run');
node('typescript/bin/tsc', '--noEmit');
node('vite/bin/vite.js', 'build', '--mode', 'android');
node('@capacitor/cli/bin/capacitor', 'sync', 'android');
run('cmd.exe', ['/d', '/c', '.\\gradlew.bat', 'assembleRelease', '--console=plain'], join(root, 'android'));

const outDir = join(root, 'release');
mkdirSync(outDir, { recursive: true });
const aligned = join(outDir, 'aligned.apk');
const apk = join(outDir, `taktwerk-${version}.apk`);
run(join(buildTools, 'zipalign.exe'), [
  '-f', '-p', '4',
  join(root, 'android', 'app', 'build', 'outputs', 'apk', 'release', 'app-release-unsigned.apk'),
  aligned,
]);

console.log('\nZum Signieren jetzt das Passwort des Schlüssels eingeben.');
const apksigner = join(buildTools, 'lib', 'apksigner.jar');
run(java, ['-jar', apksigner, 'sign', '--ks', keystore, '--ks-key-alias', alias, '--out', apk, aligned]);
rmSync(aligned);
rmSync(`${apk}.idsig`, { force: true });
run(java, ['-jar', apksigner, 'verify', '--print-certs', apk]);
console.log(`\nFertig: ${apk}`);

if (publish) {
  run('gh', [
    'release', 'create', `v${version}`, apk,
    '--title', `Taktwerk ${version}`,
    '--notes', 'Signierte APK für Android. Für automatische Updates das Repository in Obtainium eintragen.',
  ]);
}
