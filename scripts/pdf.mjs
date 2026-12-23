// Combines docs/roxas chapters into one PDF, using an installed Chromium-based browser.
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { marked } from './vendor/marked.esm.js';

const args = process.argv.slice(2);
const opt = n => { const i = args.indexOf(n); return i < 0 ? undefined : args[i + 1]; };
const project = resolve(opt('--project') || '.');
const dir = join(project, 'docs', 'roxas');
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

if (!existsSync(dir)) { console.error(`No docs/roxas folder in ${project}`); process.exit(1); }
const files = readdirSync(dir).filter(f => /^0[1-5]-.*\.md$/.test(f)).sort();
if (!files.length) { console.error('No chapters found.'); process.exit(1); }

const status = existsSync(join(dir, 'STATUS.md')) ? readFileSync(join(dir, 'STATUS.md'), 'utf8') : '';
const title = opt('--title') || status.match(/^# Status: (.+)$/m)?.[1].trim() || basename(project);
const author = opt('--author') || '';
const chapters = files.map(f => {
  const md = readFileSync(join(dir, f), 'utf8');
  return { id: f.slice(0, 2), title: md.match(/^# (.+)$/m)?.[1].trim() || f, html: marked.parse(md, { gfm: true }) };
});
const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title>
<base href="${pathToFileURL(dir).href}/"><style>
@page { size: A4; margin: 25mm 22mm; @bottom-center { content: counter(page); font: 9pt Georgia, serif; color: #555 } }
@page cover { @bottom-center { content: none } }
body { font: 11pt/1.55 Georgia, 'Times New Roman', serif; color: #1a1a1a; margin: 0 }
.cover { page: cover; height: 240mm; display: flex; flex-direction: column; justify-content: center; text-align: center }
.cover h1 { font-size: 30pt; line-height: 1.2; margin: 0 0 8mm; border: 0 } .cover p { margin: 1mm 0; color: #444 }
.toc, section { break-before: page } .toc ol { list-style: none; padding: 0 } .toc li { margin: 3mm 0 }
a { color: inherit; overflow-wrap: anywhere } h1 { font-size: 20pt; margin: 0 0 8mm; padding-bottom: 3mm; border-bottom: 1px solid #999 }
h2 { font-size: 14pt; margin: 8mm 0 3mm } h3 { font-size: 11.5pt; margin: 6mm 0 2mm } h1, h2, h3 { break-after: avoid }
table { border-collapse: collapse; width: 100%; font-size: 9pt; margin: 4mm 0 } th, td { border: 1px solid #bbb; padding: 1.5mm 2mm; text-align: left; vertical-align: top; overflow-wrap: break-word }
th { background: #eee } tr, img, svg { break-inside: avoid } thead { display: table-header-group }
pre { background: #f5f5f5; border: 1px solid #ddd; padding: 3mm; white-space: pre-wrap; overflow-wrap: anywhere; font-size: 8.5pt; line-height: 1.35 }
code { font-family: Consolas, monospace; font-size: .92em; overflow-wrap: anywhere } img, svg { max-width: 100% ; max-height: 220mm }
</style></head><body>
<div class="cover"><h1>${esc(title)}</h1><p>Project documentation</p>${author ? `<p>${esc(author)}</p>` : ''}<p>${date}</p></div>
<div class="toc"><h1>Contents</h1><ol>${chapters.map(c => `<li><a href="#ch${c.id}">${esc(c.title)}</a></li>`).join('')}</ol></div>
${chapters.map(c => `<section id="ch${c.id}">${c.html}</section>`).join('\n')}</body></html>`
  // <base> would send in-page links to the folder, so point them at this file.
  .replaceAll('href="#', 'href="__SELF__#');

const env = process.env;
const browser = [env.ROXAS_BROWSER,
  ...[env['PROGRAMFILES(X86)'], env.PROGRAMFILES, env.LOCALAPPDATA].filter(Boolean).flatMap(p => [join(p, 'Microsoft/Edge/Application/msedge.exe'), join(p, 'Google/Chrome/Application/chrome.exe')]),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge'].find(p => p && existsSync(p));
if (!browser) { console.error('No Edge, Chrome, or Chromium found. Set ROXAS_BROWSER to its path.'); process.exit(1); }

const out = resolve(opt('--out') || join(dir, `${basename(project)}.pdf`));
const tmp = mkdtempSync(join(tmpdir(), 'roxas-pdf-'));
const page = join(tmp, 'book.html');
const started = Date.now();
writeFileSync(page, html.replaceAll('__SELF__', pathToFileURL(page).href));
const r = spawnSync(browser, ['--headless=new', '--disable-gpu', '--no-first-run', `--user-data-dir=${join(tmp, 'profile')}`,
  '--no-pdf-header-footer', `--print-to-pdf=${out}`, pathToFileURL(page).href], { timeout: 60_000, encoding: 'utf8' });
// Edge can return before it has written the file, so wait until the size stops changing.
const fresh = () => existsSync(out) && statSync(out).mtimeMs >= started - 2000 ? statSync(out).size : 0;
for (let last = 0, i = 0; i < 60 && !r.error; i++) {
  const size = fresh();
  if (size && size === last) break;
  last = size;
  await new Promise(ok => setTimeout(ok, 500));
}
try { rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}
if (!fresh()) {
  console.error(`The browser did not write the PDF. Is it open in another program?\n${r.error?.message || r.stderr || ''}`);
  process.exit(1);
}
const missing = ['01', '02', '03', '04', '05'].filter(n => !chapters.some(c => c.id === n));
console.log(`Wrote ${out} (${Math.round(statSync(out).size / 1024)} KB)`);
if (missing.length) console.log(`Missing chapters: ${missing.map(Number).join(', ')}`);
