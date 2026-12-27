# Changelog

## Unreleased

- A heading or link on two lines keeps its words apart. "Opening<br>hours" was
  shown as "Openinghours", and a link made of blocks as "Readmore".
- An open cookie window, the choices of a dropdown and the copies a carousel
  makes of its slides no longer add to the word count, and the headings of a
  cookie window are not headings of the page.
- Vague link text reads the same 107 labels as the Crawl Cove app, in 13
  languages ("view all", "mehr erfahren"), also with an arrow beside them
  ("Read more →"). A link back to the page it sits on is left out, and so is a
  label that is the page's own name ("Details" opening /details).
- Four checks follow the Crawl Cove app's rules. Nofollow is not questioned on
  login, basket and search pages, files and links with a query. The first image
  counts as lazy only when it is on screen before scrolling. One heading that
  asks a question is enough for answer structure. A single hreflang tag that
  names the page itself is not a problem.
- A noindex in a second robots tag, or in an `X-Robots-Tag` header written for
  `googlebot`, is found. A header written for another crawler is not counted.
- A `Crawl-delay` line between two crawlers in robots.txt no longer hides that the
  second one's rules apply to the first as well.
- A Chinese, Japanese or Korean title is no longer called short for having few
  characters. Each counts as two letters, as wide as a result draws it.
- A `lang` that names another language than the text is reported: `lang="en"` on a
  French page. A page with no `lang` is told which language to write.
- Nofollow is not questioned on login, basket and account pages in other
  languages either, nor on `/imunify-bot-check`, a hidden link web hosts add to
  catch bots.

## 1.2.1 (2026-12-25)

- Word count reads Chinese, Japanese, Thai, Lao, Khmer and Burmese. These have
  no spaces between words, so a full page came out as a dozen words and was
  called thin.
- The focus keyword check finds words written in those scripts, and no longer
  breaks Hindi, Bengali or Tamil words at their vowel signs.

## 1.2.0 (2026-12-25)

Checked against 650 real business pages and 1,681 real robots.txt files.

- Schema: a business type such as RealEstateAgent, LegalService or Dentist now
  counts as organisation markup. Home pages that had it were told they had none.
- Schema tab: asks only for what Google asks for. An Organization or Article
  has nothing required, a rating may carry `reviewCount` or `ratingCount`, a
  service listed under `makesOffer` needs no price, and common business types
  follow the LocalBusiness rules.
- AI crawlers: Meta-WebIndexer added (24 in all). Several robots.txt groups for
  one crawler are read as one, `Disallow: /*` counts as the whole site, and the
  misspellings Google accepts are read. A page in an allowed folder of a closed
  site now shows as allowed.
- Campaign tags in the address (`utm_`, `gclid`) no longer make the canonical
  or the hreflang set look wrong.
- `og:` tags written with `name=` instead of `property=` are read.

## 1.1.0 (2026-10-25)

For people who do this all day.

- Keyword tab: a focus keyword check scored on placement (title, H1, meta
  description, opening paragraph, H2/H3, URL, body) with density and
  stuffing warnings, plus the phrases the page itself repeats most, one click
  to test any of them. The keyword is remembered per site.
- Page tab: Google search preview with cut-off warnings, and lab web vitals
  from this load (LCP, CLS, TTFB, DOMContentLoaded, page weight and request
  count, DOM size) with good / needs work / poor colouring.
- Schema tab: every JSON-LD node by type with the required and recommended
  properties Google's rich result docs list, missing ones named, and a
  one-click Rich Results Test.
- Links tab: every link with its text, internal or external, rel and
  target, filterable, and every image with alt, natural and displayed size,
  loading attribute and missing width/height. CSV copy and download for
  both.
- Tools tab: highlight headings, nofollow links, external links or images
  without alt on the page itself; one-click checks of the current URL in
  Google, Bing, PageSpeed Insights, Rich Results Test, the schema.org
  validator, the Wayback Machine and the W3C validator; robots.txt,
  sitemap.xml and llms.txt; the Crawl Cove free tools.
- Copy the heading outline. Keyboard shortcut Alt+Shift+C opens the popup.
- Popup is 460px wide; tabs scroll.

## 1.0.0 (2026-10-24)

Initial release.

- One click on any page: on-page SEO findings under the same check ids,
  titles and severities as the Crawl Cove desktop crawler.
- AI answer visibility panel: extractability score (formula 1.0.0, the same
  one the desktop app uses), which of 23 AI crawlers may read the page
  (robots.txt, root and path rules, graded by purpose: search, user fetch,
  training), snippet blocks in the robots meta, googlebot meta or
  X-Robots-Tag header, llms.txt presence.
- AI checks: ai-bot-access, ai-snippet-blocked, ai-llms-txt,
  ai-extractability, ai-answer-structure, ai-author-authority,
  ai-content-freshness, ai-entity-markup.
- Classic checks: title, title-length, meta-description, canonical,
  insecure-canonical, robots-noindex, heading-h1, heading-order, html-lang,
  viewport-missing, social-meta, structured-data-missing, schema-validity,
  thin-content, content-under-structured, hreflang, mixed-content,
  image-alt, lazy-loaded-first-image, nofollow-internal-link,
  non-descriptive-anchor-text.
- Export: Markdown report, JSON whose page record follows the Crawl Cove
  export spec.
- No account, no analytics, no remote calls: the only requests are
  same-origin fetches of robots.txt, llms.txt and the page's own headers.
