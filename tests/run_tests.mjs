import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.dirname(__dirname);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png'
};

function findBrowser() {
  const candidates = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function createStaticServer() {
  return http.createServer((req, res) => {
    const rawPath = (req.url || '/').split('?')[0];
    const safeRel = path.normalize(decodeURIComponent(rawPath)).replace(/^(\.\.[/\\])+/, '');
    const fullPath = path.join(ROOT_DIR, safeRel);
    if (!fullPath.startsWith(ROOT_DIR) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(fullPath).pipe(res);
  });
}

async function main() {
  const suite = process.argv[2] || 'all';
  const browser = findBrowser();
  if (!browser) {
    console.error('ERROR: Neither Microsoft Edge nor Google Chrome found for headless testing.');
    process.exit(1);
  }

  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  const url = `http://127.0.0.1:${port}/tests/runner.html?suite=${encodeURIComponent(suite)}`;
  const fileUrl = `file:///${path.join(ROOT_DIR, 'tests', 'runner.html').replace(/\\/g, '/')}?suite=${encodeURIComponent(suite)}`;

  const baseArgs = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--autoplay-policy=no-user-gesture-required',
    '--virtual-time-budget=60000',
    '--dump-dom'
  ];

  let proc;
  try {
    proc = spawnSync(browser, [...baseArgs, url], { encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024 });
    const stdout = proc.stdout || '';
    const stderr = proc.stderr || '';
    if (stderr.includes('ERR_NETWORK_ACCESS_DENIED') || !stdout.includes('<script id="test-result"')) {
      for (let attempt = 0; attempt < 2; attempt++) {
        proc = spawnSync(browser, [...baseArgs, '--allow-file-access-from-files', fileUrl], {
          encoding: 'utf8',
          timeout: 60000,
          maxBuffer: 8 * 1024 * 1024
        });
        if ((proc.stdout || '').includes('<script id="test-result"')) break;
      }
    }
  } finally {
    server.close();
  }

  const out = proc.stdout || '';
  const match = out.match(/<script id="test-result" type="application\/json">([\s\S]*?)<\/script>/);
  if (!match) {
    console.error(`ERROR: Could not extract test result for suite '${suite}'.`);
    console.error('STDOUT snippet:', out.slice(0, 500));
    console.error('STDERR snippet:', (proc.stderr || '').slice(0, 500));
    process.exit(1);
  }

  const report = JSON.parse(match[1]);
  const passed = report.passed || 0;
  const failed = report.failed || 0;
  const total = report.total ?? (passed + failed);

  if (failed > 0) {
    console.log(`FAIL (${passed}/${total} passed, ${failed} failed) [suite=${suite}]`);
    for (const f of report.failures || []) {
      console.log(`  - ${f.name}: ${f.error}`);
    }
    process.exit(1);
  }

  console.log(`PASS (${passed}/${total}) [suite=${suite}]`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
