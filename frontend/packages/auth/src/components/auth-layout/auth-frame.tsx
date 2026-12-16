import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { PRIVACY_URL, SUPPORT_URL, TERMS_URL } from '@blacksmith/common'
import { ColorModeToggle, Container, Flex, Link, Text } from '@ui-kit/atoms'
import { BrandLockup, BrandName } from '@ui-kit/molecules'

interface AuthFrameProps {
  /** The form column's content. */
  children: ReactNode
  /** What fills the picture panel; its ground is drawn either way. */
  picture: ReactNode
}

/**
 * The auth pages' frame: the brand and colour toggle, the form column,
 * the legal footer, and the picture panel. Shared by the pages
 * (`AuthLayout`) and their loading skeleton, so the wait has the page's
 * shape.
 *
 * The picture sits on the left and the form on the right, which is the
 * way round most people have learned to read a sign-in page. Below
 * `lg` the picture goes entirely rather than stacking above the form:
 * eight photographs to scroll past before reaching an email field is a
 * worse phone screen than no photographs at all.
 */
export function AuthFrame({ children, picture }: AuthFrameProps) {
  return (
    <Flex direction={{ base: 'column', lg: 'row' }} minH="screen" position="relative">
      {/* Form panel (left). The floor is what the form actually needs:
          a 440px field column plus its gutters. Without it the ratio
          keeps taking width at 1280 and the inputs start to crush. */}
      <Flex direction="column" flex={{ lg: 1 }} minW={{ lg: '480px' }} minH="screen">
        <Flex justify="space-between" align="center" gap="md" px="xl" py="lg">
          <BrandLockup size="md" />
          <ColorModeToggle size="md" variant="subtle" />
        </Flex>

        <Flex flex={1} align="center" justify="center">
          <Container maxW="440px" px="xl" py="xl">
            {children}
          </Container>
        </Flex>

        <Flex direction="column" align="center" gap="xs" py="sm">
          {/* These three live on the marketing site, not in this app —
              routed internally they resolved to nothing. */}
          <Flex justify="center" gap="lg" fontSize="xs">
            <Link href={TERMS_URL} isExternal color="ink.muted">
              Terms
            </Link>
            <Link href={PRIVACY_URL} isExternal color="ink.muted">
              Privacy
            </Link>
            <Link href={SUPPORT_URL} isExternal color="ink.muted">
              Support
            </Link>
          </Flex>
          <Text variant="mono" fontSize="11px" color="ink.faint">
            &copy; {new Date().getFullYear()} <BrandName />
          </Text>
        </Flex>
      </Flex>

      {/* Picture panel (right) — hidden on mobile.
          Two thirds against the form's one, which is roughly the split
          the design this follows uses. The picture is what the panel is
          for; an even split makes it a decoration beside the form
          rather than the larger half of the page. */}
      <Box display={{ base: 'none', lg: 'block' }} flex={{ lg: 2 }} minW={0} p="lg">
        {/* The composition carries its own ground. Without it the gaps
            between frames take the page background, which is near-white
            in light mode: the mosaic stopped reading as one object and
            the pale claim tile disappeared into the page behind it. */}
        <Box w="full" h="calc(var(--app-dvh) - 48px)" bg="artemis" borderRadius="xl" p="sm" overflow="hidden">
          {picture}
        </Box>
      </Box>
    </Flex>
  )
}
