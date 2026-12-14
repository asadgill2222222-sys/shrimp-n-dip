# Shrimp N Dip

## Art direction

The first photograph brings fish, shrimp and soup together. The pages that follow move closer, from coals and grill marks to the curl of a shrimp and the steam above a spoon. The rhythm of the wave mark carries from the masthead into the photographs and the last page of the journal.

### Typography

Montagu Slab at weight 560, optical size 92, gives the masthead its broad, square feet and round counters. Its two descending p shapes leave room for a small N between ripples. Set titles and step figures in the same cut, with a close fit and open line endings. Fira Sans Regular gives the food writing, captions and directions a warmer, narrower voice. Both fonts use local WOFF2 files with English character sets. The font notices accompany the files in [fonts](fonts/).

### Layout signature
Read the site like a coastal food journal, from the smoke over the grill to the last spoonful. The cover fills the screen with a table seen from above on phones and across the wood on wider screens. Set the name near the foot in one broad line, the N held between two wave strokes. A small line-cut shrimp sits by the header name. The menu opens down the page like a table of contents with the three dishes tucked into the menu entry.

Carry the ripples across the page as fine clay dividers. Pair a big opening line with a close photograph, then let a strip of three food photographs lead into the dish links. The full menu gives each dish a separate print on a shared field with staggered sizes. Use square corners, natural colour and salt or cream margins. Number the 4:5 cooking and order photographs with large burnt clay figures at the paper edge, alternating sides across the spread. Keep the photo first on a phone. Give readers control of detail notes and enlarged gallery photographs. Motion stays with the controls and the opening menu, with an immediate state change under reduced motion.

Leave the end of each feature light, with one navy WhatsApp action and a separate column for location and reviews. The directory folds into three rows on a phone. Repeat the wave-set N in a wide, fading impression of the name along the sea salt footer.

## Colour and contrast

Harbour cream #FBF6EE, sail canvas #F2EADD and sea salt #E6E9E8 carry the page. Deep slate ink #18232E, burnt clay #8E3A24 and harbour grey #4B5862 carry the text. Slate navy #1E2F40 carries the WhatsApp action. Spice red #B5543A, driftwood #B9A88F and pale sand #E9D9C2 pick out the waves and fine rules.

The [palette table](BRAND.md) gives the contrast on each light surface. The top fade ends at 80 pixels. The lower gradient follows the height of the copy, leaving the centre of the photograph clear. The [text contrast check](qa/hero-contrast.mjs) and [photo comparison](qa/hero-brightness.mjs) cover widths of 360, 390, 430, 768, 1280, 1440 and 1920 pixels.

## Restaurant details

- The menu covers charcoal-grilled fish, grilled shrimp and creamy seafood soup. The pictures and preparation steps illustrate the dishes. Guests can ask the restaurant about ingredients and availability.
- Guests can dine in, collect an order or ask about the restaurant’s own delivery. The restaurant confirms opening times directly.
- Contact gives the address as Persia N13, Warsan First, International City, Dubai. The full name Shrimp N Dip Seafood Restaurant appears on Contact and in each footer.
- The primary number is [055 551 1183](tel:+971555511183). The owner has yet to confirm WhatsApp on this number. The second mobile [052 508 3304](tel:+971525083304) appears only on Contact.
- The footer and Contact link to [Facebook](https://www.facebook.com/Shrimpndip). The [Maps search](https://www.google.com/maps/search/?api=1&query=Shrimp%20N%20Dip%20Seafood%20Restaurant%20Persia%20N13%20International%20City%20Dubai) opens directions and reviews. The rating appears as plain text only in the closing section.

## Sections by page

The header overlays each full-bleed cover. The floating WhatsApp link appears after the cover leaves the screen. It uses the same message as the closing invitation. The [Footer with Big Wordmark by @vilqor](https://21st.dev/@vilqor/components/wordmark-footer) follows the closing section.

| Page | Sections after the cover |
| --- | --- |
| [Home](index.html) | First, the smoke / On the menu / From grill to doorstep / Eating here? / Style inspiration / What’s on the grill today? |
| [Menu](menu.html) | A taste of the coast / Where are you eating? / What takes your fancy? |
| [Charcoal-grilled fish](menu/charcoal-grilled-fish.html) | Where the skin crackles / What to expect / Over the embers / Tasting notes / Who it’s for / Questions about fish / Fish from the grill |
| [Grilled shrimp](menu/grilled-shrimp.html) | The curve of a shrimp / What to expect / From heat to plate / Tasting notes / Who it’s for / Questions about shrimp / Thinking of shrimp? |
| [Seafood soup](menu/seafood-soup.html) | Steam on the spoon / What to expect / From pot to bowl / Tasting notes / Who it’s for / Questions about soup / A bowl for you? |
| [Dine in](dine-in.html) | Make room at the table / Before you visit / A meal together / Table notes / Who it’s for / Table questions / Ask for a table |
| [Order](order.html) | Straight to the restaurant / An order from the grill / Deciding what to order? / Place your order |
| [Style inspiration](style-inspiration.html) | Around the table / Back to the food / Join us for seafood |
| [About](about.html) | One grill in Dubai / A plate in the middle / At your own table / Come to the grill |
| [FAQ & ordering](faq.html) | How to reach us / At the table or at home / Still have a question? |
| [Contact](contact.html) | Restaurant address and phone / Planning a meal / Talk to the restaurant |

## Photographs

Home changes from an overhead portrait to a wide table view at 768 pixels. The preload and picture share the same responsive sizes. The Order cover frames the bags, cartons and shrimp. The [sharing preview](images/whatsapp-preview.jpg) uses the wide Home photograph.

On a phone the charcoal-grilled fish sits diagonally in its cover. On a wide screen the frame follows the grill lengthwise. The [stylesheet](site.css) sets these crops while the Menu print keeps the original orientation. The gallery moves the selected photograph into the enlarged view and returns it to its original frame when the visitor closes the viewer.

| Page | Hero | Body in reading order |
|---|---|---|
| [Home](index.html) | hero-mobile / hero-wide | step-fish-grill, fish-detail, shrimp-detail, soup-detail, step-pack, gallery-1, detail-1 |
| [Menu](menu.html) | menu-spread | svc-fish, svc-shrimp, svc-soup |
| [Charcoal-grilled fish](menu/charcoal-grilled-fish.html) | svc-fish | step-charcoal, step-fish-grill, coals-detail, fish-detail |
| [Grilled shrimp](menu/grilled-shrimp.html) | svc-shrimp | spice-tray, step-shrimp-grill, shrimp-detail |
| [Seafood soup](menu/seafood-soup.html) | svc-soup | step-soup-pot, soup-detail, gallery-2, detail-2 |
| [Dine in](dine-in.html) | dining-room | table-set, dining-guests, sharing-table |
| [Order](order.html) | takeaway-pack | step-message, menu-spread, step-charcoal, step-fish-grill, step-shrimp-grill, step-plate, step-pack, step-handover |
| [Style inspiration](style-inspiration.html) | gallery-1 | detail-1, harbour-light, spice-tray, table-set, gallery-2 |
| [About](about.html) | about-room | about-kitchen, coals-detail |
| [FAQ & ordering](faq.html) | harbour-light | Text only |
| [Contact](contact.html) | closing | Text only |

## Image register

| Slot | Ratio | Source | Alt text |
|---|---|---|---|
| hero-mobile | 9:16 | real | Grilled fish, shrimp and a bowl of soup on cream linen beside a coil of rope. |
| hero-wide | 16:9 | real | Steam rises from a clay bowl between grilled fish and a navy tray of shrimp. |
| svc-fish | 4:5 | real | Smoke curls above a whole fish and a lemon half on a charcoal grill. |
| svc-shrimp | 4:5 | real | Grilled shrimp gleam on a speckled navy plate with wedges of lemon. |
| svc-soup | 4:5 | real | Steam rises from a dark ceramic bowl of creamy seafood soup. |
| menu-spread | 4:5 | real | An overhead view of grilled fish, shrimp and soup on pale linen. |
| dining-room | 4:5 | real | Daylight falls across wooden tables and woven lamps in an empty dining room. |
| takeaway-pack | 4:5 | real | Folded paper bags and lidded boxes beside an open carton of grilled shrimp. |
| step-message | 4:5 | real | Hands hold a phone above a wooden table beside a dark plate. |
| step-charcoal | 4:5 | real | Embers glow under bare grill bars beside a sunlit window. |
| step-fish-grill | 4:5 | real | A cook uses tongs to turn a fish as smoke rises from the coals. |
| step-shrimp-grill | 4:5 | real | A brush passes over shrimp lined up on a hot grill. |
| step-soup-pot | 4:5 | real | A hand tips a ladle of steaming soup from a steel pot into a bowl. |
| step-plate | 4:5 | real | A hand places parsley on grilled fish on a navy plate. |
| step-pack | 4:5 | real | Gloved hands lower a tray of grilled shrimp into a paper bag. |
| step-handover | 4:5 | real | A man passes a paper bag to someone in a doorway. |
| fish-detail | 4:5 | real | Dark grill lines run across the skin of a fish beside a lemon wedge. |
| shrimp-detail | 4:5 | real | Curled shrimp with dark grill marks on a pale speckled plate. |
| soup-detail | 4:5 | real | A spoon lifts a shrimp from creamy soup in a blue bowl. |
| spice-tray | 4:5 | real | Lemons, herbs and clay bowls of spices fill a wooden tray. |
| table-set | 4:5 | real | Napkins tied with twine lie beside navy plates and glasses of water. |
| coals-detail | 4:5 | real | A plate of grilled fish rests beside the glowing embers of a grill. |
| detail-1 | 1:1 | real | A coil of rope and a piece of driftwood frame a navy plate of grilled fish. |
| detail-2 | 1:1 | real | A clay bowl and grilled shrimp rest on a weathered board. |
| about-room | 4:5 | real | Woven shades hang over empty tables facing an open kitchen. |
| about-kitchen | 4:5 | real | A cook in navy tends fish on a grill near a dining room. |
| gallery-1 | 4:5 | real | A plate of grilled fish rests on sunlit wood beside blue water. |
| gallery-2 | 4:5 | real | Shrimp shells, a spoon in a nearly empty soup bowl and crumpled napkins. |
| sharing-table | 4:5 | real | Hands reach across a table to share grilled shrimp and fish. |
| harbour-light | 4:5 | real | A dark jug and pale flowers stand beside grilled fish in window light. |
| dining-guests | 4:5 | real | A child reaches across a table between two adults near an open kitchen. |
| closing | 4:5 | real | Pendant lights glow through a shop window behind an empty pavement table. |
