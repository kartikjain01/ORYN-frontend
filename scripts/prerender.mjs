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
  '/speech-to-text',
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

/* Route rendered to dist/404.html (any path that matches no route shows
   NotFoundPage). Vercel serves 404.html with HTTP 404 for unmatched URLs. */
const NOT_FOUND_PROBE = '/__prerender-not-found__';

/* Head tags managed per page by <SEO>/Helmet. They are tagged
   data-prerendered so src/main.jsx can remove them before React renders its
   own copies (otherwise every tag is duplicated after boot, and a stale
   canonical survives client-side navigation). */
const MANAGED_HEAD = 'title, meta[name="description"], meta[name="robots"], link[rel="canonical"], meta[property^="og:"], meta[property^="article:"], meta[name^="twitter:"], script[type="application/ld+json"]';

const withNoindex = html => html.replace('<head>', '<head>\n    <meta name="robots" content="noindex" data-prerendered>');

/* SPA shell for authenticated routes (vercel.json rewrites them here).
   Never indexable, and never carries another page's metadata. */
function writeShell(cleanIndex) {
  writeFileSync(join(DIST, 'app.html'), withNoindex(cleanIndex.toString()));
}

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
  writeShell(cleanIndex);
  if (!browser) {
    /* No prerender: give every public route the plain SPA shell so the
       explicit vercel.json routing still resolves (status 200), and use
       the shell as the 404 page too. */
    console.log('No browser available — writing SPA shell for each route instead of prerendered HTML');
    for (const route of ROUTES) {
      const outDir = join(DIST, route === '/' ? '' : route);
      mkdirSync(outDir, { recursive: true });
      writeFileSync(join(outDir, 'index.html'), cleanIndex);
    }
    writeFileSync(join(DIST, '404.html'), withNoindex(cleanIndex.toString()));
    server.close();
    return;
  }
  let success = 0;
  let failed = 0;

  // Prerender non-root routes first so the server always serves the clean
  // index.html as the SPA shell, then prerender '/' last.
  const sorted = [NOT_FOUND_PROBE, ...[...ROUTES].sort((a, b) => (a === '/' ? 1 : b === '/' ? -1 : 0))];

  for (const route of sorted) {
    const page = await browser.newPage();
    try {
      await page.goto(`http://localhost:${port}${route}`, {
        waitUntil: 'networkidle0',
        timeout: 20000,
      });
      await page.evaluate(() => new Promise((r) => setTimeout(r, 800)));
      await page.evaluate((managed) => {
        // Exactly one, page-specific <title> (Helmet's), not the static one.
        const title = document.title;
        document.querySelectorAll('title').forEach((t) => t.remove());
        const t = document.createElement('title');
        t.textContent = title;
        document.head.prepend(t);
        document.head.querySelectorAll(managed).forEach((el) => el.setAttribute('data-prerendered', ''));
        // The page's real content is in #root; the generic no-JS fallback
        // would only duplicate it.
        document.querySelectorAll('noscript[data-fallback]').forEach((n) => n.remove());
        // index.html loads Google Fonts without blocking render
        // (rel=preload + onload swap). The swap has already run in this
        // headless page, so restore rel=preload; otherwise the saved HTML
        // would contain a render-blocking stylesheet.
        document.querySelectorAll('link[as="style"][href*="fonts.googleapis.com"]').forEach((l) => {
          l.setAttribute('rel', 'preload');
          l.setAttribute('onload', "this.onload=null;this.rel='stylesheet'");
        });
      }, MANAGED_HEAD);
      const html = await page.content();
      if (route === NOT_FOUND_PROBE) {
        writeFileSync(join(DIST, '404.html'), html);
        console.log('  ✓ 404.html');
        success++;
        await page.close();
        continue;
      }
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
