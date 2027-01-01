import { PRIVACY_URL, SUPPORT_URL, TERMS_URL } from '@blacksmith/common'
import { Flex, Text } from '@ui-kit/atoms'
import { BrandName } from '@ui-kit/molecules'
import { LegalLink } from '../legal-link'

/** The auth pages' footnote: the terms, privacy and support pages on the marketing site, and whose they are. */
export function AuthLegal() {
  return (
    <Flex justify="center" align="center" gap="md" py="lg" fontSize="xs" color="ink.faint" wrap="wrap">
      <Text as="span" fontSize="xs" color="ink.faint">
        &copy; {new Date().getFullYear()} <BrandName />
      </Text>
      <LegalLink href={TERMS_URL}>Terms</LegalLink>
      <LegalLink href={PRIVACY_URL}>Privacy</LegalLink>
      <LegalLink href={SUPPORT_URL}>Support</LegalLink>
    </Flex>
  )
}
