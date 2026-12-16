import { X } from 'lucide-react'
import { keyframes } from '@emotion/react'
import { Flex } from '@chakra-ui/react'
import { Button, Heading, IconButton, Link, Surface, Text, useDisclosure } from '@blacksmith/ui-kit'
import { ConsentPreferences } from './consent-preferences'
import { useConsent } from './use-consent'

export interface ConsentNoticeProps {
  /** Where the cookie policy lives. A path on the marketing site, an
   *  absolute URL from the app. */
  policyHref: string
}

const rise = keyframes({
  from: { opacity: 0, transform: 'translateY(12px)' },
  to: { opacity: 1, transform: 'translateY(0)' },
})

/**
 * The notice that asks. Mounted once per app, renders nothing until
 * the cookie has been read, and nothing again once there is an answer.
 *
 * A card in the corner rather than a bar across the foot of the page.
 * The full-width strip is the house style of every consent tool on the
 * web, and it has two real costs beyond looking borrowed: it covers
 * the whole width of whatever is behind it, and it stretches one
 * sentence across a viewport, which is the worst measure text can
 * have. A 380px card covers a corner and reads at about 45 characters
 * a line.
 *
 * It takes the app's own surface rather than forcing dark. This is a
 * question from the product, not a legal appliance bolted to the
 * bottom of it, and it should look like the rest of the product.
 *
 * Reject and Accept are the same size and sit side by side, because a
 * reject that is harder to reach than an accept is not a free choice.
 * Closing is a third thing: it grants nothing, and the question comes
 * back next visit.
 */
export function ConsentNotice({ policyHref }: ConsentNoticeProps) {
  const { ready, choice, deferred, acceptAll, rejectNonEssential, defer } = useConsent()
  const preferences = useDisclosure()

  const answered = choice !== null
  const showNotice = ready && !answered && !deferred

  return (
    <>
      {showNotice ? (
        <Surface
          as="aside"
          aria-label="Cookie choices"
          data-testid="consent-notice"
          position="fixed"
          zIndex="banner"
          // The right corner, not the left. The app's nav rail runs
          // down the left edge and the sign-in form sits in that
          // column, so a card there lands on the primary button of
          // the page it is interrupting.
          right="md"
          bottom="calc(var(--chakra-space-md) + env(safe-area-inset-bottom, 0px))"
          // Full width on a phone, where a 380px card in a corner is
          // just a card with no corner to sit in.
          left={{ base: 'md', sm: 'auto' }}
          maxW={{ sm: '380px' }}
          borderRadius="xl"
          boxShadow="xl"
          p="lg"
          overflow="visible"
          animation={`${rise} 260ms cubic-bezier(0.16, 1, 0.3, 1)`}
          sx={{
            '@media (prefers-reduced-motion: reduce)': { animation: 'none' },
          }}
        >
          <IconButton
            aria-label="Close without choosing"
            icon={<X size={15} />}
            variant="ghost"
            size="xs"
            onClick={defer}
            position="absolute"
            top="sm"
            right="sm"
            color="ink.faint"
          />

          <Heading size="sm" color="ink" pr="lg">
            We use cookies
          </Heading>

          <Text variant="muted" fontSize="sm" mt="xs">
            Some keep you signed in. Others help us understand how people find us and use the app. You choose which.
          </Text>

          <Flex gap="sm" mt="lg">
            <Button variant="secondary" size="sm" flex={1} onClick={rejectNonEssential}>
              Reject non-essential
            </Button>
            <Button variant="primary" size="sm" flex={1} onClick={acceptAll}>
              Accept all
            </Button>
          </Flex>

          <Flex gap="md" mt="md" fontSize="xs">
            <Link as="button" type="button" onClick={preferences.onOpen}>
              Manage
            </Link>
            <Link href={policyHref}>Cookie policy</Link>
          </Flex>
        </Surface>
      ) : null}

      <ConsentPreferences isOpen={preferences.isOpen} onClose={preferences.onClose} policyHref={policyHref} />
    </>
  )
}
