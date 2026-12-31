import { type ReactNode } from 'react'
import { Flex, Heading, Text } from '@ui-kit/atoms'
import { useAuthFrameShape } from '../auth-layout/auth-frame-shape'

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
  /** The route out of this page (e.g. "New here? Create an account"),
   *  under the form, aligned with it. */
  action?: ReactNode
}

/**
 * Page chrome shared by every auth screen. Renders a vertical stack:
 *   title + subtitle  →  alert (if any)  →  body  →  action  →  footer
 *
 * One head for every auth page at the app's page title size, so moving
 * between them nothing jumps: in the middle of a centred frame, on the
 * form's left edge beside a picture.
 *
 * Auth-package-local because every consumer is one of the 5 auth pages and
 * the spacing/alignment choices encode the auth-flow visual language.
 */
export function AuthScreen({ title, subtitle, alert, children, footer, action }: AuthScreenProps) {
  const isCentred = useAuthFrameShape() === 'centred'
  return (
    <Flex as="section" direction="column" align="stretch" gap="lg" w="full">
      <Flex direction="column" gap="xs" textAlign={isCentred ? 'center' : undefined}>
        <Heading as="h1" size="xl" sx={{ textWrap: 'balance' }}>
          {title}
        </Heading>
        {subtitle && (
          // Balanced so the subtitle does not leave a word stranded on a
          // line of its own.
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
        <Flex align="center" justify={isCentred ? 'center' : undefined}>
          {action}
        </Flex>
      )}

      {/* No rule above it. The footer used to carry the route to the
          opposite page, which earned a separator; now it is a legal
          footnote and the block gap says everything the rule did. */}
      {footer && (
        <Flex direction="column" textAlign={isCentred ? 'center' : undefined}>
          {footer}
        </Flex>
      )}
    </Flex>
  )
}
