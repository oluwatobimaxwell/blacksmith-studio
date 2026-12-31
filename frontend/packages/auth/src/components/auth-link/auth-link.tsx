import { type ReactNode } from 'react'
import { Link as RouterLink, type To } from 'react-router-dom'
import { Link } from '@ui-kit/atoms'

interface AuthLinkProps {
  to: To
  children: ReactNode
  alignSelf?: 'flex-start' | 'flex-end'
}

/**
 * A way to another auth page ("Forgot your password?", "Sign in"), in the
 * page's own ink. Green on these pages means the brand only, and a link
 * there read as a second main button beside the form's.
 */
export function AuthLink({ to, children, alignSelf }: AuthLinkProps) {
  return (
    <Link
      as={RouterLink}
      to={to}
      fontSize="sm"
      fontWeight={500}
      color="ink"
      textDecoration="underline"
      textDecorationColor="ink.faint"
      textUnderlineOffset="3px"
      _hover={{ color: 'ink', textDecorationColor: 'ink' }}
      alignSelf={alignSelf}
    >
      {children}
    </Link>
  )
}
