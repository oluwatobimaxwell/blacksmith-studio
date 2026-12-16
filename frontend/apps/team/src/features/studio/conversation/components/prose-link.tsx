import type { ReactNode } from 'react'
import { GitPullRequest } from 'lucide-react'
import { Link, Text } from '@blacksmith/ui-kit'
import { githubPullOf } from '@/shared/utils/github-urls'

interface Props {
  href?: string
  children?: ReactNode
}

/** A link in what the agent said. A pull request's bare link reads as the pull request, a chip naming its repository
 *  and number, rather than the whole address. */
export function ProseLink({ href, children }: Props) {
  const pull = children === href ? githubPullOf(href) : null
  if (!pull) {
    return (
      <Link href={href ?? '#'} isExternal>
        {children}
      </Link>
    )
  }
  return (
    <Link
      href={href}
      isExternal
      display="inline-flex"
      alignItems="center"
      gap="6px"
      px="sm"
      py="2px"
      borderRadius="full"
      bg="surface.raised"
      border="1px solid"
      borderColor="border.subtle"
      color="ink"
      fontSize="13px"
      fontWeight={500}
      verticalAlign="middle"
      _hover={{ textDecoration: 'none', borderColor: 'border', bg: 'surface.subtle' }}
    >
      <GitPullRequest size={13} aria-hidden />
      {pull.repo}
      <Text as="span" color="ink.faint" fontSize="inherit">
        #{pull.number}
      </Text>
    </Link>
  )
}
