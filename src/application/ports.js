/**
 * Ports: what the application layer needs. The infrastructure layer implements them (ARQUITECTURA §5.2).
 *
 * @typedef {Object} Product
 * @property {string} id
 * @property {string} name
 * @property {string} brand
 * @property {string} category
 * @property {number} price
 * @property {number} discount
 * @property {number} stock
 * @property {string | null} tag
 * @property {string} image
 * @property {string} description
 * @property {string} createdAt
 * @property {Record<string, string>} specs
 * @property {Record<string, any>} compat
 *
 * @typedef {Object} Category
 * @property {string} id
 * @property {string} name
 * @property {number | null} step
 * @property {boolean} required
 * @property {boolean} multiple
 * @property {string} [optionalWhen]
 *
 * @typedef {Object} CatalogRepository
 * @property {() => Promise<Product[]>} getProducts
 * @property {() => Promise<Category[]>} getCategories
 * @property {() => Promise<any[]>} getCompatibilityRules
 * @property {() => Promise<any[]>} getPromotions
 * @property {() => Promise<any>} getSettings
 * @property {() => Promise<any[]>} getPresets
 *
 * @typedef {Object} CartRepository
 * @property {() => { lines: any[], promoCode: string | null }} load
 * @property {(cart: { lines: any[], promoCode: string | null }) => void} save
 * @property {() => void} clear
 *
 * @typedef {Object} BuildRepository
 * @property {() => any[]} list
 * @property {(id: string) => any | null} get
 * @property {(build: any) => void} save
 * @property {(id: string) => void} remove
 *
 * @typedef {Object} QuoteRepository
 * @property {() => any[]} list
 * @property {(quoteNumber: string) => any | null} get
 * @property {(quote: any) => void} save
 * @property {(dateKey: string) => number} lastSequence
 *
 * @typedef {Object} OrderRepository
 * @property {() => any[]} list
 * @property {(orderNumber: string) => any | null} get
 * @property {(order: any) => void} save
 * @property {(dateKey: string) => number} lastSequence
 *
 * @typedef {Object} SoldStockRepository
 * @property {() => Record<string, number>} load
 * @property {(items: { productId: string, qty: number }[]) => void} add
 *
 * @typedef {Object} PreferencesRepository
 * @property {() => string[]} loadWishlist
 * @property {(ids: string[]) => void} saveWishlist
 * @property {() => 'light' | 'dark' | null} loadTheme
 * @property {(theme: 'light' | 'dark') => void} saveTheme
 *
 * @typedef {Object} Clock
 * @property {() => Date} now
 *
 * @typedef {Object} QuoteExporter
 * @property {(quote: any) => void} download
 */
export {};
