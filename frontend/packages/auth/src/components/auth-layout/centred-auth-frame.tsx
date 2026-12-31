import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { WEBSITE_URL } from '@blacksmith/common'
import { ColorModeToggle, Flex } from '@ui-kit/atoms'
import { BrandMark } from '@ui-kit/molecules'
import { ArrowLeft } from 'lucide-react'
import type { AuthTestimonial } from '../auth-quote'
import { LegalLink } from '../legal-link'
import { AuthFrameShapeContext } from './auth-frame-shape'
import { AuthGlow } from './auth-glow'
import { AuthLegal } from './auth-legal'
import { AuthTestimonials } from './auth-testimonials'

interface CentredAuthFrameProps {
  /** The page: its heading, form and the way to the other page. */
  children: ReactNode
  /** Customers' words, in turn at the foot of the page. */
  testimonials?: readonly AuthTestimonial[]
}

/**
 * The auth pages' frame where the app tells no stories of its own, as Studio: one narrow column in the middle of a
 * plain page, under the product's mark, with nothing beside it to look at instead. The way home and the colour toggle
 * sit in the corners, the legal footnote at the foot.
 */
export function CentredAuthFrame({ children, testimonials }: CentredAuthFrameProps) {
  return (
    <Flex direction="column" minH="screen" position="relative" overflow="hidden">
      <AuthGlow />
      <Flex justify="space-between" align="center" gap="md" px="xl" py="lg" position="relative" fontSize="sm">
        <LegalLink href={WEBSITE_URL}>
          <Flex as="span" align="center" gap="xs">
            <ArrowLeft size={14} aria-hidden />
            Home
          </Flex>
        </LegalLink>
        <ColorModeToggle size="md" variant="subtle" />
      </Flex>

      <Flex flex={1} direction="column" align="center" justify="center" px="xl" py="xl" position="relative">
        <Box w="full" maxW="360px">
          <Flex justify="center" mb="xl">
            <BrandMark size="md" />
          </Flex>
          <AuthFrameShapeContext.Provider value="centred">{children}</AuthFrameShapeContext.Provider>
        </Box>
      </Flex>

      {testimonials && <AuthTestimonials testimonials={testimonials} />}
      <AuthLegal />
    </Flex>
  )
}
