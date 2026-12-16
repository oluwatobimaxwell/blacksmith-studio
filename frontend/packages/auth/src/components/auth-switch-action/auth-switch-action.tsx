import { Link as RouterLink, type To } from 'react-router-dom'
import { Flex, Link, Text } from '@ui-kit/atoms'

export interface AuthSwitchActionProps {
  /** The question, e.g. "Don't have an account?". Hidden on narrow
   *  screens, where the button alone still says where it goes. */
  prompt: string
  /** Where the link leads. `To` rather than `string` because
   *  `buildAuthTo` carries the redirect back as a search param. */
  to: To
  /** Link text. A verb and its object, so it reads on its own. */
  label: string
}

/**
 * The route out of one auth page into its opposite, sitting above the
 * form rather than under it.
 *
 * One component for all four pages, because the pairing is the same
 * shape every time and four hand-written versions is how the sign-in
 * and sign-up links drifted apart the last time.
 */
export function AuthSwitchAction({ prompt, to, label }: AuthSwitchActionProps) {
  return (
    <Flex align="center" gap="sm">
      <Text as="span" variant="muted" fontSize="sm" display={{ base: 'none', sm: 'inline' }}>
        {prompt}
      </Text>
      {/* A plain link, like "Forgot your password?": the way to the other
          page should not compete with the form's own buttons. */}
      <Link as={RouterLink} to={to} fontSize="sm" fontWeight={500}>
        {label}
      </Link>
    </Flex>
  )
}
