import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getViteConfig } from 'astro/config';
import { createServer } from 'vite';
import { experimental_AstroContainer } from 'astro/container';
import { load } from 'cheerio';

const serviceRoutes = [
  ['/services/wedding-dj-in-san-diego/', '/contact/?event=wedding'],
  ['/services/destination-wedding-dj/', '/contact/?event=destination'],
  ['/services/corporate-event-dj-in-san-diego/', '/contact/?event=corporate'],
  ['/services/party-birthday-dj-in-san-diego/', '/contact/?event=private'],
  ['/services/vinyl-dj-san-diego/', '/contact/?format=vinyl'],
  ['/dj-saxophone/', '/contact/?format=dj-sax'],
];

let server;
let Footer;
let container;

beforeAll(async () => {
  const viteConfig = await getViteConfig({
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'error',
  })({});
  server = await createServer(viteConfig);
  Footer = (await server.ssrLoadModule('/src/components/Footer.astro')).default;
  container = await experimental_AstroContainer.create();
}, 30000);

afterAll(async () => {
  await server?.close();
});

describe('standard footer Contact link', () => {
  it.each(serviceRoutes)(
    'renders the mapped Contact href on %s',
    async (pathname, contactHref) => {
      const html = await container.renderToString(Footer, {
        request: new Request(`https://djmisha.com${pathname}`),
      });
      const $ = load(html);
      const link = $('a[data-track-label="footer_contact"]');
      expect(link.attr('href')).toBe(contactHref);
      expect(link.attr('data-track-target')).toBe('/contact/');
    },
  );

  it.each(['/about/', '/services/', '/blog/', '/music/', '/contact/'])(
    'keeps the unchanged Contact href on %s',
    async (pathname) => {
      const html = await container.renderToString(Footer, {
        request: new Request(`https://djmisha.com${pathname}`),
      });
      const $ = load(html);
      const link = $('a[data-track-label="footer_contact"]');
      expect(link.attr('href')).toBe('/contact/');
      expect(link.attr('data-track-target')).toBeUndefined();
    },
  );
});
