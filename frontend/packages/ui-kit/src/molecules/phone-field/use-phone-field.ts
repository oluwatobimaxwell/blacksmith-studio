import { useEffect, useRef, useState } from 'react'
import { AsYouType, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js'
import { joinPhone, splitPhone } from './phone-value'

interface UsePhoneFieldArgs {
  value: string
  onChange: (value: string) => void
  defaultCountry: CountryCode
}

/**
 * The country and the local number, kept apart while typing and joined
 * into one international number for the form. Formats as they type, but
 * never while they delete: re-adding the space they just removed would
 * leave them unable to backspace past it. Typing or pasting a number that
 * starts with + picks its country by itself.
 */
export function usePhoneField({ value, onChange, defaultCountry }: UsePhoneFieldArgs) {
  const [country, setCountry] = useState<CountryCode>(() => splitPhone(value, defaultCountry).country)
  const [national, setNational] = useState(() => splitPhone(value, defaultCountry).national)
  const sent = useRef(value)

  useEffect(() => {
    if (value === sent.current) return
    const split = splitPhone(value, defaultCountry)
    sent.current = value
    setCountry(split.country)
    setNational(split.national)
  }, [value, defaultCountry])

  const emit = (next: string) => {
    sent.current = next
    onChange(next)
  }

  const changeCountry = (code: CountryCode) => {
    setCountry(code)
    emit(joinPhone(code, national))
  }

  const changeNumber = (text: string) => {
    if (text.trim().startsWith('+')) {
      const parsed = parsePhoneNumberFromString(text)
      if (parsed?.country) {
        setCountry(parsed.country)
        setNational(parsed.formatNational())
        emit(parsed.number)
        return
      }
      setNational(text)
      emit(text.replace(/[^\d+]/g, ''))
      return
    }
    const isDeleting = text.length < national.length
    const shown = isDeleting ? text : new AsYouType(country).input(text)
    setNational(shown)
    emit(joinPhone(country, shown))
  }

  return { country, national, changeCountry, changeNumber }
}
