import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { dependency } from './dependencies.mjs';
import { inspectContrast } from './contrast-render.mjs';
const { chromium } = (await dependency('playwright-core')).default;
import { pages, serve, mobile, executablePath, root, decodeHero } from './server.mjs';

const widths = [360,390,430];
const files = [...pages, '404.html'];
const read = file => readFile(path.join(root, file), 'utf8');
const home = await read('index.html');
const site = new URL(home.match(/<link rel="canonical" href="([^"]+)"/)[1]).origin;
const robots = await read('robots.txt');
const sitemap = await read('sitemap.xml');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
if (!/^https?:/.test(site) || !/^User-agent: \*$/m.test(robots) || !/^Allow: \/$/m.test(robots) ||
    robots.match(/^Sitemap: (\S+)$/m)?.[1] !== site + '/sitemap.xml' || urls.length !== pages.length ||
    pages.some(file => !urls.includes(site + '/' + (file === 'index.html' ? '' : file)))) {
  throw Error('Inconsistent origin, robots file or sitemap');
}
if ((await stat(path.join(root, 'images/whatsapp-preview.jpg'))).size >= 300000) throw Error('Preview too large');
const descriptions = new Set();
const issues = [];
const images = new Set();

// Check the sources as well as decoded text so markup or entities cannot hide a claim.
const common = /\b(?:AED|per day|daily rate|monthly rate|same[ -]day|24\/7|licensed|licence|license|permit|certified|accredited|guarantee|warranty|award|No\. 1|best in|leading|our work|\u0076esage)\b/i;
const food = /\b(?:halal|fresh daily|caught today|free delivery|talabat|deliveroo|careem|noon food|zomato|healthy|nutrition|calories?|organic|lobsters?|crabs?|platters?|midnight|minutes|AED|dhs|seafood boil|boil|dip sauce|species)\b/i;
const counts = /(?:\d[\d.,]*\s*\+?\s*(?:Google\s+)?reviews?\b|\breviews?\s*[:(]?\s*\d|reviewCount|ratingCount)/i;
const schedule = /\b(?:openingHours|opening hours|(?:[01]?\d|2[0-3]):[0-5]\d|\d{1,2}\s*(?:a\.?m|p\.?m))\b/i;
function checkCopy(file, copy) {
  const plain = copy.normalize('NFKC').replace(/\s+/g,' ');
  for (const rule of [common, food, counts, schedule, /\p{Script=Arabic}/u]) {
    const match = plain.match(rule);
    if (match) issues.push(file + ' unexpected copy: ' + match[0]);
  }
}
for (const file of [...files,'site.js','site.css']) {
  const source = await read(file);
  for (const match of source.matchAll(/\bimages\/([\w.-]+\.(?:webp|jpe?g|png|svg|avif))\b/gi)) images.add(match[1]);
  for (const [target] of source.matchAll(/\btel:[+\d-]+/gi)) {
    if (target !== 'tel:+971555511183' && !(file === 'contact.html' && target === 'tel:+971525083304')) {
      issues.push(file + ' incorrect telephone target');
    }
  }
  if (/\bwa\.me(?!\/971555511183\?text=)/i.test(source)) issues.push(file + ' incorrect chat target');
  const html = file.endsWith('.html');
  const stripped = html ? source.replace(/\s(?:href|src|(?:image)?srcset)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi,' ') : source;
  checkCopy(file, stripped);
  if (/instagram\.com|tiktok\.com/i.test(source)) issues.push(file + ' unapproved social link');
  if (file !== 'contact.html' && /(?:052\s*508\s*3304|971525083304)/.test(source)) issues.push(file + ' second mobile outside Contact');
  if (/\b(?:aggregateRating|ratingValue)\b/i.test(stripped) ||
      /\b4\.9\b/.test(html ? stripped.replace('<p>4.9 on Google</p>', '') : stripped)) {
    issues.push(file + ' rating outside the closing paragraph');
  }
}
const published = await readdir(path.join(root,'images'));
for (const name of images) if (!published.includes(name)) issues.push('Missing image ' + name);
for (const name of published) if (!images.has(name)) issues.push('Unreferenced image ' + name);

function inspectCopy() {
  const values = [document.title];
  for (const element of document.querySelectorAll('*')) {
    for (const {name, value} of element.attributes) {
      if (/^(?:aria-|alt$|data-(?:wide-)?alt$|content$|title$)/i.test(name)) values.push(value);
    }
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const text = [];
  for (let node; (node = walker.nextNode());) {
    if (!node.parentElement.closest('script,style,svg')) text.push(node.textContent);
  }
  return {
    // Include the menu, closed disclosures and captions as well as displayed copy.
    text: text.join(' ') + '\n' + document.body.innerText,
    attributes: values.join('\n'),
    description: document.querySelector('meta[name="description"]')?.content
  };
}

const {server, origin} = await serve();
let browser;

function inspectContents() {
  const errors = [];
  for (const [i,row] of Array.from(document.querySelectorAll('#menu li')).entries()) {
    const label = row.querySelector('a');
    const number = row.querySelector('span');
    const range = document.createRange();
    range.selectNodeContents(label);
    const lines = Array.from(range.getClientRects()).filter(box => box.width > 0);
    const serial = (i+1).toString().padStart(2,'0');
    if (number.textContent !== serial || !number.checkVisibility() ||
        lines.length !== 1 || lines[0].right + 10 > number.getBoundingClientRect().left ||
        label.offsetHeight < 44 || number.getBoundingClientRect().right > innerWidth)
      errors.push('Contents number or fit at ' + serial);
  }
  return errors;
}

function inspectLayout() {
  const errors = [];
  const scope = document.querySelector('dialog[open]') || document.body;
  if (document.documentElement.scrollWidth > document.documentElement.clientWidth ||
      scope.scrollWidth > scope.clientWidth) errors.push('Horizontal overflow');
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  for (let node; (node = walker.nextNode());) {
    if (!node.textContent.trim() || node.parentElement.closest('script,style,svg')) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    if (range.getBoundingClientRect().height && node.parentElement.checkVisibility() &&
        parseFloat(getComputedStyle(node.parentElement).fontSize) < 16) {
      errors.push('Small text: ' + node.textContent.trim());
    }
  }
  for (const el of scope.querySelectorAll('a,button,summary,input,select,textarea')) {
    if (!el.checkVisibility({visibilityProperty:true})) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 44 || rect.height < 44) errors.push('Small target: ' + el.outerHTML.slice(0,120));
  }
  const footer = document.querySelector('footer');
  for (const summary of footer.querySelectorAll('summary')) {
    if (summary.getBoundingClientRect().height < 56) errors.push('Small footer summary');
  }
  for (const link of footer.querySelectorAll('a')) {
    if (link.checkVisibility() && (link.scrollWidth>link.offsetWidth+1 || link.getBoundingClientRect().right>innerWidth || link.offsetHeight>55)) errors.push('Wrapped or clipped footer link');
    if (getComputedStyle(link).textDecorationLine.includes('underline')) errors.push('Footer underline at rest');
  }
  if (footer.querySelector('.big').scrollWidth > footer.querySelector('.big').clientWidth + 1) errors.push('Wordmark overflow');
  return errors;
}

async function inspectReferences({servicePage,site,pages}) {
  const errors = [];
  const urls = new Set();
  const missing = location.pathname === '/404.html';
  const canonical = site + (location.pathname === '/index.html' ? '/' : location.pathname);
  const links = document.querySelectorAll('link[rel=canonical]');
  if (links.length !== 1 || links[0].getAttribute('href') !== canonical) errors.push('Invalid canonical URL');
  if (missing !== !!document.querySelector('meta[name=robots][content*=noindex]')) errors.push('Invalid indexing directive');
  if (missing && !document.querySelector('.hero a[href="/"]')) errors.push('Missing home link');
  function meta(key, expected) {
    const attr = key.startsWith('og:') ? 'property' : 'name';
    const tags = document.querySelectorAll('meta[' + attr + '="' + key + '"]');
    const value = tags[0]?.content;
    if (tags.length !== 1 || !value?.trim() || (expected !== undefined && value !== expected)) errors.push('Invalid ' + key);
    return value;
  }
  const description = meta('description');
  meta('theme-color', getComputedStyle(document.documentElement).getPropertyValue('--cream').trim());
  meta('og:type', 'website');
  meta('og:site_name', 'Shrimp N Dip');
  meta('og:url', canonical);
  meta('og:image:width', '1200');
  meta('og:image:height', '630');
  meta('og:image:alt');
  meta('twitter:card', 'summary_large_image');
  for (const prefix of ['og:', 'twitter:']) {
    meta(prefix + 'title', document.title);
    meta(prefix + 'description', description);
    meta(prefix + 'image', site + '/images/whatsapp-preview.jpg');
  }
  const tel = 'tel:+971555511183';
  const pin = 'https://www.google.com/maps/search/?api=1&query=Shrimp%20N%20Dip%20Seafood%20Restaurant%20Persia%20N13%20International%20City%20Dubai';
  const account = 'https://www.facebook.com/Shrimpndip';
  const route = location.pathname.slice(1).replace(/\.html$/, '') || 'index';
  const actions = {
    '404':'ask about today’s Menu',
    index:'ask what’s on the grill today after visiting your Home page',
    menu:'ask about today’s Menu', 'dine-in':'ask about a table', order:'place an order',
    'style-inspiration':'ask about a photo on the Style inspiration page',
    about:'ask about the restaurant after reading your About page',
    faq:'follow up on your FAQ & ordering page', contact:'get directions from your Contact page'
  };
  const other='tel:+971525083304';
  const second=[...document.querySelectorAll('a[href="'+other+'"]')];
  if(second.length!==Number(route==='contact') || second.some(a=>!a.closest('main .contact') || !/also 052 508 3304/i.test(a.textContent))) errors.push('Second mobile');
  for(const call of document.querySelectorAll('a[href^="tel:"]')) if(call.href!==other && (call.href!==tel || !call.textContent.includes('055 551 1183'))) errors.push('Wrong phone number');
  const request = route.startsWith('menu/') ? 'order the ' + document.querySelector('h1').textContent.trim() : actions[route];
  const message = "Hello Shrimp N Dip, I'd like to " + request + '.';
  const address = "https://wa.me/971555511183?text=" + encodeURIComponent(message).replaceAll("'",'%27');
  for(const a of document.querySelectorAll('a[href*="wa.me"]')) {
    if(a.href!==address || new URL(a.href).searchParams.get('text')!==message) errors.push('WhatsApp number or message on '+route);
  }
  if(document.querySelector('[lang="ar"],[dir="rtl"]') || /[\u0600-\u06ff]/.test(document.documentElement.outerHTML)) errors.push('Expected English only');
  const fullName = 'Shrimp N Dip Seafood Restaurant';
  if (document.querySelector('footer .signature p')?.textContent !== fullName ||
      (route === 'contact' && (document.querySelector('.contact h2')?.textContent !== fullName ||
       document.querySelector('main address')?.textContent !== 'Persia N13, Warsan First, International City, Dubai'))) {
    errors.push('Incorrect restaurant name or location');
  }
  function checkReference(value, base, isLink = false) {
    let url;
    try {
      url = new URL(value, base);
    } catch {
      errors.push('Invalid URL ' + value);
      return;
    }
    if (url.protocol === 'tel:' && !(value === tel || (route === 'contact' && value === other))) errors.push('Unverified telephone link');
    if (/wa\.me/i.test(value) && value !== address) errors.push('Invalid WhatsApp destination');
    if (url.origin === site) url = new URL(url.pathname + url.search + url.hash, location.origin);
    if (isLink && url.origin !== location.origin && ![tel,pin,account,address,other].includes(url.href)) errors.push('Unverified link '+value);
    if (url.origin === location.origin) urls.add(url.href);
    else if (!isLink && !['data:', 'blob:'].includes(url.protocol)) errors.push('Remote asset ' + value);
  }
  for (const el of document.querySelectorAll('[src],[href],[srcset],[imagesrcset],meta[property="og:image"],meta[property="og:url"],meta[name="twitter:image"]')) {
    for (const key of ['src','href','srcset','imagesrcset','content']) {
      const value = el.getAttribute(key);
      if (!value) continue;
      const items = key.endsWith('srcset') ? value.split(',').map(item => item.trim().split(/\s+/)[0]) : [value];
      for (const item of items) {
        if (missing && !/^(?:\/|#|https?:\/\/|tel:)/.test(item)) errors.push('Relative 404 URL ' + item);
        checkReference(item, document.baseURI, el.tagName === 'A');
      }
    }
  }
  const visitedSheets = new Set();
  function inspectSheet(sheet) {
    if (visitedSheets.has(sheet)) return;
    visitedSheets.add(sheet);
    const base = sheet.href || document.baseURI;
    for (const rule of sheet.cssRules) {
      for (const match of rule.cssText.matchAll(/url\(\s*["']?([^"')]+?)["']?\s*\)/gi)) checkReference(match[1], base);
      if (rule.styleSheet) inspectSheet(rule.styleSheet);
    }
  }
  for (const sheet of document.styleSheets) inspectSheet(sheet);
  for(const el of document.querySelectorAll('.hero-copy,.hero-copy *:not(svg,path),header,header a,header button.toggle')){
    const style=getComputedStyle(el);
    const background = missing && el.matches('header') ? getComputedStyle(document.body).backgroundColor : 'rgba(0, 0, 0, 0)';
    // Each group in the recovery directory starts with one horizontal rule.
    const divider = missing && el.matches('.hero nav section') && style.borderTopWidth === '1px' &&
      [style.borderLeftWidth,style.borderRightWidth,style.borderBottomWidth].every(width => width === '0px');
    if (style.backgroundColor !== background || style.backgroundImage !== 'none' ||
        style.boxShadow !== 'none' || (style.borderStyle !== 'none' && !divider)) errors.push('Box behind '+el.tagName);
  }
  const floating = document.querySelector('a.float[hidden][inert]');
  if (!floating || floating.tagName!=='A' || document.querySelectorAll('.float').length!==1 || floating.getAttribute('href')!==address ||
      floating.getAttribute('aria-label')!=='Chat with Shrimp N Dip on WhatsApp' ||
      !floating.querySelector('svg path') || floating.querySelector('button') ||
      floating.href !== document.querySelector('.closing .primary')?.href) errors.push('Floating WhatsApp anchor');
  const accounts=[...document.querySelectorAll('a[href*="facebook.com"]')];
  if(accounts.length!==(route==='contact'?3:2) || accounts.some(a=>a.href!==account || a.textContent!=='Facebook' || !a.closest('footer') && !(route==='contact' && a.closest('.contact')))) errors.push('Unexpected Facebook link');
  if(!document.querySelector('.closing .call') || document.querySelector('.closing .call').href!==tel ||
      !document.querySelector('.closing').innerText.includes('Opening times are confirmed on WhatsApp.')) errors.push('Missing ordering information');
  if(!document.querySelector('footer .footbar a[href="tel:+971555511183"]') || document.querySelector('form')) errors.push('Footer number or form');
  const preloads = [...document.querySelectorAll('link[rel=preload][as=image]')];
  const sources = [...document.querySelectorAll('.hero source, .hero img')];
  if (preloads.length !== sources.length || preloads.filter(link => matchMedia(link.media || 'all').matches).length !== (missing ? 0 : 1)) {
    errors.push('Incorrect number of hero preloads');
  }
  for (const source of sources) {
    if (!preloads.some(link => link.fetchPriority === 'high' && link.imageSrcset === source.srcset &&
        link.imageSizes === source.sizes && (!source.media || link.media === source.media))) errors.push('Mismatched hero preload');
  }
  const fonts = [...document.querySelectorAll('link[rel=preload][as=font][type="font/woff2"][crossorigin]')];
  if (fonts.length !== 2 || !['body','display'].every(face =>
    fonts.some(link => link.href === location.origin + '/fonts/' + face + '.woff2')) ||
    [...document.fonts].some(face => face.display !== 'swap' || face.status !== 'loaded')) errors.push('Font loading');
  if (document.styleSheets.length !== 1 || !document.querySelector('link[rel=stylesheet][href$="site.css"]') ||
      !document.querySelector('script[defer][src$="site.js"]') || document.querySelector('script[src]:not([defer])')) errors.push('CSS or script loading');
  if (document.querySelector('.hero :is(button,.primary,a[href^="tel:"],a[href^="https:"])')) errors.push('Unexpected hero action');
  if (document.querySelectorAll('.hero h1').length!==1 || document.querySelectorAll('.hero p').length!==1) errors.push('Hero structure');
  if (!document.querySelector('button.toggle[aria-controls="menu"][aria-expanded="false"][aria-label="Open menu"]') || !document.querySelector('dialog#menu')) errors.push('Menu contract');
  if (route==='order' && document.querySelectorAll('.step').length!==8) errors.push('Ordering sequence');
  if (route==='faq' && document.querySelectorAll('main details').length!==9) errors.push('Missing questions');
  const mark = '4.9 on Google';
  if (![...document.querySelectorAll('.closing p')].some(p => p.textContent===mark && !p.children.length && p.checkVisibility()) ||
      document.body.textContent.split(mark).length!==2 || /\d+\.\d+|[★☆]/.test(document.body.textContent.replace(mark,''))) errors.push('Unexpected rating');
  const primary = document.querySelector('.closing a.primary');
  if(!primary || primary.href!==address || !primary.textContent.includes('WhatsApp')) errors.push('Missing primary chat');
  const mapLinks = [...document.querySelectorAll('.closing a')].filter(link => link.hostname === 'www.google.com');
  if (!primary || !['Open in Google Maps','Read our reviews on Google'].every(label => mapLinks.some(link => link.textContent === label))) errors.push('Missing contact details');

  for(const el of document.querySelectorAll('footer summary')) if(el.getBoundingClientRect().height<44) errors.push('Small footer summary');
  for(const el of document.querySelectorAll('footer a')) if(getComputedStyle(el).textDecorationLine.includes('underline')) errors.push('Footer underline at rest');
  if(!document.querySelector('footer .big[aria-hidden="true"]')) errors.push('Missing decorative wordmark');
  const heroHeight = document.querySelector('.hero').getBoundingClientRect().height;
  if(!missing && (route==='index' ? Math.abs(heroHeight-innerHeight)>1 : Math.abs(heroHeight-Math.max(520,.78*innerHeight))>1)) errors.push('Hero height');
  if(route==='menu' && document.querySelectorAll('.catalogue .print img').length!==3) errors.push('Menu images');
  const menuRoutes = [...document.querySelectorAll('#menu nav a')].map(a=>a.pathname);
  const order = pages.map(p=>missing && p==='index.html' ? '/' : '/'+p);
  if(menuRoutes.join()!==order.join()) errors.push('Menu routes');
  for (const el of document.querySelectorAll('picture source,img')) {
    if (!el.closest('picture') || !el.srcset || !el.sizes || /\bauto\b/i.test(el.sizes) ||
        !el.srcset.split(',').every(src => /\.webp\s+\d+w$/.test(src.trim()))) errors.push('Incomplete responsive source');
  }
  for (const image of document.images) {
    const hero = !!image.closest('.hero');
    if (!image.alt.trim() || !image.src.endsWith('.webp') ||
        !(+image.getAttribute('width')>0 && +image.getAttribute('height')>0)) errors.push('Incomplete image metadata');
    if(hero ? image.loading==='lazy'||image.fetchPriority!=='high' : image.loading!=='lazy'||image.decoding!=='async') errors.push('Image loading');
  }
  for(const el of document.querySelectorAll('.step picture')) {
    const r=el.getBoundingClientRect();
    if(el.closest('.step').querySelector('.caption').getBoundingClientRect().top < r.bottom-1) errors.push('Portrait must precede step copy');
    if(Math.abs(r.width/r.height-.8)>.015) errors.push('Step image aspect ratio');
  }
  if (servicePage) {
    for (const selector of ['.story','.included','.journey','.finishing','.audience','.faq-section','.enquiry','.closing']) {
      if (!document.querySelector(selector)) errors.push('Missing ' + selector);
    }
    if (document.querySelectorAll('.step').length !== (route==='menu/charcoal-grilled-fish'?4:3) || document.querySelectorAll('.faq-section details').length !== 5 || document.querySelectorAll('.included li').length !== 3 || document.querySelectorAll('.reel li').length!==3) errors.push('Incomplete service sections');
    if (![...document.querySelectorAll('h2')].some(h => h.textContent === 'Who it’s for')) errors.push('Missing audience');
    const action = document.querySelector('.enquiry a');
    if (action?.href!==address || !action.textContent.includes('WhatsApp')) errors.push('Service booking action');
  }
  await Promise.all([...urls].map(async href => {
    const url = new URL(href);
    try {
      if (/\.(?:webp|jpg)$/.test(url.pathname)) {
        const img = new Image();
        img.src = href;
        await img.decode();
        if (url.pathname.endsWith('.jpg') && (img.naturalWidth !== 1200 || img.naturalHeight !== 630)) errors.push('Preview size');
        if (url.pathname.endsWith('.webp') && !url.pathname.endsWith('-' + img.naturalWidth + '.webp')) errors.push('Wrong WebP width ' + href);
        return;
      }
      const response = await fetch(url, {method:url.hash ? 'GET' : 'HEAD'});
      if (!response.ok) {
        errors.push('Missing ' + href);
      } else if (url.hash) {
        const html = new DOMParser().parseFromString(await response.text(), 'text/html');
        if (!html.getElementById(decodeURIComponent(url.hash.slice(1)))) errors.push('Missing fragment ' + href);
      }
    } catch (error) {
      errors.push('Cannot check ' + href + ' (' + error.message + ')');
    }
  }));
  return errors;
}

async function inspectDetails(page, report, servicePage) {
  const details = await page.locator('details').all();
  if (servicePage && !details.length) report('Missing service FAQs');
  for (const item of details) {
    const summary = item.locator(':scope > summary');
    const name = await summary.textContent();
    const wasOpen = await item.evaluate(el => el.open);
    await summary.focus();
    await page.keyboard.press('Enter');
    if (await item.evaluate(el => el.open) === wasOpen) report('Enter failed on ' + name);
    await page.keyboard.press('Space');
    if (await item.evaluate(el => el.open) !== wasOpen) report('Space failed on ' + name);
  }
}

try {
  // The local server allowlists the public pages and their assets.
  browser = await chromium.launch({executablePath,args:['--no-sandbox']});
  for (const file of files) {
    const route = '/' + file;
    const missing = file === '404.html';
    const servicePage = file.startsWith('menu/') || file==='dine-in.html';
    for (const width of widths) {
      const page = await browser.newPage(mobile(width));
      const report = message => issues.push(route + ' ' + width + ': ' + message);
      page.on('pageerror', error => report(error.message));
      page.on('console', message => { if (message.type() === 'error') report('Console: ' + message.text()); });
      page.on('requestfailed', request => report(request.url() + ' ' + request.failure()?.errorText));
      page.on('response', response => { if (response.status() >= 400) report(response.status() + ' ' + response.url()); });
      page.on('request', request => { if (new URL(request.url()).origin !== origin) report('Remote request ' + request.url()); });
      await page.goto(origin + route);
      await page.evaluate(() => document.fonts.ready);
      if (!missing) await page.evaluate(decodeHero);
      const {text, attributes, description} = await page.evaluate(inspectCopy);
      checkCopy(route, text);
      checkCopy(route, attributes);
      if (/\b\d{4}\b/.test(text.replace(/055 551 1183|052 508 3304/g,''))) report('Year in page text');
      if (/\b\d\.\d\b|[★☆]|ratingValue|aggregateRating/i.test(attributes)) report('Rating in metadata or accessible text');
      if (width === widths[0]) {
        if (descriptions.has(description)) report('Duplicate description');
        descriptions.add(description);
      }
      (await page.evaluate(inspectLayout)).forEach(report);
      (await page.evaluate(inspectReferences, {servicePage,site,pages})).forEach(report);
      (await page.evaluate(inspectContrast)).forEach(report);
      {
        for(const disclosure of await page.locator('details').all()) {
          const original = await disclosure.evaluate(el=>{const open=el.open;el.open=true;return open;});
          (await page.evaluate(inspectLayout)).forEach(report);
          (await page.evaluate(inspectContrast)).forEach(report);
          await disclosure.evaluate((el,open)=>el.open=open, original);
        }
      }
      const floating = page.locator('.float');
      if (await floating.isVisible() || !await floating.evaluate(el => el.inert)) report('Floating link active at the hero');
      if (file==='index.html') {
        await page.locator('.hero a[href="#story"]').click();
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        if (!(await floating.isVisible()) || !await page.locator('header.past-hero').count()) report('Story link left hero in view');
      }
      await page.evaluate(() => scrollTo(0, document.querySelector('.hero').offsetHeight - 18));
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      if (await floating.isVisible() || !await floating.evaluate(el => el.inert)) report('Link active before hero fully out');
      await page.evaluate(() => scrollTo(0, document.querySelector('.hero').offsetHeight + 10));
      await floating.waitFor({state:'visible'});
      if (await floating.evaluate(el => el.inert || el.tagName!=='A' || el.offsetWidth < 44 || el.offsetHeight < 44 || !document.querySelector('header.past-hero') || !el.href.startsWith('https://wa.me/971555511183?text=') || el.href!==document.querySelector('.closing .primary').href || el.getBoundingClientRect().bottom>innerHeight-12 || el.getBoundingClientRect().right>innerWidth-12)) report('Invalid floating link or header after hero');
      if (width===390) {
        await page.emulateMedia({reducedMotion:'reduce'});
        if (file==='index.html') {
          const links=await page.locator('.preview .entry').all();
          if (links.length!==3 || await page.locator('.sequence img').count()!==3) report('Menu selection');
          for(const link of links) {
            await link.focus();
            if(!await link.evaluate(el=>el.matches(':focus') && el.pathname.startsWith('/menu/'))) report('Dish link');
          }
        }
        if (file==='style-inspiration.html') {
          const zoom=page.getByRole('button',{name:'Enlarge image 1'});
          await zoom.click();
          (await page.evaluate(inspectLayout)).forEach(report);
          (await page.evaluate(inspectContrast)).forEach(report);
          await page.keyboard.press('ArrowRight');
          if (await page.locator('#album picture').getAttribute('data-image')!=='harbour-light') report('Album arrow');
          await page.getByRole('button',{name:'Previous image'}).click();
          if (await page.locator('#album picture').getAttribute('data-image')!=='detail-1') report('Album button');
          await page.keyboard.press('Escape');
          await page.waitForFunction(()=>document.querySelectorAll('.gallery picture').length===5 && document.activeElement===document.querySelector('.zoom'));
        }
      }
      if (servicePage && width===390) {
        await page.getByRole('button',{name:'Next detail'}).click();
        await page.waitForFunction(()=>document.querySelector('.reel').scrollLeft>100);
        await page.getByRole('button',{name:'Previous detail'}).click();
        await page.waitForFunction(()=>document.querySelector('.reel').scrollLeft<2);
      }
      await page.evaluate(()=>scrollTo(0,0));
      await floating.waitFor({state:'hidden'});
      if (!await floating.evaluate(el=>el.inert)) report('Floating link not inert on return');
      await page.locator('.closing .primary').evaluate(el => el.scrollIntoView({block:'start',behavior:'instant'}));
      await floating.waitFor({state:'visible'});
      await inspectDetails(page, report, servicePage);
      await page.evaluate(()=>scrollTo(0,0));
      await floating.waitFor({state:'hidden'});
      const toggle = page.getByRole('button',{name:'Open menu'});
      await toggle.click();
      if (!await page.getByRole('dialog').isVisible() || await toggle.getAttribute('aria-expanded') !== 'true') report('Menu failed to open');
      (await page.evaluate(inspectContents)).forEach(report);
      (await page.evaluate(inspectLayout)).forEach(report);
      (await page.evaluate(inspectContrast)).forEach(report);
      const menuItems=page.locator('#menu a,#menu button');
      await menuItems.last().focus();
      await page.keyboard.press('Tab');
      if(!await menuItems.first().evaluate(el=>el===document.activeElement)) report('Tab escaped menu');
      await page.keyboard.press('Shift+Tab');
      if(!await menuItems.last().evaluate(el=>el===document.activeElement)) report('Shift+Tab escaped menu');
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !document.querySelector('dialog[open]') && document.activeElement === document.querySelector('.toggle'));
      await page.close();
    }
    for(const width of [768,1280]) {
      const page = await browser.newPage({viewport:{width,height:900}});
      await page.goto(origin + route);
      await page.evaluate(()=>document.fonts.ready);
      if (!missing) await page.evaluate(decodeHero);
      const errors = await page.evaluate(()=>{
        const failures=[];
        if (document.documentElement.scrollWidth>innerWidth) failures.push('Overflow');
        const visible = document.querySelector('footer .columns');
        if (document.querySelector('footer .big').scrollWidth>document.querySelector('footer .big').clientWidth+1) failures.push('Desktop wordmark width');
        if (visible.querySelectorAll(':scope > div').length!==3 || !visible.offsetHeight || document.querySelector('footer .compact').offsetHeight) failures.push('Desktop footer');
        for(const p of visible.querySelectorAll('p')) {
          const style=getComputedStyle(p);
          if(style.textTransform!=='uppercase' || style.letterSpacing!=='normal' || parseFloat(style.fontSize)<16) failures.push('Footer column headings');
        }
        for(const a of visible.querySelectorAll('a')) if(a.offsetHeight<44 || a.offsetWidth<44 || a.getBoundingClientRect().right>innerWidth+1 || getComputedStyle(a).textDecorationLine!=='none' || a.scrollWidth>a.offsetWidth+1) failures.push('Footer links');
        for(const [i,step] of [...document.querySelectorAll('.step')].entries()) {
          const img = step.querySelector('picture').getBoundingClientRect();
          const label = step.querySelector('.caption').getBoundingClientRect();
          if (Math.abs(img.width/img.height-.8)>.015 || (img.left<label.left)!==(i%2===0)) failures.push('Step layout');
        }
        return failures;
      });
      (await page.evaluate(inspectContrast)).forEach(reportError=>errors.push(reportError));
      if(width===1280 && file==='index.html') {
        if(await page.locator('.preview .entry').count()!==3) errors.push('Home dish count');
        if(await page.locator('.preview img').count()!==3) errors.push('Home dish images');
      }
      issues.push(...errors.map(e=>route+' '+width+': '+e));
      await page.close();
    }
    if (servicePage) {
      const page = await browser.newPage({...mobile(390), javaScriptEnabled:false});
      await page.goto(origin + route);
      await inspectDetails(page, message => issues.push(route + ' without JavaScript: ' + message), true);
      await page.close();
    }
    console.log(route, widths.join('/'));
  }
  // Check the actual status and asset resolution at a non-existent nested URL.
  const lost = await browser.newPage(mobile(390));
  lost.on('pageerror', error => issues.push('Nested 404: ' + error.message));
  lost.on('response', response => {
    if (response.request().resourceType() !== 'document' && !response.ok()) issues.push('Nested 404 asset ' + response.url());
  });
  const response = await lost.goto(origin + '/menu/missing/deep/page.html');
  if (response.status() !== 404 || !await lost.locator('.missing .hero a[href="/"]').isVisible() ||
      await lost.locator('meta[name=robots]').getAttribute('content') !== 'noindex') issues.push('Invalid nested 404');
  await lost.locator('.hero a[href="/"]').click();
  if (lost.url() !== origin + '/') issues.push('Home link on nested 404');
  await lost.close();
  const contents = await browser.newPage({reducedMotion:'reduce'});
  await contents.goto(origin+'/index.html');
  await contents.evaluate(()=>document.fonts.ready);
  await contents.locator('button.toggle').click();
  for (const [width,height] of [[320,844],[360,920],[390,1080],[430,1120],[768,1024],[820,1180],[1280,800]]) {
    await contents.setViewportSize({width,height});
    for (const err of await contents.evaluate(inspectContents)) issues.push(width+'×'+height+' '+err);
  }
  await contents.close();
} finally {
  await browser?.close();
  server.close();
}
console.log(issues.length ? issues.join('\n') : 'ALL OK at 360/390/430 on ' + pages.length + ' pages and 404. Metadata, copy, contrast, layout, controls, links, image decoding, contact details and console checks passed.');
process.exitCode = issues.length ? 1 : 0;
