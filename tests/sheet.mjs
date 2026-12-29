// node tests/sheet.mjs out.png height name name ...   joins test screenshots into one picture
import { chromium } from 'playwright';
import { readFileSync, existsSync } from 'node:fs';
const [out, hgt, ...names] = process.argv.slice(2);
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 400, height: +hgt } });
await p.setContent(`<body style="margin:0;display:inline-flex;gap:6px;background:#fff">${names.map((n) => `tests/shots/${n}.png`).filter((f) => existsSync(f)).map((f) => `<img height=${hgt} src="data:image/png;base64,${readFileSync(f, 'base64')}">`).join('')}`);
await p.waitForTimeout(300);
await p.locator('body').screenshot({ path: `tests/shots/${out}` });
await b.close();
