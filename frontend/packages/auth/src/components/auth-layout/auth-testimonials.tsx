import { Flex } from '@ui-kit/atoms'
import { AuthQuoteCarousel, type AuthTestimonial } from '../auth-quote'
import { useTestimonialCarousel } from './hooks/use-testimonial-carousel'

interface AuthTestimonialsProps {
  testimonials: readonly AuthTestimonial[]
}

/** The customers' words at the foot of a centred auth page, well clear of the form. Left out where the screen is too
 *  narrow or too short to have room for them under it. */
export function AuthTestimonials({ testimonials }: AuthTestimonialsProps) {
  const carousel = useTestimonialCarousel(testimonials)
  if (carousel.count === 0) return null
  return (
    <Flex
      justify="center"
      px="xl"
      pt="xl"
      position="relative"
      display={{ base: 'none', md: 'flex' }}
      sx={{ '@media (max-height: 720px)': { display: 'none' } }}
    >
      <AuthQuoteCarousel
        testimonials={testimonials}
        shown={carousel.shown}
        progressMs={carousel.progressMs}
        onSelect={carousel.goTo}
        onHold={carousel.hold}
        onRelease={carousel.release}
      />
    </Flex>
  )
}
