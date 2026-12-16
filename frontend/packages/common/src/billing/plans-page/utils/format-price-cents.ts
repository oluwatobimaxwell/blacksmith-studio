import { CATALOG_CURRENCY, formatMoney } from '@blacksmith/common/money'

/** A catalog amount (the API's `*_usd_cents` fields): "$19" / "$19.50". */
export function formatPriceCents(cents: number): string {
  return formatMoney(cents, CATALOG_CURRENCY)
}
