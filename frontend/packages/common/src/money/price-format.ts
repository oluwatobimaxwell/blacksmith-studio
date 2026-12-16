/** Writes a catalog amount (the API's `*_usd_cents`) for a reader. Every
 *  pricing util that names a price takes one, so none of them can fall
 *  back to dollars on its own. */
export type PriceFormat = (cents: number) => string
