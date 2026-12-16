import { Text } from '../../atoms/text'
import type { SwitcherItem } from '../switcher'
import { PHONE_COUNTRIES } from './phone-countries'

/** Every country as a row of the country picker: the flag, the name with
 *  its code quietly beside it, and the code among what the search
 *  matches, with or without the +. */
export const PHONE_COUNTRY_ITEMS: SwitcherItem[] = PHONE_COUNTRIES.map((country) => ({
  id: country.code,
  label: country.name,
  avatar: country.flag,
  badge: (
    <Text as="span" fontSize="13px" color="ink.faint">
      {country.dial}
    </Text>
  ),
  keywords: `${country.dial} ${country.dial.slice(1)} ${country.code}`,
}))
