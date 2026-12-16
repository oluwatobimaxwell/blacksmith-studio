import { Box, Divider, Flex, useColorMode } from '@chakra-ui/react'
import { BrandMark, BrandName, Heading, IconButton, Text } from '@blacksmith/ui-kit'
import { Facebook, Instagram, Linkedin, Moon, Sun, Twitter } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

const SUPPORT_EMAIL = 'hello@blacksmithexp.dev'

type Social = {
  label: string
  href: string
  icon: LucideIcon
}

const SOCIALS: Social[] = [
  { label: 'Instagram', href: 'https://instagram.com/blacksmith_experience', icon: Instagram },
  { label: 'LinkedIn', href: 'https://linkedin.com/company/blacksmithexperience', icon: Linkedin },
  { label: 'X', href: 'https://x.com/blacksmith_exp', icon: Twitter },
  { label: 'Facebook', href: 'https://www.facebook.com/blacksmithexperience', icon: Facebook },
]

function formatNoticeDate(): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date())
}

export default function MaintenanceScreen() {
  const noticeDate = formatNoticeDate()
  const { colorMode, toggleColorMode } = useColorMode()
  const isDark = colorMode === 'dark'

  return (
    <Flex
      minH="screen"
      w="100vw"
      align="center"
      justify="center"
      px={{ base: 'lg', md: 'xxl' }}
      py="xxl"
      bg="surface.canvas"
      position="relative"
    >
      {/* Theme toggle — fixed to the top-right so it never
          crowds the notice, always reachable regardless of scroll. */}
      <Box position="fixed" top="lg" right="lg" zIndex={1}>
        <IconButton
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          icon={isDark ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />}
          variant="ghost"
          size="sm"
          onClick={toggleColorMode}
        />
      </Box>
      <Flex direction="column" w="100%" maxW="560px" gap="xl">
        {/* Masthead — brand mark + a real datestamp. Reads like the
            top of a published notice, not a system dialog. */}
        <Flex align="center" gap="md">
          {/* The product's logo in mono/ink variant. Wrapped in a
              padded chip so the border reads as a real frame around
              the mark instead of a hairline hugging the artwork. */}
          <Box
            p="6px"
            borderRadius="10px"
            border="1px solid"
            borderColor="border"
            bg="surface.paper"
            boxShadow="xs"
            flexShrink={0}
            display="inline-flex"
          >
            <BrandMark size="md" variant="mono" />
          </Box>
          <Text variant="eyebrow" fontSize="10.5px" color="ink.muted" letterSpacing="0.16em">
            Field notice &middot; {noticeDate}
          </Text>
        </Flex>

        <Heading as="h1" size="3xl" lineHeight="1.02" letterSpacing="-0.035em">
          Scheduled maintenance.
        </Heading>

        <Flex direction="column" gap="md">
          <Text fontSize="17px" color="ink" lineHeight="1.65">
            <BrandName /> is temporarily offline while we roll out infrastructure improvements. This routine work helps
            keep the platform fast, secure, and reliable.
          </Text>
          <Text fontSize="17px" color="ink" lineHeight="1.65">
            Service will resume shortly. We appreciate your patience.
          </Text>
        </Flex>

        <Text fontStyle="italic" fontSize="15px" color="ink.muted" pt="sm">
          &mdash; The <BrandName /> team
        </Text>

        <Divider borderColor="border" opacity={1} />

        {/* Reach us — compact full-width row. */}
        <Flex direction="column" gap="xs" w="100%">
          <Text variant="eyebrow" fontSize="10px" color="ink.muted" letterSpacing="0.16em">
            Reach us
          </Text>
          <Box
            as="a"
            href={`mailto:${SUPPORT_EMAIL}`}
            fontSize="15px"
            color="ink"
            textDecoration="underline"
            textDecorationColor="border"
            textUnderlineOffset="3px"
            w="fit-content"
            _hover={{ textDecorationColor: 'ink' }}
          >
            {SUPPORT_EMAIL}
          </Box>
        </Flex>

        {/* Follow along — own full-width row with filled ink chips.
            Same recipe as the notification email footer socials so
            the whole surface stays in one system. */}
        <Flex direction="column" gap="md" w="100%">
          <Text variant="eyebrow" fontSize="10px" color="ink.muted" letterSpacing="0.16em">
            Follow along
          </Text>
          <Flex gap="10px" wrap="wrap">
            {SOCIALS.map((s) => {
              const Icon = s.icon
              return (
                <Box
                  key={s.label}
                  as="a"
                  href={s.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={s.label}
                  w="44px"
                  h="44px"
                  borderRadius="full"
                  bg="ink"
                  color="surface.paper"
                  display="inline-flex"
                  alignItems="center"
                  justifyContent="center"
                  transition="transform 120ms ease, opacity 120ms ease"
                  _hover={{ opacity: 0.85, transform: 'translateY(-1px)' }}
                >
                  <Icon size={18} strokeWidth={1.75} />
                </Box>
              )
            })}
          </Flex>
        </Flex>
      </Flex>
    </Flex>
  )
}
