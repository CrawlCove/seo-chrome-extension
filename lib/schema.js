// Structured data inspector: which schema.org types the page declares and
// which required or recommended properties Google's rich result docs list
// are missing. Pure; the node collection comes from jsonld.js.
import { nodesFromBlocks, typesOf } from './jsonld.js'

// "Required" is what Google will not show the rich result without; it asks for
// nothing on Article or Organization. `a|b` means either property will do.
// Same rules as github.com/CrawlCove/schema-markup-validator.
export const SCHEMA_RULES = Object.freeze({
  Article: { required: [], recommended: ['headline', 'image', 'author', 'datePublished', 'dateModified'] },
  Product: { required: ['name'], recommended: ['image', 'description', 'offers', 'brand', 'sku'] },
  Offer: { required: ['price', 'priceCurrency'], recommended: ['availability', 'url'] },
  AggregateOffer: { required: ['lowPrice', 'priceCurrency'], recommended: ['highPrice', 'offerCount'] },
  FAQPage: { required: ['mainEntity'], recommended: [] },
  Question: { required: ['name', 'acceptedAnswer'], recommended: [] },
  HowTo: { required: ['name', 'step'], recommended: ['image', 'totalTime'] },
  Organization: { required: [], recommended: ['name', 'url', 'logo', 'sameAs', 'contactPoint'] },
  LocalBusiness: { required: ['name', 'address'], recommended: ['telephone', 'openingHoursSpecification', 'geo', 'image', 'url'] },
  BreadcrumbList: { required: ['itemListElement'], recommended: [] },
  WebSite: { required: ['name', 'url'], recommended: [] },
  WebPage: { required: [], recommended: ['name', 'url'] },
  Person: { required: ['name'], recommended: ['url', 'sameAs', 'jobTitle'] },
  Event: { required: ['name', 'startDate', 'location'], recommended: ['endDate', 'image', 'offers', 'organizer'] },
  JobPosting: { required: ['title', 'description', 'datePosted', 'hiringOrganization', 'jobLocation|jobLocationType'], recommended: ['baseSalary', 'validThrough', 'employmentType'] },
  Recipe: { required: ['name', 'image'], recommended: ['author', 'datePublished', 'description', 'recipeIngredient', 'recipeInstructions'] },
  VideoObject: { required: ['name', 'thumbnailUrl', 'uploadDate'], recommended: ['description', 'duration', 'contentUrl'] },
  SoftwareApplication: { required: ['name', 'offers', 'aggregateRating|review'], recommended: ['applicationCategory', 'operatingSystem', 'screenshot'] },
  Review: { required: ['author', 'reviewRating'], recommended: ['itemReviewed', 'datePublished'] },
  AggregateRating: { required: ['ratingValue', 'ratingCount|reviewCount'], recommended: ['bestRating'] },
  Course: { required: ['name', 'description', 'provider'], recommended: [] }
})

/** Subtype to the type whose rules apply, for the common ones. */
const PARENT = Object.freeze(Object.fromEntries([
  ['Article', 'BlogPosting NewsArticle TechArticle ScholarlyArticle Report'],
  ['Organization', 'Corporation NGO OnlineBusiness OnlineStore EducationalOrganization GovernmentOrganization SportsOrganization'],
  ['LocalBusiness', 'RealEstateAgent LegalService Attorney Notary AccountingService FinancialService InsuranceAgency MortgageBroker BankOrCreditUnion ProfessionalService Dentist MedicalBusiness MedicalClinic Physician Optician Pharmacy HomeAndConstructionBusiness Plumber Electrician Locksmith GeneralContractor RoofingContractor HVACBusiness HousePainter MovingCompany Store ClothingStore FurnitureStore HardwareStore GroceryStore JewelryStore AutoDealer AutoRepair FoodEstablishment Restaurant CafeOrCoffeeShop BarOrPub Bakery LodgingBusiness Hotel BedAndBreakfast HealthAndBeautyBusiness BeautySalon HairSalon DaySpa ExerciseGym SportsActivityLocation TravelAgency EmploymentAgency ChildCare DryCleaningOrLaundry SelfStorage'],
  ['Event', 'MusicEvent SportsEvent BusinessEvent EducationEvent Festival TheaterEvent ExhibitionEvent SocialEvent ComedyEvent'],
  ['SoftwareApplication', 'MobileApplication WebApplication'],
  ['WebPage', 'AboutPage ContactPage CollectionPage ProfilePage ItemPage CheckoutPage'],
  ['Product', 'IndividualProduct ProductModel ProductGroup Vehicle Car']
].flatMap(([parent, kids]) => kids.split(' ').map((k) => [k, parent]))))

/** Properties that only mention who is behind something; a name is enough there. */
const MENTIONS = new Set(['seller', 'offeredBy', 'publisher', 'provider', 'author', 'creator', 'copyrightHolder', 'brand', 'manufacturer', 'worksFor', 'memberOf', 'parentOrganization', 'sourceOrganization'])

/** What Google asks of a node, given the property it sits under. */
function requiredFor(ruleName, rule, node, under) {
  if ('@id' in node && Object.keys(node).every((k) => k === '@id' || k === '@type')) return [] // a pointer to a node described elsewhere
  if (under === 'itemReviewed') return rule.required.filter((k) => k === 'name')
  if (/Offer$/.test(ruleName) && ['makesOffer', 'itemListElement', 'itemOffered'].includes(under)) return [] // services a business lists
  if (ruleName === 'Offer' && has(node, 'priceSpecification')) return []
  if (ruleName === 'WebSite' && under === 'isPartOf') return []
  if (ruleName === 'LocalBusiness' && MENTIONS.has(under)) return ['name']
  return rule.required
}

function has(node, key) {
  const v = node[key]
  if (v === undefined || v === null) return false
  if (typeof v === 'string') return v.trim() !== ''
  if (Array.isArray(v)) return v.length > 0
  return true
}

function label(node) {
  for (const k of ['name', 'headline', 'title']) if (typeof node[k] === 'string' && node[k].trim()) return node[k].trim().slice(0, 80)
  return null
}

/** @returns {{ blocks:number, invalid:number, items:{type:string, label:string|null, missingRequired:string[], missingRecommended:string[], known:boolean}[], richResultTypes:string[] }} */
export function inspectSchema(blocks) {
  const { nodes, invalid } = nodesFromBlocks(blocks ?? [])
  const items = []
  const seen = new Set()
  const walk = (node, under = null) => {
    if (!node || typeof node !== 'object' || Array.isArray(node) || seen.has(node)) return
    seen.add(node)
    const types = typesOf(node)
    for (const type of types) {
      const ruleName = Object.hasOwn(SCHEMA_RULES, type) ? type : PARENT[type]
      const rule = ruleName && SCHEMA_RULES[ruleName]
      const missing = (keys) => keys.filter((k) => !k.split('|').some((p) => has(node, p))).map((k) => k.replace('|', ' or '))
      items.push({
        type,
        label: label(node),
        known: !!rule,
        missingRequired: rule ? missing(requiredFor(ruleName, rule, node, under)) : [],
        missingRecommended: rule && under === null ? missing(rule.recommended) : []
      })
    }
    for (const [k, v] of Object.entries(node)) {
      if (k === '@graph') continue // its nodes are already in the list
      if (Array.isArray(v)) v.forEach((x) => walk(x, k))
      else if (v && typeof v === 'object') walk(v, k)
    }
  }
  nodes.forEach((n) => walk(n))
  const RICH = new Set(['Article', 'BlogPosting', 'NewsArticle', 'Product', 'FAQPage', 'HowTo', 'BreadcrumbList', 'Event', 'JobPosting', 'Recipe', 'VideoObject', 'SoftwareApplication', 'LocalBusiness', 'Organization', 'Review', 'Course'])
  return {
    blocks: (blocks ?? []).length,
    invalid: invalid.length,
    items,
    richResultTypes: [...new Set(items.filter((i) => RICH.has(i.type) || RICH.has(PARENT[i.type])).map((i) => i.type))]
  }
}
