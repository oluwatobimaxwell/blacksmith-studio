import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { ColorModeToggle, Container, Flex } from '@ui-kit/atoms'
import { BrandLockup } from '@ui-kit/molecules'
import { AuthLegal } from './auth-legal'

interface AuthFrameProps {
  /** The form column's content. */
  children: ReactNode
  /** What fills the picture panel; its ground is drawn either way. */
  picture: ReactNode
}

/**
 * The auth pages' frame for an app that tells its own stories: the brand
 * and colour toggle, the form column, the legal footer, and the picture
 * panel the stories play in. Studio, which tells none, has
 * `CentredAuthFrame`.
 *
 * The form sits on the left and the photographs on the right. Below `lg`
 * the picture goes entirely rather than stacking above the form: a
 * photograph to scroll past before the email field is worse than none.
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

        <AuthLegal />
      </Flex>

      {/* Picture panel (right) — hidden on mobile.
          Two thirds against the form's one, which is roughly the split
          the design this follows uses. The picture is what the panel is
          for; an even split makes it a decoration beside the form
          rather than the larger half of the page. */}
      <Box display={{ base: 'none', lg: 'block' }} flex={{ lg: 2 }} minW={0} p="lg">
        {/* The photographs fill this rounded panel; its ground, the
            sidebar's colour, shows only while the first one loads. */}
        <Box w="full" h="calc(var(--app-dvh) - 48px)" bg="surface.sidebar" borderRadius="lg" overflow="hidden">
          {picture}
        </Box>
      </Box>
    </Flex>
  )
}
