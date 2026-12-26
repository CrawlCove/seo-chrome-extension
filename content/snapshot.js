// Page snapshot. Injected into the active tab when the toolbar button is
// pressed; reads the DOM and returns one plain object. It fetches nothing,
// changes nothing on the page and is the ONLY code that runs in the page.
// Everything it collects is a field the Crawl Cove desktop crawler also
// records for a page, so the checks in lib/checks.js can mirror the app's.
(() => {
  const doc = document
  const abs = (href) => {
    try { return new URL(href, doc.baseURI).href } catch { return null }
  }
  // A theme and a plugin can each write a robots tag; Google obeys the strictest, so all of them are read.
  const everyMeta = (name) => [...doc.querySelectorAll('meta[name]')].filter((m) => m.name.trim().toLowerCase() === name)
    .map((m) => (m.getAttribute('content') || '').trim()).filter(Boolean).join(', ') || null
  const meta = (name) => {
    const el = doc.querySelector(`meta[name="${name}" i]`)
    return el ? (el.getAttribute('content') ?? '') : null
  }
  const prop = (name) => {
    // Some themes write name="og:title"; link previews read that too.
    const el = doc.querySelector(`meta[property="${name}" i], meta[name="${name}" i]`)
    return el ? (el.getAttribute('content') ?? '') : null
  }
  // textContent joins two lines of a heading into one word ("Openinghours"), and
  // innerText changes the letters when CSS sets capitals. So: the source text, with
  // a space wherever the browser starts a new line or box.
  const text = (el) => {
    const parts = []
    const read = (node) => {
      for (const child of node.childNodes) {
        if (child.nodeType === 3) { parts.push(child.data); continue }
        if (child.nodeType !== 1 || /^(script|style|template)$/i.test(child.tagName)) continue
        const apart = /^br$/i.test(child.tagName) || !/^(inline|contents|ruby|none)/.test(getComputedStyle(child).display)
        if (apart) parts.push(' ')
        read(child)
        if (apart) parts.push(' ')
      }
    }
    if (el.childElementCount) read(el)
    else parts.push(el.textContent ?? '')
    return parts.join('').replace(/\s+/g, ' ').trim()
  }

  const pageUrl = new URL(location.href)
  const host = pageUrl.hostname.replace(/^www\./, '')
  const isInternal = (u) => {
    try { return new URL(u).hostname.replace(/^www\./, '') === host } catch { return false }
  }

  // Not the page's own copy: the windows of the common cookie tools, the choices of a dropdown and the
  // copies a carousel makes of its slides. The Crawl Cove app and the tools on crawlcove.com leave the
  // same ones out, so all three give a page one word count.
  const NOTICES = '#CybotCookiebotDialog, #onetrust-consent-sdk, #qc-cmp2-container, #didomi-host, #usercentrics-root, #usercentrics-cmp-ui, #cmplz-cookiebanner-container, #BorlabsCookieBox, #iubenda-cs-banner, #cookiescript_injected, #termly-code-snippet-support, #moove_gdpr_cookie_info_bar, #moove_gdpr_cookie_modal, #cookie-law-info-bar, #cliSettingsPopup, #shopify-pc__banner, #consent-manager, #acris--page-wrap--cookie-permission, #consent_manager-background, #stcm-wrapper, #trustarc-root, #ccc[role="region"], .cky-consent-container, .cky-modal, .osano-cm-window, .fc-consent-root, .acris-cookie-consent, .avia-cookie-consent-wrap, .cc-individual-cookie-settings, .ccm-root, .cookiefirst-root, [fs-cc="banner"], [fs-cc="preferences"], [data-aid="FOOTER_COOKIE_BANNER_RENDERED"], div[consent-skip-blocker][data-bg]'
  const COPIES = '.slick-cloned, .swiper-slide-duplicate, .owl-item.cloned, .splide__slide--clone, .flickity-clone, .glide__slide--clone'
  const NOT_COPY = `${NOTICES}, ${COPIES}, select, datalist, .iti__country-list`

  const headings = [...doc.querySelectorAll('h1, h2, h3, h4, h5, h6')].filter((h) => !h.closest(`${NOTICES}, ${COPIES}`)).map((h) => ({
    level: Number(h.tagName[1]),
    text: text(h).slice(0, 200)
  }))

  // Visible body words. innerText follows CSS, so script, style, noscript and
  // display:none content are already excluded; nothing on the page is touched.
  /* words:start */
  function countWords(text) {
    const unspaced = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u
    if (!unspaced.test(text)) return text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
    let n = 0
    for (const s of new Intl.Segmenter('en', { granularity: 'word' }).segment(text)) if (s.isWordLike) n++
    return n
  }
  /* words:end */
  let wordCount = doc.body ? countWords(doc.body.innerText || '') : 0
  for (const el of doc.querySelectorAll(NOT_COPY)) {
    // innerText of a hidden element is all its text, and the body's never held it.
    if (el.parentElement?.closest(NOT_COPY) || !el.getClientRects().length) continue
    wordCount -= countWords(el.innerText || '')
  }
  wordCount = Math.max(0, wordCount)

  // The Crawl Cove app's list (non-descriptive-anchor-text), in its order.
  const VAGUE = new Set([
    'click here', 'here', 'read more', 'more', 'learn more', 'this', 'this page', 'link', 'click', 'read', 'continue',
    'continue reading', 'details', 'more details', 'more info', 'find out more', 'see more', 'view', 'view more', 'go',
    'go here', 'this link', 'read this', 'view all', 'discover more', 'view details', 'view full details', 'explore',
    'more information',
    // German
    'hier', 'hier klicken', 'klicken sie hier', 'mehr', 'mehr erfahren', 'mehr informationen', 'mehr infos',
    'mehr lesen', 'weiterlesen', 'alle anzeigen', 'jetzt entdecken',
    // French
    'ici', 'cliquez ici', 'en savoir plus', 'lire la suite', 'voir plus',
    // Spanish
    'aquí', 'haz clic aquí', 'más información', 'leer más', 'saber más', 'ver más',
    // Italian
    'clicca qui', 'scopri di più', 'leggi di più', 'leggi tutto', 'vedi tutti', 'vedi tutte', 'approfondisci',
    // Portuguese
    'clique aqui', 'saiba mais', 'leia mais', 'ver mais', 'veja mais',
    // Dutch
    'klik hier', 'lees meer', 'lees verder', 'bekijk alles',
    // Polish
    'więcej', 'czytaj więcej', 'zobacz więcej', 'dowiedz się więcej', 'zobacz wszystkie',
    // Swedish, Danish
    'klicka här', 'läs mer', 'læs mere',
    // Russian
    'подробнее', 'узнать больше', 'читать далее',
    // Japanese, Korean
    'こちら', '詳しくはこちら', '詳細はこちら', '続きを読む', '자세히 보기'
  ])
  const plain = (t) => t.normalize('NFC').toLowerCase().replace(/^[\s.,!?»›→…"'`()«‹<>]+|[\s.,!?»›→…"'`()«‹<>]+$/g, '')
  const here = location.href.split('#')[0]
  const anchors = [...doc.querySelectorAll('a[href]')]
  let internal = 0, external = 0, nofollowInternal = 0, nofollowExternal = 0
  const vagueAnchors = []
  const internalHrefs = new Set()
  const linkList = []
  // Nofollow is right on a login, basket or search page, on a file and on a link that carries a query
  // (share, reply, filter); and it holds nothing back when the page also links there without it.
  const nofollowed = new Set(), followed = new Set()
  const nofollowIsRight = (u) => u.search !== '' || u.hash.toLowerCase() === '#respond'
    || /\.(jpe?g|png|gif|webp|avif|svg|bmp|ico|pdf|docx?|xlsx?|pptx?|odt|csv|zip|mp4|webm|mp3|ics|vcf)$/i.test(u.pathname)
    || /\/(log-?in|sign-?in|sign-?up|register|log-?out|(my-?)?account|basket|cart|checkout|wish-?list|favou?rites|search|wp-login\.php|wp-admin)(\/|$)/i.test(u.pathname)
  for (const a of anchors) {
    const href = a.getAttribute('href') || ''
    if (/^(#|mailto:|tel:|javascript:)/i.test(href)) continue
    const url = abs(href)
    if (!url || !/^https?:/i.test(url)) continue
    const rel = (a.getAttribute('rel') || '').toLowerCase()
    const nofollow = /\bnofollow\b/.test(rel)
    const label = text(a) || (a.querySelector('img') ? `[image: ${a.querySelector('img').getAttribute('alt') || 'no alt'}]` : '')
    const int = isInternal(url)
    if (int) {
      internal++
      internalHrefs.add(url.split('#')[0])
      if (nofollow) nofollowInternal++
      const target = url.split('#')[0]
      if (!nofollow) followed.add(target)
      else if (target !== here && !nofollowIsRight(new URL(url))) nofollowed.add(target)
      const low = plain(label)
      if (VAGUE.has(low) && url.split('#')[0] !== here && vagueAnchors.length < 10) vagueAnchors.push({ text: low, href: url })
    } else {
      external++
      if (nofollow) nofollowExternal++
    }
    if (linkList.length < 1500) linkList.push({ href: url, text: label.slice(0, 120), internal: int, rel: rel || '', target: a.getAttribute('target') || '' })
  }

  const imgs = [...doc.querySelectorAll('img')]
  const missingAlt = imgs.filter((i) => !i.hasAttribute('alt')).length
  const emptyAlt = imgs.filter((i) => i.hasAttribute('alt') && i.getAttribute('alt').trim() === '').length
  // The first image a visitor sees: on screen before any scrolling, not a tracking pixel, not an icon.
  const declared = (i, side) => parseInt(i.getAttribute(side) ?? '', 10)
  const firstImg = imgs.find((i) => (i.getAttribute('src') || i.getAttribute('data-src')) && !/^data:/.test(i.getAttribute('src') || '')
    && !(declared(i, 'width') <= 1 || declared(i, 'height') <= 1) && i.getClientRects().length > 0)
  const seenFirst = !!firstImg && !(declared(firstImg, 'width') <= 48 && declared(firstImg, 'height') <= 48)
    && firstImg.getBoundingClientRect().top + window.scrollY < window.innerHeight
  const firstImageLazy = seenFirst && (firstImg.getAttribute('loading') || '').toLowerCase() === 'lazy'
  const imageList = imgs.slice(0, 500).map((i) => ({
    src: abs(i.currentSrc || i.getAttribute('src') || i.getAttribute('data-src') || '') || '',
    alt: i.hasAttribute('alt') ? i.getAttribute('alt') : null,
    width: i.naturalWidth || null,
    height: i.naturalHeight || null,
    displayWidth: i.clientWidth || null,
    loading: (i.getAttribute('loading') || '').toLowerCase() || null,
    sized: i.hasAttribute('width') && i.hasAttribute('height')
  }))

  const jsonLd = [...doc.querySelectorAll('script[type="application/ld+json" i]')]
    .map((s) => (s.textContent || '').trim())
    .filter((s) => s !== '')

  const hreflang = [...doc.querySelectorAll('link[rel="alternate"][hreflang]')].map((l) => ({
    lang: (l.getAttribute('hreflang') || '').trim(),
    href: abs(l.getAttribute('href') || '')
  }))

  // Mixed content: http:// subresources on an https page.
  const mixed = []
  if (pageUrl.protocol === 'https:') {
    const sel = 'img[src], script[src], iframe[src], link[rel~="stylesheet"][href], video[src], audio[src], source[src]'
    for (const el of doc.querySelectorAll(sel)) {
      const v = el.getAttribute('src') || el.getAttribute('href') || ''
      if (/^http:\/\//i.test(v) && mixed.length < 20) mixed.push(v)
    }
  }

  // Lab web vitals from the page's own performance timeline (buffered entries
  // survive until the popup asks). Field data is what Google ranks on; these
  // are the same metrics measured on this load, on this machine.
  const perf = { ttfbMs: null, domContentLoadedMs: null, loadMs: null, transferBytes: null, resources: null, lcpMs: null, cls: null, domNodes: doc.getElementsByTagName('*').length }
  try {
    const nav = performance.getEntriesByType('navigation')[0]
    if (nav) {
      perf.ttfbMs = Math.round(nav.responseStart)
      perf.domContentLoadedMs = Math.round(nav.domContentLoadedEventEnd)
      perf.loadMs = Math.round(nav.loadEventEnd) || null
      perf.transferBytes = nav.transferSize || null
    }
    const res = performance.getEntriesByType('resource')
    perf.resources = res.length
    perf.resourceBytes = res.reduce((a, r) => a + (r.transferSize || 0), 0) + (perf.transferBytes || 0)
    // LCP and layout shifts come from the async probe (buffered observers).
  } catch { /* some pages disable the timeline */ }

  // Text for the focus-keyword check: body text (capped) and the first
  // paragraph after the H1, so the popup can say where a keyword appears.
  const bodyText = doc.body ? (doc.body.innerText || '').replace(/\s+/g, ' ').slice(0, 200000) : ''
  const firstH1 = doc.querySelector('h1')
  let firstParagraph = ''
  if (firstH1) {
    let n = firstH1
    for (let i = 0; i < 40 && n; i++) {
      n = n.nextElementSibling || (n.parentElement && n.parentElement !== doc.body ? n.parentElement.nextElementSibling : null)
      if (!n) break
      const p = n.matches('p') ? n : n.querySelector('p')
      if (p && text(p).length > 40) { firstParagraph = text(p).slice(0, 600); break }
    }
  }
  if (!firstParagraph) { const p = [...doc.querySelectorAll('p')].find((x) => text(x).length > 40); if (p) firstParagraph = text(p).slice(0, 600) }

  const canonicalEl = doc.querySelector('link[rel="canonical"]')
  const canonical = canonicalEl ? abs(canonicalEl.getAttribute('href') || '') : null
  const title = doc.querySelector('head > title, title')
  const h1s = headings.filter((h) => h.level === 1)

  return {
    url: location.href,
    protocol: pageUrl.protocol,
    pathname: pageUrl.pathname,
    host: pageUrl.hostname,
    contentType: doc.contentType || null,
    title: title ? text(title) : null,
    metaDescription: meta('description'),
    canonical,
    robotsMeta: everyMeta('robots'),
    googlebotMeta: everyMeta('googlebot'),
    htmlLang: doc.documentElement.getAttribute('lang'),
    viewport: meta('viewport'),
    headings,
    h1Count: h1s.length,
    wordCount,
    links: { internal, external, nofollowInternal, nofollowQuestioned: [...nofollowed].filter((u) => !followed.has(u)).length, nofollowExternal, uniqueInternal: internalHrefs.size, vagueAnchors, list: linkList },
    images: { count: imgs.length, missingAlt, emptyAlt, firstImageLazy, list: imageList },
    perf,
    bodyText,
    firstParagraph,
    jsonLd,
    social: {
      ogTitle: prop('og:title'),
      ogDescription: prop('og:description'),
      ogImage: prop('og:image'),
      twitterCard: meta('twitter:card'),
      twitterTitle: meta('twitter:title'),
      twitterDescription: meta('twitter:description'),
      twitterImage: meta('twitter:image'),
      ogType: prop('og:type'),
      ogUrl: prop('og:url')
    },
    favicon: (() => { const l = doc.querySelector('link[rel~="icon"]'); return l ? abs(l.getAttribute('href') || '') : null })(),
    metaKeywords: meta('keywords'),
    charset: doc.characterSet || null,
    hreflang,
    mixedContent: mixed,
    tableCount: doc.querySelectorAll('table').length,
    visible: {
      timeElements: doc.querySelectorAll('time[datetime]').length,
      publishedMeta: prop('article:published_time'),
      modifiedMeta: prop('article:modified_time'),
      authorMeta: meta('author') || prop('article:author'),
      relAuthor: doc.querySelectorAll('a[rel~="author"]').length
    },
    renderedAt: new Date().toISOString()
  }
})()
