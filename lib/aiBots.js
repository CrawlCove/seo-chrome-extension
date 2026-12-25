// The AI crawler registry and robots.txt reading, ported from the Crawl Cove
// desktop app's ai-bot-access check (v1.9.0). Keep the two in step: the token
// list is what decides which answer engines the extension says can read a page.

/** @typedef {'search'|'user'|'training'} AiBotPurpose */

export const AI_BOTS = Object.freeze([
  { token: 'OAI-SearchBot', operator: 'OpenAI', purpose: 'search', surface: 'ChatGPT search answers' },
  { token: 'Claude-SearchBot', operator: 'Anthropic', purpose: 'search', surface: 'Claude answers' },
  { token: 'PerplexityBot', operator: 'Perplexity', purpose: 'search', surface: 'Perplexity answers' },
  { token: 'DuckAssistBot', operator: 'DuckDuckGo', purpose: 'search', surface: 'DuckDuckGo AI answers' },
  { token: 'MistralAI-Index', operator: 'Mistral AI', purpose: 'search', surface: 'Le Chat search answers' },
  { token: 'YouBot', operator: 'You.com', purpose: 'search', surface: 'You.com AI search' },
  { token: 'Meta-WebIndexer', operator: 'Meta', purpose: 'search', surface: 'Meta AI answers', trainingUnstated: true },
  { token: 'Amzn-SearchBot', operator: 'Amazon', purpose: 'search', surface: 'Amazon search experiences such as Alexa' },
  { token: 'ChatGPT-User', operator: 'OpenAI', purpose: 'user', surface: 'ChatGPT' },
  { token: 'Claude-User', operator: 'Anthropic', purpose: 'user', surface: 'Claude' },
  { token: 'Perplexity-User', operator: 'Perplexity', purpose: 'user', surface: 'Perplexity' },
  { token: 'Meta-ExternalFetcher', operator: 'Meta', purpose: 'user', surface: 'Meta AI', trainingUnstated: true },
  { token: 'MistralAI-User', operator: 'Mistral AI', purpose: 'user', surface: 'Le Chat' },
  { token: 'Amzn-User', operator: 'Amazon', purpose: 'user', surface: 'Alexa' },
  { token: 'GPTBot', operator: 'OpenAI', purpose: 'training', surface: 'OpenAI model training' },
  { token: 'ClaudeBot', operator: 'Anthropic', purpose: 'training', surface: 'Claude model training' },
  { token: 'anthropic-ai', operator: 'Anthropic', purpose: 'training', surface: 'Claude model training (legacy token)' },
  { token: 'Google-Extended', operator: 'Google', purpose: 'training', surface: 'Gemini training and grounding' },
  { token: 'Applebot-Extended', operator: 'Apple', purpose: 'training', surface: 'Apple Intelligence training' },
  { token: 'Meta-ExternalAgent', operator: 'Meta', purpose: 'training', surface: 'Meta AI training and product indexing' },
  { token: 'Amazonbot', operator: 'Amazon', purpose: 'training', surface: 'Amazon product improvement and AI model training' },
  { token: 'Bytespider', operator: 'ByteDance', purpose: 'training', surface: 'ByteDance AI training' },
  { token: 'CCBot', operator: 'Common Crawl', purpose: 'training', surface: 'the Common Crawl dataset' },
  { token: 'MistralAI-Training', operator: 'Mistral AI', purpose: 'training', surface: 'Mistral model training' }
])

/** Severity of a root block, by what the crawler is for. */
export const SEVERITY_BY_PURPOSE = Object.freeze({ search: 'medium', user: 'low', training: 'info' })

export const PURPOSE_LABEL = Object.freeze({
  search: 'AI search crawlers (decide whether you get cited)',
  user: 'User-triggered fetchers (open a page when someone asks about it)',
  training: 'Model-training crawlers (opting out is a choice, not a problem)'
})

/** Misspellings Google's open-source parser (github.com/google/robotstxt) reads as the real field. */
const FORGIVEN = [
  ['user-agent', /^(user-?agent|user agent)/i],
  ['disallow', /^(disallow|dissallow|dissalow|disalow|diasllow|disallaw)/i],
  ['allow', /^allow/i],
  ['crawl-delay', /^crawl-?delay/i]
]

/** One line as Google's parser takes it: field and value, or null for a line it skips. */
function readLine(raw) {
  const line = raw.replace(/#.*$/, '').trim()
  const colon = line.indexOf(':')
  const two = colon < 0 ? /^(\S+)\s+(\S+)$/.exec(line) : null // a missing colon is supplied when the line is two words
  if (colon < 0 && !two) return null
  const name = (two ? two[1] : line.slice(0, colon)).trim()
  const known = FORGIVEN.find(([, re]) => re.test(name))
  if (!known) return null
  const value = (two ? two[2] : line.slice(colon + 1)).trim()
  // "GPTBot/1.0" and "gptbot*" both name gptbot.
  return { field: known[0], value: known[0] === 'user-agent' ? (value[0] === '*' ? '*' : value.replace(/[\s/*;,].*$/, '').toLowerCase()) : value }
}

/**
 * Parse robots.txt into groups: user-agents + their Allow/Disallow rules.
 * A User-agent line after a rule line starts a new group; consecutive
 * User-agent lines share one group. Crawl-delay ends a run of User-agent
 * lines, as in the desktop app; Sitemap and unknown lines are skipped.
 */
export function parseRobotsGroups(body) {
  const groups = []
  let current = null
  let lastLineWasRule = false
  for (const raw of String(body ?? '').replace(/^\uFEFF/, '').split(/\r\n|\r|\n/)) {
    const read = readLine(raw)
    if (read === null) continue
    if (read.field === 'user-agent') {
      if (current === null || lastLineWasRule) {
        current = { userAgents: [], disallow: [], allow: [] }
        groups.push(current)
      }
      current.userAgents.push(read.value)
      lastLineWasRule = false
    } else if (current !== null) {
      if (read.field !== 'crawl-delay') current[read.field].push(read.value)
      lastLineWasRule = true
    }
  }
  return groups
}

/**
 * The group that applies to `token`: a bot-specific group wins over '*'.
 * Several groups naming the same agent count as one, as Google combines them.
 */
export function groupForBot(groups, token) {
  const lower = token.toLowerCase()
  const own = groups.filter((g) => g.userAgents.includes(lower))
  const matching = own.length > 0 ? own : groups.filter((g) => g.userAgents.includes('*'))
  if (matching.length <= 1) return matching[0] ?? null
  return {
    userAgents: [...new Set(matching.flatMap((g) => g.userAgents))],
    disallow: matching.flatMap((g) => g.disallow),
    allow: matching.flatMap((g) => g.allow)
  }
}

/** `/`, and the wildcard spellings Google reads the same way (`/*`, `*`). */
const MATCHES_EVERY_PATH = /^(?:\/\**|\*+)$/

/** A Disallow that covers the whole site, with no Allow that does in the same group. */
export function blocksRoot(group) {
  return group.disallow.some((d) => MATCHES_EVERY_PATH.test(d.trim())) && !group.allow.some((a) => MATCHES_EVERY_PATH.test(a.trim()))
}

export function botBlockedAtRoot(groups, token) {
  const group = groupForBot(groups, token)
  return group !== null && blocksRoot(group)
}

/** One spelling for a path: `/%7ejoe` and `/~joe` are the same address, and so are `/café` and `/caf%C3%A9`. */
const spell = (path) => {
  try { return encodeURI(decodeURI(path)) } catch { return path }
}

/**
 * Longest-match path test for ONE bot against the current page path, the way
 * Google's robots parser does it (longest matching rule wins, Allow beats
 * Disallow on a tie). `*` and `$` in patterns are honoured.
 */
export function pathAllowedFor(groups, token, pathname) {
  const group = groupForBot(groups, token)
  if (group === null) return true
  const path = spell(pathname)
  const score = (pattern) => {
    const p = spell(pattern.trim())
    if (p === '') return -1
    const re = new RegExp('^' + p.split(/\*+/).map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*').replace(/\\\$$/, '$'))
    return re.test(path) ? p.length : -1
  }
  const bestAllow = Math.max(-1, ...group.allow.map(score))
  const bestDisallow = Math.max(-1, ...group.disallow.map(score))
  if (bestDisallow === -1) return true
  return bestAllow >= bestDisallow
}

/**
 * Per-bot access for the page: blocked at the site root, blocked for this
 * path only, or allowed. `robotsBody` null means robots.txt was unreachable,
 * which counts as allowed for every bot (no file, no rules). `allowed` is the
 * verdict on THIS page: a site closed at the root can still open one folder.
 */
export function botAccess(robotsBody, pathname) {
  const groups = robotsBody === null ? [] : parseRobotsGroups(robotsBody)
  return AI_BOTS.map((bot) => {
    const group = groupForBot(groups, bot.token)
    const allowed = pathAllowedFor(groups, bot.token, pathname)
    const rootBlocked = group !== null && blocksRoot(group) && !allowed
    const viaWildcard = group !== null && !group.userAgents.includes(bot.token.toLowerCase())
    return { ...bot, rootBlocked, pathBlocked: !rootBlocked && !allowed, viaWildcard, allowed }
  })
}
