// The language a text is written in, by its commonest small words, or null when they do not
// settle it. The Crawl Cove app's rule: seven languages, each by words the others do not use.
const WORDS = {
  en: 'the and to for with our your you are from this that how what about by have more',
  de: 'und der das mit für ist auf wir sie ihre ihr unsere unser von im den eine einen nicht zur zum bei oder über auch',
  fr: 'les et pour dans nos votre vos vous avec sur une aux notre nous cette sont',
  es: 'los las el y nuestra nuestro nuestros nuestras más sus muy qué cómo también desde',
  it: 'di il della gli sono che dei delle nel nella alla più nostri nostro nostre questo degli',
  pt: 'não são uma os dos ao à às nossa nosso nossos nossas pelo pela mais seus também até você',
  nl: 'het een voor onze zijn op ons wij naar uw niet ook je wat bij',
  ca: 'els amb nostre nostra són més dels què pels'
}
const LANGUAGE_OF = new Map(Object.entries(WORDS).flatMap(([code, list]) => list.split(' ').map((w) => [w, code])))
export const LANGUAGE_NAMES = Object.freeze({ en: 'English', de: 'German', fr: 'French', es: 'Spanish', it: 'Italian', pt: 'Portuguese', nl: 'Dutch' })

/** With `declared`, also null when the text uses three or more of that language's own words. */
export function textLanguage(text, declared = null) {
  const hits = new Map(), seen = new Map()
  let letters = 0, other = 0
  for (const word of String(text ?? '').normalize('NFC').toLowerCase().split(/[^\p{L}]+/u)) {
    if (word === '') continue
    letters += word.length
    if (!/^\p{Script=Latin}/u.test(word)) other += word.length
    const code = LANGUAGE_OF.get(word)
    if (code === undefined) continue
    hits.set(code, (hits.get(code) ?? 0) + 1)
    if (!seen.has(code)) seen.set(code, new Set())
    seen.get(code).add(word)
  }
  const [first, second] = [...hits].sort((a, b) => b[1] - a[1])
  if (!first || first[1] < 8 || seen.get(first[0]).size < 4) return null
  if (second && first[1] < second[1] * 5) return null // a page in two languages is neither
  if (other > letters * 0.2) return null
  if (declared && declared !== first[0] && (seen.get(declared)?.size ?? 0) > 2) return null
  return first[0] in LANGUAGE_NAMES ? first[0] : null
}
