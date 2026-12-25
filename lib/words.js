// How many words a text holds, in any language. Same rule as the Crawl Cove app.
// Chinese, Japanese, Thai, Lao, Khmer and Burmese put no spaces between words, so
// splitting on spaces read a full Japanese page as a dozen words and called it thin.
// content/snapshot.js holds a copy (a content script cannot import); a test keeps them the same.
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u

export const isUnspaced = (s) => UNSPACED.test(String(s ?? ''))

/* words:start */
function countWords(text) {
  const unspaced = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u
  if (!unspaced.test(text)) return text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
  let n = 0
  for (const s of new Intl.Segmenter('en', { granularity: 'word' }).segment(text)) if (s.isWordLike) n++
  return n
}
/* words:end */

export { countWords }
