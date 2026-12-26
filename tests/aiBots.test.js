import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AI_BOTS, parseRobotsGroups, botBlockedAtRoot, botAccess, pathAllowedFor } from '../lib/aiBots.js'

test('registry has 24 crawlers across three purposes', () => {
  assert.equal(AI_BOTS.length, 24)
  assert.equal(AI_BOTS.filter((b) => b.purpose === 'search').length, 8)
  assert.equal(new Set(AI_BOTS.map((b) => b.token)).size, 24)
})

test('consecutive User-agent lines share one group; a rule line closes it', () => {
  const g = parseRobotsGroups('User-agent: GPTBot\nUser-agent: ClaudeBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n')
  assert.equal(g.length, 2)
  assert.deepEqual(g[0].userAgents, ['gptbot', 'claudebot'])
  assert.ok(botBlockedAtRoot(g, 'GPTBot'))
  assert.ok(botBlockedAtRoot(g, 'ClaudeBot'))
  assert.ok(!botBlockedAtRoot(g, 'OAI-SearchBot'))
})

test('a Crawl-delay or Sitemap line does not end a list of user agents', () => {
  const g = parseRobotsGroups('User-agent: ClaudeBot\nCrawl-delay: 5\nSitemap: https://a.test/s.xml\n\nUser-agent: GPTBot\nDisallow: /\n')
  assert.equal(g.length, 1)
  assert.ok(botBlockedAtRoot(g, 'ClaudeBot'))
})

test('a group with only a Crawl-delay is still its own group', () => {
  const g = parseRobotsGroups('User-agent: *\nDisallow: /\n\nUser-agent: ClaudeBot\nCrawl-delay: 5\n')
  assert.ok(!botBlockedAtRoot(g, 'ClaudeBot'))
  assert.ok(botBlockedAtRoot(g, 'GPTBot'))
})

test('a bot-specific group wins over the wildcard', () => {
  const g = parseRobotsGroups('User-agent: *\nDisallow: /\n\nUser-agent: PerplexityBot\nDisallow:\n')
  assert.ok(botBlockedAtRoot(g, 'GPTBot'))
  assert.ok(!botBlockedAtRoot(g, 'PerplexityBot'))
})

test('Allow: / in the same group cancels Disallow: /', () => {
  const g = parseRobotsGroups('User-agent: *\nDisallow: /\nAllow: /\n')
  assert.ok(!botBlockedAtRoot(g, 'GPTBot'))
})

test('path rules use longest match and honour wildcards', () => {
  const g = parseRobotsGroups('User-agent: *\nDisallow: /private/\nAllow: /private/public-*\nDisallow: /*.pdf$\n')
  assert.ok(pathAllowedFor(g, 'GPTBot', '/blog/post'))
  assert.ok(!pathAllowedFor(g, 'GPTBot', '/private/x'))
  assert.ok(pathAllowedFor(g, 'GPTBot', '/private/public-page'))
  assert.ok(!pathAllowedFor(g, 'GPTBot', '/files/a.pdf'))
  assert.ok(pathAllowedFor(g, 'GPTBot', '/files/a.pdfx'))
})

test('botAccess marks root, path and wildcard blocks', () => {
  const a = botAccess('User-agent: *\nDisallow: /docs/\n\nUser-agent: OAI-SearchBot\nDisallow: /\n', '/docs/page')
  const oai = a.find((b) => b.token === 'OAI-SearchBot')
  const ppl = a.find((b) => b.token === 'PerplexityBot')
  assert.equal(oai.rootBlocked, true)
  assert.equal(oai.viaWildcard, false)
  assert.equal(ppl.rootBlocked, false)
  assert.equal(ppl.pathBlocked, true)
  assert.equal(ppl.viaWildcard, true)
  assert.equal(ppl.allowed, false)
})

test('several groups for one crawler are read as one, as Google reads them', () => {
  const a = botAccess('User-agent: *\nDisallow: /tmp/\n\nUser-agent: GPTBot\nAllow: /\n\nUser-agent: *\nDisallow: /\n', '/')
  assert.equal(a.find((b) => b.token === 'PerplexityBot').rootBlocked, true)
  assert.equal(a.find((b) => b.token === 'GPTBot').allowed, true)
})

test('reads the spellings Google accepts', () => {
  for (const body of ['User-agent: *\nDisallow: /*\n', '\uFEFFUser-agent: *\rDisallow: /\r', 'User agent: *\nDissallow: /\n', 'User-agent: GPTBot/1.0\nDisallow: /\n', 'User-agent GPTBot\nDisallow /\n']) {
    assert.equal(botAccess(body, '/').find((b) => b.token === 'GPTBot').rootBlocked, true, body)
  }
  assert.ok(!pathAllowedFor(parseRobotsGroups('User-agent: *\nDisallow: /caf%c3%a9/'), 'GPTBot', '/caf%C3%A9/menu'))
})

test('a page in an allowed folder of a closed site is allowed', () => {
  const body = 'User-agent: *\nDisallow: /\nAllow: /blog/\n'
  assert.ok(botAccess(body, '/blog/post').every((b) => b.allowed && !b.rootBlocked))
  assert.ok(botAccess(body, '/').every((b) => b.rootBlocked))
})

test('no robots.txt means every crawler is allowed', () => {
  assert.ok(botAccess(null, '/').every((b) => b.allowed))
})
