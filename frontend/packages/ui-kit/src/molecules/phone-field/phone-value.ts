import {
  getCountryCallingCode,
  isSupportedCountry,
  parsePhoneNumberFromString,
  type CountryCode,
} from 'libphonenumber-js'

/** A country code the phone rules know, else the fallback. */
export function knownCountry(code: string | undefined, fallback: CountryCode): CountryCode {
  const upper = (code ?? '').toUpperCase()
  return isSupportedCountry(upper) ? upper : fallback
}

/** A stored number split for editing: its country and the local part,
 *  formatted the way that country writes it. A number saved without a
 *  country code is read as one from `fallback`. */
export function splitPhone(value: string, fallback: CountryCode): { country: CountryCode; national: string } {
  const parsed = value ? parsePhoneNumberFromString(value, fallback) : undefined
  const country = parsed?.country ?? fallback
  return { country, national: parsed ? parsed.formatNational() : value }
}

/** The number to store: international, "+2348031234567"; '' when empty. */
export function joinPhone(country: CountryCode, national: string): string {
  if (!national.replace(/\D/g, '')) return ''
  const parsed = parsePhoneNumberFromString(national, country)
  return parsed ? parsed.number : `+${getCountryCallingCode(country)}${national.replace(/\D/g, '')}`
}

/** How a stored number reads: "+234 803 123 4567". */
export function formatPhone(value: string): string {
  return parsePhoneNumberFromString(value)?.formatInternational() ?? value
}

/** Whether a stored number is a real one for its country. */
export function isValidPhone(value: string): boolean {
  return parsePhoneNumberFromString(value)?.isValid() ?? false
}

/** A number as a link dials it. */
export function phoneHref(value: string): string {
  return parsePhoneNumberFromString(value)?.getURI() ?? `tel:${value.replace(/[^\d+]/g, '')}`
}
