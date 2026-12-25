# Why this extension stands out, and how to market it

## The field

The SEO extensions people actually install (Detailed SEO Extension, SEO META in
1 CLICK, SEOquake, META SEO inspector, Ahrefs SEO Toolbar, MozBar) all do the
same job: show title, metas, headings, links, images, schema, sometimes a
third-party authority metric that needs an account. None of them answers the
question SEOs are being asked in 2026: "will ChatGPT, Perplexity or AI
Overviews cite this page?"

## The wedge

1. **AI answer visibility, on the page you are looking at.** 24 named AI
   crawlers, allowed or blocked, graded by what each one is for. Snippet
   blocks that silently remove pages from AI Overviews. llms.txt. An
   extractability score with the five signals spelled out. None of the
   best-known SEO toolbars checks this on the page you are on (checked 25 Oct
   2026), so the first screenshot and the first sentence of the listing are
   this, not "view meta tags". Small AI-only extensions do exist (SAGE,
   RadarKit, Adobe AI Content Visibility Checker and about 15 more), so never
   claim "the only" or "the first". SAGE also runs AI and on-page checks
   together and warns on snippet blocks (its package read on 23 Dec 2026), so
   "both halves in one panel" is not the edge either. The edge is the desktop
   crawler's check ids and severities, open source, and the open export format.
2. **Same checks as the desktop crawler.** The extension is a one-page
   preview under the same ids, names and severities. That makes the upsell
   literal: "this page has it, how many of your other pages do?" One button
   goes to the full crawl.
3. **Private and open.** No account, no analytics, no host permissions, the
   only requests are to the site you are on, and the source is public. Six of
   the eight best-known extensions run on every site you visit; this one reads
   a page only when you click (manifests read on 23 Dec 2026).
4. **Exports in an open format.** Markdown for a client note; JSON that the
   Sheets importer, JS library and MCP server already read.

## Launch plan (suggested order)

- Store listing (Bloo: developer account, upload the zip from `npm run pack`,
  copy in docs/store-listing.md).
- Page on crawlcove.com: /open-source/crawlcove-chrome-extension, plus a
  "Can AI quote this page? Check in one click" post targeting
  "seo chrome extension" and "ai visibility checker chrome extension".
- Product Hunt style launch is cheap here because the hook is one sentence:
  "An SEO extension that also tells you whether AI can quote your page."
- Comparison section on the listing page: one table, us vs the five
  incumbents, rows = AI crawler access, snippet block detection, llms.txt,
  extractability, privacy, open source, price.
- Add the extension to the Related tools footer of every CrawlCove repo and
  to the /open-source index.

## What to measure

Store installs and weekly users (Store dashboard), clicks on the
utm_medium=seo-chrome-extension links in GA4, and whether /download visits
with that medium convert to trials. Under 30 of anything is a rumour.
