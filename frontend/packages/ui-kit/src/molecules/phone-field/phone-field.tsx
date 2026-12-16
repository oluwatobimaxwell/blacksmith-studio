import { Flex, HStack, Input, Text } from '@chakra-ui/react'
import { ChevronsUpDown } from 'lucide-react'
import type { CountryCode } from 'libphonenumber-js'
import type { ReactNode } from 'react'
import { Field } from '../../atoms/field'
import { Switcher } from '../switcher'
import { phoneCountry } from './phone-countries'
import { PHONE_COUNTRY_ITEMS } from './phone-country-items'
import { usePhoneField } from './use-phone-field'

export interface PhoneFieldProps {
  /** The international number, "+2348031234567", or ''. */
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  /** Where a number without a country code is read as being from. */
  defaultCountry?: CountryCode
  label?: ReactNode
  helper?: ReactNode
  error?: ReactNode
  isRequired?: boolean
  isDisabled?: boolean
  placeholder?: string
  'aria-label'?: string
}

/**
 * A phone number from anywhere: the country as a flag and dialling code,
 * then the number written the way that country writes it. The country is
 * picked with the kit's Switcher, the same list as the project switcher:
 * every country by name with its code, searchable by either.
 */
export function PhoneField({
  value,
  onChange,
  onBlur,
  defaultCountry = 'US',
  label,
  helper,
  error,
  isRequired,
  isDisabled,
  placeholder,
  'aria-label': ariaLabel,
}: PhoneFieldProps) {
  const phone = usePhoneField({ value, onChange, defaultCountry })
  const current = phoneCountry(phone.country)

  return (
    <Field label={label} helper={helper} error={error} isRequired={isRequired} isDisabled={isDisabled}>
      <HStack gap={0} align="stretch">
        <Switcher
          current={PHONE_COUNTRY_ITEMS.find((item) => item.id === phone.country) ?? PHONE_COUNTRY_ITEMS[0]!}
          items={PHONE_COUNTRY_ITEMS}
          onSelect={(item) => phone.changeCountry(item.id as CountryCode)}
          searchPlaceholder="Search countries or codes"
          trigger={
            <Flex
              as="button"
              type="button"
              aria-label={`Country, ${current.name} ${current.dial}`}
              disabled={isDisabled}
              align="center"
              gap="xs"
              flexShrink={0}
              px="sm"
              bg="surface.paper"
              border="1px solid"
              borderColor="border"
              borderLeftRadius="md"
              borderRightRadius={0}
              transition="border-color 0.14s ease"
              _hover={{ borderColor: 'ink.faint' }}
              _focusVisible={{ outline: 'none', boxShadow: 'ring', zIndex: 1 }}
            >
              <Text as="span" fontSize="16px" lineHeight={1}>
                {current.flag}
              </Text>
              <Text as="span" fontSize="sm" color="ink">
                {current.dial}
              </Text>
              <Flex color="ink.faint">
                <ChevronsUpDown size={13} aria-hidden />
              </Flex>
            </Flex>
          }
        />
        <Input
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          aria-label={ariaLabel}
          placeholder={placeholder}
          value={phone.national}
          onChange={(event) => phone.changeNumber(event.target.value)}
          onBlur={onBlur}
          isDisabled={isDisabled}
          borderLeftRadius={0}
          ml="-1px"
        />
      </HStack>
    </Field>
  )
}
