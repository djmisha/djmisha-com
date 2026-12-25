import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { load } from 'cheerio';
import sharp from 'sharp';
import { eventGallery } from '../src/data/event-gallery.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'dist');
const galleryDir = path.join(root, 'public/images/event-gallery');
const thumbDir = path.join(galleryDir, 'thumbs');
const bannedWords = ['unforgettable', 'seamless', 'curated'];
const kebabCase = /^[a-z0-9]+(?:-[a-z0-9]+)*\.webp$/;
const rolloutPages = [
  'dist/index.html',
  'dist/services/index.html',
  'dist/services/wedding-dj-in-san-diego/index.html',
];

function gitDiff(paths) {
  try {
    return execFileSync(
      'git',
      ['diff', '--name-only', 'origin/main', '--', ...paths],
      { cwd: root, encoding: 'utf8' },
    ).trim();
  } catch {
    return execFileSync('git', ['diff', '--name-only', '--', ...paths], {
      cwd: root,
      encoding: 'utf8',
    }).trim();
  }
}

function pageHtml(relativePath) {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

function pageCss($) {
  const linkedCss = $('link[rel="stylesheet"]')
    .map((_, link) => $(link).attr('href'))
    .get()
    .filter((href) => href?.startsWith('/_astro/') && href.endsWith('.css'))
    .map((href) => fs.readFileSync(path.join(distDir, href.slice(1)), 'utf8'))
    .join('');
  const inlineCss = $('style')
    .map((_, el) => $(el).text())
    .get()
    .join('');
  return `${linkedCss}${inlineCss}`;
}

function startStaticServer() {
  const mime = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.webp': 'image/webp',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.woff2': 'font/woff2',
    '.ico': 'image/x-icon',
  };

  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    let filePath = path.join(distDir, urlPath);
    if (urlPath.endsWith('/')) filePath = path.join(filePath, 'index.html');
    if (!filePath.startsWith(distDir)) {
      res.writeHead(403);
      res.end();
      return;
    }
    fs.readFile(filePath, (error, data) => {
      if (error) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      res.writeHead(200, {
        'content-type': mime[path.extname(filePath)] || 'application/octet-stream',
      });
      res.end(data);
    });
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({ server, port: address.port });
    });
  });
}

async function waitFor(fn, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const value = await fn();
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('Timed out waiting for condition');
}

class CdpClient {
  constructor(ws) {
    this.ws = ws;
    this.nextId = 0;
    this.pending = new Map();
    this.ws.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id && this.pending.has(message.id)) {
        const { resolve, reject } = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(message.error.message));
        else resolve(message.result);
      }
    });
  }

  send(method, params = {}, sessionId) {
    const id = ++this.nextId;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    this.ws.send(JSON.stringify(payload));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
    });
  }
}

async function withChrome(run) {
  const debugPort = 9222 + Math.floor(Math.random() * 200);
  const userDataDir = fs.mkdtempSync(path.join('/tmp', 'photo-strip-chrome-'));
  const chrome = spawn(
    'google-chrome',
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  try {
    const version = await waitFor(async () => {
      try {
        const response = await fetch(`http://127.0.0.1:${debugPort}/json/version`);
        if (!response.ok) return null;
        return response.json();
      } catch {
        return null;
      }
    });

    const ws = new WebSocket(version.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      ws.addEventListener('open', resolve);
      ws.addEventListener('error', reject);
    });
    const client = new CdpClient(ws);
    try {
      await run(client);
    } finally {
      ws.close();
    }
  } finally {
    chrome.kill('SIGKILL');
    await new Promise((resolve) => {
      chrome.once('exit', resolve);
      setTimeout(resolve, 500);
    });
    try {
      fs.rmSync(userDataDir, {
        recursive: true,
        force: true,
        maxRetries: 5,
        retryDelay: 100,
      });
    } catch {
      // Chrome can briefly keep profile files locked after exit.
    }
  }
}

async function openPage(client, url, width, height) {
  const { targetId } = await client.send('Target.createTarget', {
    url: 'about:blank',
  });
  const { sessionId } = await client.send('Target.attachToTarget', {
    targetId,
    flatten: true,
  });
  await client.send('Page.enable', {}, sessionId);
  await client.send('Runtime.enable', {}, sessionId);
  await client.send(
    'Emulation.setDeviceMetricsOverride',
    {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: width <= 736,
    },
    sessionId,
  );
  await client.send('Page.navigate', { url }, sessionId);
  await waitFor(async () => {
    const result = await client.send(
      'Runtime.evaluate',
      {
        expression: 'document.readyState',
        returnByValue: true,
      },
      sessionId,
    );
    return result.result.value === 'complete';
  });
  return { sessionId, targetId };
}

async function evaluate(client, sessionId, expression) {
  const result = await client.send(
    'Runtime.evaluate',
    {
      expression,
      returnByValue: true,
      awaitPromise: true,
    },
    sessionId,
  );
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.text || 'Evaluation failed');
  }
  return result.result.value;
}

describe('event gallery assets', () => {
  it('exports 44 unique descriptive WebP photos with real alt tags', async () => {
    expect(eventGallery).toHaveLength(44);

    const files = new Set();
    const alts = new Set();

    for (const photo of eventGallery) {
      const fileName = path.basename(photo.src);
      expect(fileName).toMatch(kebabCase);
      expect(fileName).not.toMatch(/\d/);
      expect(photo.thumb).toBe(`/images/event-gallery/thumbs/${fileName}`);
      expect(photo.alt.trim().length).toBeGreaterThan(12);
      for (const word of bannedWords) {
        expect(photo.alt.toLowerCase()).not.toContain(word);
        expect(fileName).not.toContain(word);
      }
      expect(files.has(fileName)).toBe(false);
      expect(alts.has(photo.alt)).toBe(false);
      files.add(fileName);
      alts.add(photo.alt);

      const fullPath = path.join(galleryDir, fileName);
      const thumbPath = path.join(thumbDir, fileName);
      expect(fs.existsSync(fullPath)).toBe(true);
      expect(fs.existsSync(thumbPath)).toBe(true);

      const full = await sharp(fullPath).metadata();
      const thumb = await sharp(thumbPath).metadata();
      expect(full.format).toBe('webp');
      expect(thumb.format).toBe('webp');
      expect(Math.max(full.width, full.height)).toBeLessThanOrEqual(1600);
      expect(Math.max(thumb.width, thumb.height)).toBeLessThanOrEqual(540);
      expect(Math.min(thumb.width, thumb.height)).toBeGreaterThanOrEqual(360);
      expect(photo.width).toBe(thumb.width);
      expect(photo.height).toBe(thumb.height);
    }
  });

  it('leaves the original zola gallery and sidebar gallery code untouched', () => {
    expect(
      gitDiff([
        'public/images/zola-gallery',
        'src/components/Sidebar.astro',
        'src/scripts/sidebar.js',
      ]),
    ).toBe('');
    expect(
      fs.readdirSync(path.join(root, 'public/images/zola-gallery')).filter((name) =>
        name.endsWith('.jpg'),
      ),
    ).toHaveLength(44);
  });
});

describe('PhotoStrip rollout', () => {
  it.each(rolloutPages)(
    'renders seven SSR thumbnails and 44 Fancybox links on %s',
    (relativePath) => {
      const html = pageHtml(relativePath);
      const $ = load(html);
      const strip = $('.photo-strip');
      const css = pageCss($);

      expect(strip).toHaveLength(1);
      expect(strip.text()).toContain('Recent Events');
      expect(strip.find('.photo-strip__ig').attr('href')).toBe(
        'https://www.instagram.com/djmishasd/',
      );
      expect(strip.find('.photo-strip__ig').attr('target')).toBe('_blank');
      expect(strip.find('.photo-strip__ig').attr('rel')).toBe('noopener');
      expect(strip.find('.photo-strip__ig').attr('data-fancybox')).toBeUndefined();
      expect(strip.find('.photo-strip__end').attr('data-fancybox')).toBeUndefined();
      expect(strip.find('.photo-strip__end').attr('href')).toBe(
        'https://www.instagram.com/djmishasd/',
      );

      const thumbs = strip.find('img');
      expect(thumbs).toHaveLength(7);
      thumbs.each((_, img) => {
        expect($(img).attr('src')).toMatch(
          /^\/images\/event-gallery\/thumbs\/[a-z0-9-]+\.webp$/,
        );
        expect($(img).attr('alt')?.trim().length).toBeGreaterThan(12);
        expect($(img).attr('width')).toBe('240');
        expect($(img).attr('height')).toBe('180');
        expect($(img).attr('loading')).toBe('lazy');
        expect($(img).attr('decoding')).toBe('async');
      });

      const galleryLinks = strip.find('a[data-fancybox="event-gallery"]');
      expect(galleryLinks).toHaveLength(44);
      expect(strip.find('.photo-strip__hidden-link img')).toHaveLength(0);
      expect(css).toMatch(/\.photo-strip[\s\S]*border-radius:\s*0/);
      expect(css).not.toMatch(/\.photo-strip[^{]*\{[^}]*border-radius:\s*[1-9]/);
    },
  );
});

describe('PhotoStrip browser behavior', () => {
  it(
    'loads seven thumbnails, toggles the end fade, and opens Fancybox with 44 slides',
    async () => {
      const { server, port } = await startStaticServer();
      const pages = ['/', '/services/', '/services/wedding-dj-in-san-diego/'].flatMap(
        (pagePath) => [
          { path: pagePath, width: 1440, height: 900 },
          { path: pagePath, width: 390, height: 844 },
        ],
      );

      try {
        await withChrome(async (client) => {
          for (const page of pages) {
            const { sessionId, targetId } = await openPage(
              client,
              `http://127.0.0.1:${port}${page.path}`,
              page.width,
              page.height,
            );

            await evaluate(
              client,
              sessionId,
              `document.querySelector('.photo-strip')?.scrollIntoView({block:'center'})`,
            );

            const loadedThumbs = await waitFor(async () => {
              const count = await evaluate(
                client,
                sessionId,
                `(() => {
                  const imgs = [...document.querySelectorAll('.photo-strip img')];
                  return imgs.length === 7 && imgs.every((img) => img.complete && img.naturalWidth > 0)
                    ? imgs.length
                    : 0;
                })()`,
              );
              return count === 7 ? count : 0;
            });
            expect(loadedThumbs).toBe(7);

            const thumbRequests = await evaluate(
              client,
              sessionId,
              `performance.getEntriesByType('resource')
                .map((entry) => entry.name)
                .filter((name) => name.includes('/images/event-gallery/thumbs/'))`,
            );
            expect(new Set(thumbRequests).size).toBe(7);

            const fadeAtStart = await evaluate(
              client,
              sessionId,
              `document.querySelector('.photo-strip').classList.contains('is-end')`,
            );
            expect(fadeAtStart).toBe(false);

            await evaluate(
              client,
              sessionId,
              `(() => {
                const track = document.querySelector('[data-photo-strip-track]');
                track.scrollLeft = track.scrollWidth;
                track.dispatchEvent(new Event('scroll'));
              })()`,
            );
            const fadeAtEnd = await waitFor(async () =>
              evaluate(
                client,
                sessionId,
                `document.querySelector('.photo-strip').classList.contains('is-end')`,
              ),
            );
            expect(fadeAtEnd).toBe(true);

            await waitFor(async () =>
              evaluate(
                client,
                sessionId,
                `document.querySelectorAll('.photo-strip a[data-fancybox="event-gallery"]').length === 44`,
              ),
            );

            await evaluate(
              client,
              sessionId,
              `document.querySelector('.photo-strip__tile').click()`,
            );
            const slideCount = await waitFor(async () =>
              evaluate(
                client,
                sessionId,
                `window.jQuery?.fancybox?.getInstance()?.group?.length || 0`,
              ),
            );
            expect(slideCount).toBe(44);

            await client.send('Target.closeTarget', { targetId });
          }
        });
      } finally {
        server.close();
      }
    },
    60000,
  );
});
