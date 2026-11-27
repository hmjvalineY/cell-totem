// 簡易靜態伺服器（不需安裝任何套件）：npm run serve 或 node tools/serve.js [port]
// 會列出區網網址，讓同一個 Wi-Fi 的學生手機連進來。

import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.argv[2]) || 8080;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
  '.md': 'text/markdown; charset=utf-8',
};

http
  .createServer(async (req, res) => {
    try {
      const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      let file = path.resolve(ROOT, '.' + rel);
      if (!file.startsWith(ROOT + path.sep) && file !== ROOT) throw Object.assign(new Error(), { code: 'ENOENT' });
      if (rel.endsWith('/')) file = path.join(file, 'index.html');
      const body = await readFile(file);
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(body);
    } catch {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('找不到檔案');
    }
  })
  .listen(PORT, '0.0.0.0', () => {
    console.log(`細胞圖騰伺服器已啟動（按 Ctrl+C 結束）`);
    console.log(`  本機：http://localhost:${PORT}/`);
    for (const list of Object.values(os.networkInterfaces())) {
      for (const a of list || []) {
        if (a.family === 'IPv4' && !a.internal) {
          console.log(`  區網：http://${a.address}:${PORT}/   教師頁：http://${a.address}:${PORT}/teacher.html`);
        }
      }
    }
  });
