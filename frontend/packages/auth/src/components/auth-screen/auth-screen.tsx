import { type ReactNode } from 'react'
import { Flex, Heading, Text } from '@ui-kit/atoms'

export interface AuthScreenProps {
  /** Page title — single h1 per page (e.g. "Welcome back"). */
  title: ReactNode
  /** Optional supporting line under the title. */
  subtitle?: ReactNode
  /** Inline alert rendered above the form (e.g. mutation error). */
  alert?: ReactNode
  /** The form (or whatever the body is — could be a success state). */
  children: ReactNode
  /** Footer slot for secondary links (e.g. "Don't have an account? Sign Up"). */
  footer?: ReactNode
  /** Where the title block sits. `start` everywhere except sign-in,
   *  which centres its heading over the form the way the design does. */
  align?: 'start' | 'center'
  /** The route out of this page (e.g. "New here? Create an account"),
   *  under the form, aligned with it. */
  action?: ReactNode
}

/**
 * Page chrome shared by every auth screen. Renders a vertical stack:
 *   title + subtitle  →  alert (if any)  →  body  →  action  →  footer
 *
 * Auth-package-local because every consumer is one of the 5 auth pages and
 * the spacing/alignment choices encode the auth-flow visual language.
 */
export function AuthScreen({ title, subtitle, alert, children, footer, align = 'start', action }: AuthScreenProps) {
  return (
    <Flex as="section" direction="column" align="stretch" gap="lg" w="full">
      <Flex direction="column" align={align} gap="xs" textAlign={align === 'center' ? 'center' : 'start'}>
        <Heading
          as="h1"
          size={align === 'center' ? { base: 'xl', md: '2xl' } : 'xl'}
          lineHeight="tight"
          sx={{ textWrap: 'balance' }}
        >
          {title}
        </Heading>
        {subtitle && (
          // Balanced so a centred subtitle does not leave two words
          // stranded on a line of their own.
          <Text variant="muted" sx={{ textWrap: 'balance' }}>
            {subtitle}
          </Text>
        )}
      </Flex>

      {alert && <Flex>{alert}</Flex>}

      <Flex direction="column">{children}</Flex>

      {/* Under the form and on its left edge, with everything else on
          the page: on the right above the heading it lined up with
          nothing. */}
      {action && (
        <Flex justify={align === 'center' ? 'center' : 'flex-start'} align="center">
          {action}
        </Flex>
      )}

      {/* No rule above it. The footer used to carry the route to the
          opposite page, which earned a separator; now it is a legal
          footnote and the block gap says everything the rule did. */}
      {footer && <Flex direction="column">{footer}</Flex>}
    </Flex>
  )
}
