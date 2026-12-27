import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { countWords, displayWidth } from '../lib/words.js'
import { analyseKeyword, countPhrase, normalise } from '../lib/keyword.js'

test('words are counted in scripts with and without spaces', () => {
  assert.equal(countWords("We sell bread, cakes and Bob's coffee."), 7)
  assert.equal(countWords('আমরা রুটি বিক্রি করি।'), 4)
  assert.equal(countWords('हम रोटी बेचते हैं।'), 4)
  assert.equal(countWords(' - | \u2022 '), 0)
  const ja = countWords('私たちはパンを売っています。店は東京にあります。')
  assert.ok(ja >= 12 && ja <= 18, `Japanese: ${ja}`)
  assert.ok(countWords('我们在上海卖面包和咖啡。') >= 6)
  assert.ok(countWords('เราขายขนมปังและกาแฟ') >= 4)
})

test('the content script counts words the same way', () => {
  const body = (f) => readFileSync(new URL(f, import.meta.url), 'utf8').match(/\/\* words:start \*\/([\s\S]*?)\/\* words:end \*\//)[1].replace(/\s+/g, ' ')
  assert.equal(body('../content/snapshot.js'), body('../lib/words.js'))
})

test('the focus keyword is found in any script', () => {
  assert.equal(normalise('हिन्दी'), 'हिन्दी')
  assert.equal(countPhrase('हम रोटी बेचते हैं। रोटी अच्छी है।', 'रोटी'), 2)
  assert.equal(countPhrase('東京のパン屋。東京で一番。', '東京'), 2)
  assert.equal(countPhrase('Title tags and a title tag, not titles', 'title tag'), 2)
  assert.equal(analyseKeyword('東京', { title: '東京のパン屋', bodyText: '東京のパン屋。', headings: [], pathname: '/' }).checks.title.pass, true)
})

test('wide characters count as two letters in a title', () => {
  assert.equal(displayWidth('Bread'), 5)
  assert.equal(displayWidth('面包'), 4)
  assert.ok(displayWidth('서울 동네 빵집, 매일 아침 갓 구운 천연발효 빵') >= 30)
})
