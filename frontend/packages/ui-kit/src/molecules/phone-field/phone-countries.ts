import { getCountries, getCountryCallingCode, type CountryCode } from 'libphonenumber-js'

export interface PhoneCountry {
  code: CountryCode
  name: string
  /** Its dialling code, with the plus: "+234". */
  dial: string
  flag: string
}

const NAMES = new Intl.DisplayNames(['en'], { type: 'region' })

/** A country's flag, from the regional-indicator letters of its code. */
export function flagOf(code: string): string {
  return String.fromCodePoint(...[...code.toUpperCase()].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65))
}

/** Every country a phone number can belong to, A to Z by name. */
export const PHONE_COUNTRIES: PhoneCountry[] = getCountries()
  .map((code) => ({ code, name: NAMES.of(code) ?? code, dial: `+${getCountryCallingCode(code)}`, flag: flagOf(code) }))
  .sort((a, b) => a.name.localeCompare(b.name))

export function phoneCountry(code: CountryCode): PhoneCountry {
  return PHONE_COUNTRIES.find((country) => country.code === code) ?? PHONE_COUNTRIES[0]!
}
