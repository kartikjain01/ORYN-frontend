import puppeteerCore from 'puppeteer-core';
import { createServer } from 'http';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { resolve, dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST = resolve(__dirname, '../dist');

const ROUTES = [
  '/',
  '/privacy',
  '/terms',
  '/cookies',
  '/about',
  '/voice-clone',
  '/text-to-speech',
  '/voice-editor',
  '/caption-generation',
  '/blog',
  '/blog/ai-voice-cloning-guide',
  '/blog/text-to-speech-creators',
  '/blog/ai-captions-video',
  '/blog/ai-voice-editor-guide',
  '/blog/how-ai-voice-cloning-works',
  '/blog/best-free-tts-tools-2026',
  '/blog/ai-audio-enhancement-guide',
  '/blog/start-podcast-with-ai-tools',
  '/blog/voice-cloning-ethics-legal-guide',
  '/blog/ai-tools-for-youtubers-2026',
];

const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.mp3': 'audio/mpeg',
};

function serve(dir) {
  return new Promise((res) => {
    const server = createServer((req, resp) => {
      const url = req.url.split('?')[0];
      const ext = url.includes('.') ? '.' + url.split('.').pop() : '';
      let file = join(dir, url);
      if (!ext || !existsSync(file)) file = join(dir, 'index.html');
      try {
        const data = readFileSync(file);
        resp.writeHead(200, { 'Content-Type': mime[ext] || 'text/html' });
        resp.end(data);
      } catch {
        resp.writeHead(404);
        resp.end('Not found');
      }
    });
    server.listen(0, () => res(server));
  });
}

async function getBrowser() {
  // Try local puppeteer first (works on dev machines and most CI)
  try {
    const puppeteer = await import('puppeteer');
    console.log('Using local puppeteer');
    return await puppeteer.default.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    });
  } catch {
    // Fallback: @sparticuz/chromium for serverless environments (Vercel, Lambda)
    try {
      const chromium = await import('@sparticuz/chromium');
      const execPath = await chromium.default.executablePath();
      console.log('Using @sparticuz/chromium');
      return await puppeteerCore.launch({
        executablePath: execPath,
        headless: true,
        args: chromium.default.args,
      });
    } catch {
      return null;
    }
  }
}

async function prerender() {
  console.log(`Starting prerender for ${ROUTES.length} routes...`);

  // Save the clean index.html before prerendering overwrites it.
  // The '/' route writes to dist/index.html, which the dev server uses as
  // the SPA fallback for every subsequent route. Without this backup the
  // homepage's meta tags bleed into every other page's pre-rendered HTML.
  const cleanIndex = readFileSync(join(DIST, 'index.html'));

  const server = await serve(DIST);
  const port = server.address().port;

  const browser = await getBrowser();
  if (!browser) {
    console.log('No browser available — skipping prerender (SPA will still work)');
    server.close();
    return;
  }
  let success = 0;
  let failed = 0;

  // Prerender non-root routes first so the server always serves the clean
  // index.html as the SPA shell, then prerender '/' last.
  const sorted = [...ROUTES].sort((a, b) => (a === '/' ? 1 : b === '/' ? -1 : 0));

  for (const route of sorted) {
    const page = await browser.newPage();
    try {
      await page.goto(`http://localhost:${port}${route}`, {
        waitUntil: 'networkidle0',
        timeout: 20000,
      });
      await page.evaluate(() => new Promise((r) => setTimeout(r, 800)));
      let html = await page.content();
      // Helmet adds the page's own <title> ahead of the static fallback
      // title from index.html. Keep only the first so each prerendered
      // page has exactly one, page-specific title.
      let seenTitle = false;
      html = html.replace(/<title[^>]*>[\s\S]*?<\/title>/g, (m) => {
        if (seenTitle) return '';
        seenTitle = true;
        return m;
      });
      const outDir = join(DIST, route === '/' ? '' : route);
      mkdirSync(outDir, { recursive: true });
      writeFileSync(join(outDir, 'index.html'), html);
      console.log(`  ✓ ${route}`);
      success++;
    } catch (err) {
      console.warn(`  ✗ ${route}: ${err.message}`);
      failed++;
    }
    await page.close();
  }

  await browser.close();
  server.close();
  console.log(`\nPrerender complete: ${success} succeeded, ${failed} failed`);
}

prerender().catch(console.error);
