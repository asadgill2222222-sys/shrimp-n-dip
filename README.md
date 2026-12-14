# Shrimp N Dip

Shrimp N Dip Seafood Restaurant is an independent restaurant in International City, Dubai. Visitors can browse the menu, plan a meal at the restaurant or ask about takeaway and delivery on WhatsApp.

## Pages

| Page | File |
| --- | --- |
| Home | [index.html](index.html) |
| Menu | [menu.html](menu.html) |
| Charcoal-grilled fish | [menu/charcoal-grilled-fish.html](menu/charcoal-grilled-fish.html) |
| Grilled shrimp | [menu/grilled-shrimp.html](menu/grilled-shrimp.html) |
| Seafood soup | [menu/seafood-soup.html](menu/seafood-soup.html) |
| Dine in | [dine-in.html](dine-in.html) |
| Order | [order.html](order.html) |
| Style inspiration | [style-inspiration.html](style-inspiration.html) |
| About | [about.html](about.html) |
| FAQ & ordering | [faq.html](faq.html) |
| Contact | [contact.html](contact.html) |

## Before sharing

- The owner has **not yet confirmed WhatsApp on 055 551 1183**. Confirm that the number receives messages and calls. Check the prefilled message from each page on a phone.
- Confirm the second mobile number 052 508 3304 on Contact and the address at Persia N13, Warsan First, International City, Dubai. Check the [Maps search](https://www.google.com/maps/search/?api=1&query=Shrimp%20N%20Dip%20Seafood%20Restaurant%20Persia%20N13%20International%20City%20Dubai) and [Facebook page](https://www.facebook.com/Shrimpndip) with the owner.
- Ask the owner to review the illustrated dishes, ordering information, photographs and Google rating in the closing section.
- Check the [sharing preview](images/whatsapp-preview.jpg) and repeat the mobile checks on the deployed site.

## Deploy on Vercel

Import the GitHub repository into Vercel. Use the repository root, select **Other** for the framework, leave the install and build commands empty and set the output directory to `.`. The static site needs no build step. [vercel.json](vercel.json) sets the response headers. [.vercelignore](.vercelignore) excludes documentation, maintenance scripts and local test files.

The configured origin is `https://shrimp-n-dip.vercel.app`. The home URL ends in `/`. Other pages keep their `.html` paths, including the three pages under `menu/`. [404.html](404.html) uses root-relative assets and links for missing URLs at any depth. It carries `noindex` and stays out of [sitemap.xml](sitemap.xml).

## Change the site origin

Run this command from the repository root with the new HTTP or HTTPS origin. Leave out any path, credentials, query string or fragment.

```sh
node scripts/set-site-url.mjs https://example.com
```

The script reads the current origin from the canonical link in [index.html](index.html). It updates every HTML page, including the menu subpages and the 404, plus [robots.txt](robots.txt), the sitemap and this README. Repeating the same command leaves the files untouched. Redeploy after changing the origin.

## Mobile loading

- The browser preloads the selected WebP cover at high priority. Home switches from an overhead portrait to a wide view at 768 pixels.
- All pictures specify their dimensions, alternative text and responsive sizes. Photos below the cover load lazily and decode asynchronously.
- [site.css](site.css) holds the palette, fonts and layout. Both local WOFF2 fonts preload and use `font-display: swap`. The browser defers [site.js](site.js) until it has parsed the page.
- HTML, CSS and JavaScript revalidate on each visit. Images, fonts and the icon stay cached for a year. Give replacement assets new filenames and update their links.

## Local verification

Run the checks from the repository root with Node.js, Chrome, Hallmark and Python 3 with Pillow and NumPy. The local `qa/node_modules` link provides `playwright-core`, `puppeteer-core`, `lighthouse` and `chrome-launcher`. For a new checkout, install those packages under `qa/` or link a shared installation. [qa/server.mjs](qa/server.mjs) sets the Chrome executable path.

```sh
node qa/sloplint.mjs
node qa/check.mjs
node qa/hero-contrast.mjs
node qa/hero-brightness.mjs
python3 qa/contrast.py
node qa/shots.mjs
node qa/lh.mjs
```

Each browser check starts and stops its own local server. The layout and link checks cover all 11 pages and the 404 at widths of 360, 390 and 430 pixels. The photo checks cover seven widths from 360 through 1920 pixels. Opening screenshots at 390 × 844 go to `qa/reports/shots/`.

Lighthouse tests one page at a time in a fresh browser. It saves three mobile runs per page in `lighthouse/samples/` and writes the report with the median performance score to `lighthouse/` and `lighthouse-summary.md`. Each run must have zero layout shift and full accessibility, best practices and SEO scores.

After deployment, run `node qa/lh.mjs --live` to check the configured origin. Live reports and their summary go to `lighthouse/live/`.
