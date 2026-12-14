import http from 'node:http';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const executablePath = '/usr/bin/google-chrome';
export const pages = [
  'index.html', 'menu.html', 'menu/charcoal-grilled-fish.html', 'menu/grilled-shrimp.html',
  'menu/seafood-soup.html', 'dine-in.html', 'order.html', 'style-inspiration.html',
  'about.html', 'faq.html', 'contact.html'
];
export const artifactName = route => route.replace(/\.html$/, '').replaceAll('/', '-');
export const mobile = width => ({viewport:{width,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
export const reports = path.join(root, 'qa', 'reports');
export async function captureDir(prefix) {
  await mkdir(reports, {recursive:true});
  return mkdtemp(path.join(reports, prefix + '-'));
}

const mime = {
  html:'text/html; charset=utf-8', css:'text/css', js:'text/javascript',
  webp:'image/webp', woff2:'font/woff2', svg:'image/svg+xml', jpg:'image/jpeg',
  txt:'text/plain', xml:'application/xml'
};

export async function serve() {
  const html = (await readdir(root)).filter(name => name.endsWith('.html') && name !== '404.html');
  const menu = (await readdir(path.join(root,'menu'))).filter(name => name.endsWith('.html'));
  const actual = [...html, ...menu.map(name => 'menu/' + name)];
  if (actual.length !== pages.length || actual.some(file => !pages.includes(file))) {
    throw Error('Update the QA page list to match the site');
  }
  const missing = await readFile(path.join(root, '404.html'));
  const {headers} = JSON.parse(await readFile(path.join(root, 'vercel.json'), 'utf8'));
  const server = http.createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      const file = pathname === '/' ? 'index.html' : pathname.slice(1);
      if (!/^(?:(?:menu\/)?[\w-]+\.html|site\.(?:css|js)|favicon\.svg|robots\.txt|sitemap\.xml|fonts\/[\w-]+\.woff2|images\/[\w-]+\.(?:webp|jpg))$/.test(file)) {
        throw Error('Outside published site');
      }
      let data = await readFile(path.join(root, file));
      // Exercise the same cache and security rules as the static deployment.
      for (const rule of headers) {
        if (new RegExp('^' + rule.source + '$').test(pathname)) {
          for (const {key, value} of rule.headers) res.setHeader(key, value);
        }
      }
      const type = mime[path.extname(file).slice(1)];
      if (/^(text\/|image\/svg|application\/xml)/.test(type)) {
        res.setHeader('Vary', 'Accept-Encoding');
        if (/\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
          data = gzipSync(data);
          res.setHeader('Content-Encoding', 'gzip');
        }
      }
      res.writeHead(200, {'content-type':type, 'content-length':data.length});
      res.end(req.method === 'HEAD' ? undefined : data);
    } catch {
      res.writeHead(404, {'content-type':mime.html, 'content-length':missing.length});
      res.end(req.method === 'HEAD' ? undefined : missing);
    }
  });
  // Bind directly so concurrent runs cannot claim the same port.
  for (let port = 45193; port <= 48999; port++) {
    try {
      server.listen(port, '127.0.0.1');
      await once(server, 'listening');
      break;
    } catch (error) {
      if (error.code !== 'EADDRINUSE' || port === 48999) throw error;
    }
  }
  return {server, origin:'http://127.0.0.1:' + server.address().port};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const {origin} = await serve();
  console.log(origin);
}

// Evaluated in the browser by the two photo checks.
export async function decodeHero() {
  const hero = document.querySelector('.hero img');
  await Promise.all([document.fonts.ready, hero.decode()]);
  const src = new URL(hero.currentSrc);
  const picture = hero.closest('picture');
  const active = el => matchMedia(el.media || 'all').matches;
  const selected = [...picture.querySelectorAll('source')].find(active) || hero;
  const hints = [...document.querySelectorAll('link[rel=preload][as=image]')].filter(active);
  if (hints.length !== 1 || hints[0].imageSrcset !== selected.srcset ||
      hints[0].imageSizes !== selected.sizes || hints[0].fetchPriority !== 'high') {
    throw Error('Hero and preload differ on ' + location.pathname);
  }
  const candidates = selected.srcset.split(',').map(item => new URL(item.trim().split(/\s+/)[0], document.baseURI).href);
  const key = selected.dataset.wideAlt ? 'hero-wide' : picture.dataset.image;
  const name = src.pathname.replace(/-\d+\.webp$/, '');
  if (!hero.naturalWidth || !candidates.includes(src.href) || src.origin !== location.origin ||
      name !== '/images/' + key || hero.alt !== (selected.dataset.wideAlt || picture.dataset.alt)) {
    throw Error('Invalid hero image or description ' + src.href);
  }
  const style = getComputedStyle(hero);
  if (style.objectFit !== 'cover') throw Error('Expected a full-bleed photo');
  // Keep the top edge of the wide table and order photos within the approved crop.
  if (key === 'takeaway-pack' || key === 'hero-wide') {
    const box = hero.getBoundingClientRect();
    const height = Math.max(box.height, box.width * hero.naturalHeight / hero.naturalWidth);
    const position = parseFloat(style.objectPosition.split(' ')[1]) / 100;
    const top = (picture.getBoundingClientRect().top - box.top + (height - box.height) * position) / height;
    if (top < (key === 'hero-wide' ? 0.15 : 1/3)) throw Error('Unexpected crop for ' + key);
  }
}
