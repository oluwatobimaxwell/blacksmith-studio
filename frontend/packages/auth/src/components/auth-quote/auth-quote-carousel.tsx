import { Box, Grid } from '@chakra-ui/react'
import { Flex, Text } from '@ui-kit/atoms'
import { PageDots } from '@ui-kit/molecules'
import { Quote } from 'lucide-react'
import type { AuthTestimonial } from './auth-testimonial'

interface AuthQuoteCarouselProps {
  testimonials: readonly AuthTestimonial[]
  shown: number
  /** How long this one stays, which its dot fills across; none while held. */
  progressMs?: number
  onSelect: (index: number) => void
  onHold: () => void
  onRelease: () => void
}

/** Customers' words at the foot of the page, one at a time: a quotation mark, what they said, who said it, and a dot
 *  each to move between them. Every quote sits in the same cell, the one shown faded in, so the space is as tall as
 *  the longest and nothing around it moves as they change. */
export function AuthQuoteCarousel({
  testimonials,
  shown,
  progressMs,
  onSelect,
  onHold,
  onRelease,
}: AuthQuoteCarouselProps) {
  return (
    <Flex
      as="figure"
      direction="column"
      align="center"
      gap="md"
      w="full"
      maxW="520px"
      textAlign="center"
      onMouseEnter={onHold}
      onMouseLeave={onRelease}
      onFocus={onHold}
      onBlur={onRelease}
    >
      <Flex color="ink.faint">
        <Quote size={28} strokeWidth={1.5} aria-hidden />
      </Flex>
      <Grid w="full" aria-live="polite">
        {testimonials.map((testimonial, at) => (
          <Box
            key={at}
            gridArea="1 / 1"
            alignSelf="center"
            opacity={at === shown ? 1 : 0}
            visibility={at === shown ? 'visible' : 'hidden'}
            transition="opacity 0.5s ease, visibility 0.5s"
            aria-hidden={at !== shown}
          >
            <Flex direction="column" align="center" gap="sm">
              <Text as="blockquote" fontSize="md" lineHeight="relaxed" color="ink" sx={{ textWrap: 'balance' }}>
                {testimonial.quote}
              </Text>
              <Text as="figcaption" fontSize="sm" color="ink.muted">
                <Text as="span" color="ink.subtle">
                  {testimonial.name}
                </Text>
                {' · '}
                {testimonial.role}
              </Text>
            </Flex>
          </Box>
        ))}
      </Grid>
      {testimonials.length > 1 && (
        <PageDots
          count={testimonials.length}
          currentIndex={shown}
          onSelect={onSelect}
          itemLabel="testimonial"
          progressMs={progressMs}
        />
      )}
    </Flex>
  )
}
